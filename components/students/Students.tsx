/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import LangUseParams from "@/translate/LangUseParams";

import {
  studentsApi,
  useGetCountriesQuery,
  useGetStudentsQuery,
  useToggleStudentStatusMutation,
  useDeleteStudentMutation,
  type IStudentsListParams,
} from "@/store/students/studentsApi";
import { useAppDispatch } from "@/store/hooks";
import { useGetCohortsQuery } from "@/store/cohorts/cohortsApi";
import { useGetAcademicYearsQuery } from "@/store/academicYears/academicYearsApi";
import { useGetStudyTermsQuery } from "@/store/studyTerms/studyTermsApi";
import { useGetSubjectsQuery } from "@/store/subjects/subjectsApi";
import { parseLocalizedNameFromModel } from "@/utils/localizedName";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

import { useOptimisticToggle } from "@/hooks/useOptimisticToggle";
import { useSessionReady } from "@/hooks/useSessionReady";

import { ChevronDown, Download, Eye, RotateCcw, SlidersHorizontal, UserCircle, X } from "lucide-react";
import { Column, DataTable } from "../datatable/DataTable";
import { TABLE_HEADERS } from "@/constants/tableHeaders";
import { dash } from "@/constants/dashboardUi";
import IndexListPage from "@/components/shared/IndexListPage";
import TranslateHook from "@/translate/TranslateHook";
import DeleteConfirmDialog from "../shared/DeleteConfirmDialog";
import StudentEnrollmentCell from "./StudentEnrollmentCell";
import type { IStudent } from "@/types/student";
import { downloadStudentsExcel } from "@/utils/exportStudentsExcel";
import { cn } from "@/lib/utils";

type SortKey = "newest" | "oldest" | "name";

const FILTER_KEYS = [
  "name",
  "email",
  "mobile",
  "enrollment",
  "cohort",
  "year",
  "term",
  "passedTerm",
  "passedSubject",
  "phase",
  "verification",
  "status",
  "gender",
  "country",
  "sort",
] as const;

type FilterKey = (typeof FILTER_KEYS)[number];

const PHASES = [
  "studying",
  "makeup_pending",
  "makeup",
  "year_failed",
  "program_completed",
] as const;

function phaseBadgeClass(phase: string | null) {
  switch (phase) {
    case "studying":
      return "bg-teal-50 text-teal-800 ring-1 ring-teal-200";
    case "makeup_pending":
      return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
    case "makeup":
      return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
    case "year_failed":
      return "bg-rose-50 text-rose-800 ring-1 ring-rose-200";
    case "program_completed":
      return "bg-yellow-50 text-yellow-800 ring-1 ring-yellow-200";
    default:
      return "bg-slate-50 text-slate-600 ring-1 ring-slate-200";
  }
}

function localizedLabel(
  item: { name?: string; name_ar?: string; name_en?: string } | null | undefined,
  lang: string,
) {
  if (!item) return "";
  const loc = parseLocalizedNameFromModel(item);
  return (
    (lang === "ar"
      ? loc.name_ar || loc.name || loc.name_en
      : loc.name_en || loc.name || loc.name_ar) || ""
  );
}

function toTimestamp(value: string | null) {
  if (!value) return 0;
  const t = Date.parse(value);
  return Number.isNaN(t) ? 0 : t;
}

async function loadStudentsForExport(
  rows: IStudent[],
  loadById: (id: number) => Promise<IStudent>,
) {
  const loaded: IStudent[] = [];
  const size = 6;
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const details = await Promise.all(
      chunk.map(async (row) => {
        try {
          const detail = await loadById(row.id);
          return detail?.id ? detail : row;
        } catch {
          return row;
        }
      }),
    );
    loaded.push(...details);
  }
  return loaded;
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function SearchableSelect({
  value,
  allLabel,
  searchPlaceholder,
  emptyLabel,
  options,
  active,
  onChange,
}: {
  value: string;
  allLabel: string;
  searchPlaceholder: string;
  emptyLabel: string;
  options: { id: string; label: string }[];
  active: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.id === value);
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? options.filter((option) => option.label.toLowerCase().includes(needle))
    : options;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          dash.select,
          "flex items-center justify-between gap-2 bg-white text-start",
          active && "border-emerald-400 bg-emerald-50/70 font-medium text-emerald-950",
        )}
        aria-expanded={open}
      >
        <span className="truncate">{selected?.label || allLabel}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400", open && "rotate-180")} />
      </button>
      {open ? (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className={cn(dash.input, "h-9 rounded-lg bg-slate-50")}
              autoFocus
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            <li>
              <button
                type="button"
                onClick={() => choose("")}
                className={cn(
                  "flex w-full px-3 py-2 text-start text-sm text-slate-600 hover:bg-slate-50",
                  !value && "bg-emerald-50 font-medium text-emerald-900",
                )}
              >
                {allLabel}
              </button>
            </li>
            {visible.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => choose(option.id)}
                  className={cn(
                    "flex w-full px-3 py-2 text-start text-sm text-slate-800 hover:bg-slate-50",
                    option.id === value && "bg-emerald-50 font-medium text-emerald-900",
                  )}
                >
                  <span className="truncate">{option.label}</span>
                </button>
              </li>
            ))}
            {visible.length === 0 ? (
              <li className="px-3 py-3 text-center text-xs text-slate-400">{emptyLabel}</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default function Students() {
  const sessionReady = useSessionReady();
  const lang = LangUseParams() ?? "ar";
  const translate = TranslateHook();
  const pageDir = lang === "ar" ? "rtl" : "ltr";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const headers = TABLE_HEADERS[lang as "ar" | "en"].students;
  const pg = translate?.pages.students;
  const f = pg?.filters;
  const view = pg?.viewStudent;
  const [exporting, setExporting] = useState(false);

  const getParam = (key: FilterKey) => searchParams.get(key) ?? "";
  const name = getParam("name");
  const email = getParam("email");
  const mobile = getParam("mobile");
  const enrollmentRaw = getParam("enrollment");
  const enrollment =
    enrollmentRaw === "enrolled" || enrollmentRaw === "not_enrolled"
      ? enrollmentRaw
      : "";
  const cohortId = getParam("cohort");
  const yearId = getParam("year");
  const termId = getParam("term");
  const passedTermId = getParam("passedTerm");
  const passedSubjectId = getParam("passedSubject");
  const phase = PHASES.includes(getParam("phase") as (typeof PHASES)[number])
    ? getParam("phase")
    : "";
  const verification = getParam("verification");
  const status = getParam("status");
  const genderParam = getParam("gender");
  const gender =
    genderParam === "male" || genderParam === "female" ? genderParam : "";
  const countryId = getParam("country");
  const sort = (getParam("sort") || "newest") as SortKey;

  const [nameDraft, setNameDraft] = useState(name);
  const [emailDraft, setEmailDraft] = useState(email);
  const [mobileDraft, setMobileDraft] = useState(mobile);

  const listParams = useMemo<IStudentsListParams>(() => {
    const params: IStudentsListParams = {};
    if (name) params.name = name;
    if (email) params.email = email;
    if (mobile) params.mobile = mobile;
    if (status === "active") params.is_active = 1;
    if (status === "inactive") params.is_active = 0;
    if (countryId) params.country_id = Number(countryId);
    if (gender === "male" || gender === "female") params.gender = gender;
    if (termId) params.study_term_id = Number(termId);
    if (cohortId) params.cohort_id = Number(cohortId);
    if (yearId) params.cohort_academic_year_id = Number(yearId);
    if (verification === "verified") params.is_verified = 1;
    if (verification === "not_verified") params.is_verified = 0;
    if (phase) params.progress_phase = phase;
    if (enrollment) params.enrollment_status = enrollment;
    if (passedSubjectId) params.passed_subject_id = Number(passedSubjectId);
    if (passedTermId) params.passed_study_term_id = Number(passedTermId);
    return params;
  }, [
    name,
    email,
    mobile,
    status,
    countryId,
    gender,
    termId,
    cohortId,
    yearId,
    verification,
    phase,
    enrollment,
    passedSubjectId,
    passedTermId,
  ]);

  const { data: students = [], isLoading, isFetching } = useGetStudentsQuery(
    listParams,
    { skip: !sessionReady },
  );
  const { data: studyTerms = [] } = useGetStudyTermsQuery(undefined, {
    skip: !sessionReady,
  });
  const { data: cohorts = [] } = useGetCohortsQuery(undefined, {
    skip: !sessionReady,
  });
  const { data: academicYears = [] } = useGetAcademicYearsQuery(undefined, {
    skip: !sessionReady,
  });
  const { data: subjects = [] } = useGetSubjectsQuery(undefined, {
    skip: !sessionReady,
  });
  const { data: countries = [] } = useGetCountriesQuery(undefined, {
    skip: !sessionReady,
  });
  const [toggleStatus] = useToggleStudentStatusMutation();
  const [deleteStudent] = useDeleteStudentMutation();
  const dispatch = useAppDispatch();

  const setParams = useCallback(
    (updates: Partial<Record<FilterKey, string>>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        const isDefault =
          !value ||
          (key === "enrollment" && value === "all") ||
          (key === "sort" && value === "newest");
        if (isDefault) next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const handleDelete = async (id: number) => {
    try {
      const res = await deleteStudent(id).unwrap();
      toast.success(res?.message);
    } catch (err: any) {
      const errorData = err?.data ?? err;
      if (errorData?.errors) {
        Object.values(errorData.errors).forEach((messages: any) =>
          messages.forEach((msg: string) => toast.error(msg)),
        );
        return;
      }
      if (errorData?.message) {
        toast.error(errorData.message);
        return;
      }
    }
  };

  const { getOptimisticStatus, toggle, isPending } =
    useOptimisticToggle<IStudent>({
      getId: (row) => row.id,
      getStatus: (row) => row.is_active,
      onToggle: async (row) => {
        await toggleStatus(row.id);
      },
    });

  const enrollmentLabels = {
    enrolled: pg?.enrolled ?? "",
    notEnrolled: pg?.notEnrolled ?? "",
    enrollBtn: pg?.enrollBtn ?? "",
    enrollConfirmTitle: pg?.enrollConfirmTitle ?? "",
    enrollConfirmMessage: pg?.enrollConfirmMessage ?? "",
    cancelBtn: pg?.cancelBtn ?? "",
    confirmBtn: pg?.enrollConfirmBtn ?? "",
    enrollFailed: pg?.enrollFailed ?? "",
  };

  const yearLabel = useCallback(
    (s: IStudent) => {
      const y = s.academic_year;
      if (!y) return "";
      return (
        y.sequenceLabel ||
        `${f?.academicYearPrefix ?? (lang === "ar" ? "العام" : "Year")} ${y.sequence || y.id}`
      );
    },
    [f?.academicYearPrefix, lang],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const updates: Partial<Record<FilterKey, string>> = {};
      if (nameDraft.trim() !== name) updates.name = nameDraft.trim();
      if (emailDraft.trim() !== email) updates.email = emailDraft.trim();
      if (mobileDraft.trim() !== mobile) updates.mobile = mobileDraft.trim();
      if (Object.keys(updates).length) setParams(updates);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [nameDraft, emailDraft, mobileDraft, name, email, mobile, setParams]);

  const locale = lang === "ar" ? "ar" : "en";

  const cohortOptions = useMemo(
    () =>
      cohorts
        .map((cohort) => ({
          id: String(cohort.id),
          label: localizedLabel(cohort, lang) || `#${cohort.id}`,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, locale, { numeric: true })),
    [cohorts, lang, locale],
  );

  const yearOptions = useMemo(
    () =>
      [...academicYears]
        .sort((a, b) => a.program_sequence - b.program_sequence || a.id - b.id)
        .map((year) => ({
          id: String(year.id),
          label:
            localizedLabel(year, lang) ||
            `${f?.academicYearPrefix ?? (lang === "ar" ? "العام" : "Year")} ${year.program_sequence || year.id}`,
        })),
    [academicYears, f?.academicYearPrefix, lang],
  );

  const termsForYear = useCallback(
    (selectedYear: string) =>
      studyTerms.filter(
        (term) => !selectedYear || String(term.academic_year_id ?? "") === selectedYear,
      ),
    [studyTerms],
  );

  const toTermOptions = useCallback(
    (terms: typeof studyTerms) =>
      terms
        .map((term) => ({
          id: String(term.id),
          label: localizedLabel(term, lang) || `#${term.id}`,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, locale, { numeric: true })),
    [lang, locale],
  );

  const termOptions = useMemo(
    () => toTermOptions(termsForYear(yearId)),
    [toTermOptions, termsForYear, yearId],
  );

  const passedTermOptions = useMemo(
    () => toTermOptions(studyTerms),
    [toTermOptions, studyTerms],
  );

  const subjectOptions = useMemo(() => {
    const allowedTermIds = new Set(
      (passedTermId
        ? studyTerms.filter((term) => String(term.id) === passedTermId)
        : termId
          ? studyTerms.filter((term) => String(term.id) === termId)
          : termsForYear(yearId)
      ).map((term) => term.id),
    );
    return subjects
      .filter((subject) => {
        if (!passedTermId && !termId && !yearId) return true;
        return allowedTermIds.has(subject.study_term_id);
      })
      .map((subject) => ({
        id: String(subject.id),
        label: localizedLabel(subject, lang) || `#${subject.id}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, locale, { numeric: true }));
  }, [subjects, studyTerms, passedTermId, termId, yearId, termsForYear, lang, locale]);

  const countryOptions = useMemo(
    () =>
      [...countries]
        .map((country) => ({ id: String(country.id), label: country.name }))
        .sort((a, b) => a.label.localeCompare(b.label, locale)),
    [countries, locale],
  );

  const phaseLabel = useCallback(
    (value: string) => {
      const labels: Record<string, string> = {
        studying: f?.phaseStudying ?? (lang === "ar" ? "يدرس" : "Studying"),
        makeup_pending:
          f?.phaseMakeupPending ?? (lang === "ar" ? "بانتظار الملحق" : "Makeup pending"),
        makeup: f?.phaseMakeup ?? (lang === "ar" ? "ملحق" : "Makeup"),
        year_failed: f?.phaseYearFailed ?? (lang === "ar" ? "راسب في السنة" : "Year failed"),
        program_completed:
          f?.phaseProgramCompleted ??
          (lang === "ar" ? "أتم البرنامج" : "Program completed"),
      };
      return labels[value] ?? value;
    },
    [f, lang],
  );

  const filtered = useMemo(() => {
    const sorted = [...students];
    if (sort === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, locale));
    } else {
      sorted.sort((a, b) => {
        const diff = toTimestamp(b.created_at) - toTimestamp(a.created_at);
        const byDate = diff !== 0 ? diff : b.id - a.id;
        return sort === "oldest" ? -byDate : byDate;
      });
    }
    return sorted;
  }, [students, sort, locale]);

  const isFiltered = Boolean(
    name ||
      email ||
      mobile ||
      enrollment ||
      cohortId ||
      yearId ||
      termId ||
      passedTermId ||
      passedSubjectId ||
      phase ||
      verification ||
      status ||
      gender ||
      countryId,
  );

  const handleReset = () => {
    setNameDraft("");
    setEmailDraft("");
    setMobileDraft("");
    router.replace(sort !== "newest" ? `${pathname}?sort=${sort}` : pathname, {
      scroll: false,
    });
  };

  const handleExport = async () => {
    if (filtered.length === 0 || exporting) return;
    setExporting(true);
    try {
      const rows = await loadStudentsForExport(filtered, (id) => {
        const request = dispatch(
          studentsApi.endpoints.getStudentById.initiate(id),
        );
        return request.unwrap().finally(() => request.unsubscribe());
      });
      await downloadStudentsExcel(rows, lang, {
        sheetStudents: pg?.listTitle,
        sheetCertificates: view?.certificatesTitle,
        id: lang === "ar" ? "المعرّف" : "ID",
        name: view?.name,
        email: view?.email,
        mobile: view?.mobile,
        country: view?.country,
        dateOfBirth: view?.dateOfBirth,
        gender: view?.gender,
        educationLevel: view?.educationLevel,
        joinPurpose: view?.joinPurpose,
        enrollment: view?.enrollment,
        enrolledAt: view?.enrolledAt,
        cohort: view?.cohort,
        academicYear: view?.academicYear,
        studyTerm: view?.studyTerm,
        progressPhase: view?.progressPhase,
        carriedOverStudyTerms: view?.carriedOverStudyTerms,
        canReEnroll: view?.canReEnroll,
        hasPassed: view?.hasPassed,
        hasCompletedProgram: view?.hasCompletedProgram,
        hasCompletionCertificate: view?.hasCompletionCertificate,
        accountStatus: view?.accountStatus,
        verification: view?.verification,
        certificatesCount: view?.certificatesCount,
        academyCount: view?.academyCount,
        independentCount: view?.independentCount,
        avatar: lang === "ar" ? "رابط الصورة الشخصية" : "Avatar URL",
        createdAt: view?.createdAt,
        active: pg?.active,
        inactive: pg?.inactive,
        verified: pg?.verified,
        notVerified: pg?.notVerified,
        yes: view?.yes,
        no: view?.no,
        certificateType: view?.certificateType,
        serialNumber: view?.serialNumber,
        issuedAt: view?.issuedAt,
      });
      toast.success(f?.exportDone ?? (lang === "ar" ? "تم تنزيل ملف الطلاب" : "Student file downloaded"));
    } catch {
      toast.error(
        f?.exportFailed ??
          (lang === "ar" ? "تعذر إنشاء ملف الإكسيل" : "Could not create the Excel file"),
      );
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<IStudent>[] = [
    {
      key: "name",
      header: headers.name,
      render: (_, row) => (
        <span className="font-medium truncate block min-w-0">{row.name}</span>
      ),
    },
    {
      key: "email",
      header: headers.email,
      render: (v) => <span className="truncate max-w-50 block">{v}</span>,
    },
    {
      key: "mobile",
      header: headers.mobile,
    },
    {
      key: "country",
      header: headers.country,
      render: (_, row) => (
        <span className="truncate">{row.country?.name ?? "—"}</span>
      ),
    },
    {
      key: "cohort",
      header: headers.cohort,
      render: (_, row) =>
        row.cohort ? (
          <div className="min-w-28">
            <p className="font-medium text-slate-800">{row.cohort.name}</p>
            {row.academic_year || row.study_term ? (
              <p className="text-xs text-slate-500">
                {[yearLabel(row), row.study_term?.name]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: "progressPhase",
      header: headers.phase,
      align: "center",
      render: (_, row) => {
        const label = row.progressPhase
          ? phaseLabel(row.progressPhase)
          : row.progressPhaseLabel;
        return label ? (
          <span
            className={cn(
              "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
              phaseBadgeClass(row.progressPhase),
            )}
          >
            {label}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        );
      },
    },
    {
      key: "is_verified",
      header: headers.verification,
      align: "center",
      render: (_, row) =>
        row.is_verified ? (
          <span className="inline-flex whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-medium text-white">
            {pg?.verified}
          </span>
        ) : (
          <span className="inline-flex whitespace-nowrap rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-medium text-white">
            {pg?.notVerified}
          </span>
        ),
    },
    {
      key: "enrollmentStatus",
      header: headers.enrollment,
      align: "center",
      render: (_, row) => (
        <StudentEnrollmentCell student={row} labels={enrollmentLabels} />
      ),
    },
    {
      key: "is_active",
      header: headers.status,
      align: "center",
      render: (_, row) => (
        <div className="flex items-center justify-center gap-2" dir="ltr">
          <Switch
            className={dash.statusSwitch}
            checked={getOptimisticStatus(row)}
            disabled={isPending(row)}
            onCheckedChange={(checked) => {
              toggle(row, checked).catch(() => {
                toast.error(
                  lang === "ar"
                    ? "فشل تغيير الحالة"
                    : "Failed to update status",
                );
              });
            }}
          />
          <span className="text-sm text-slate-600">
            {getOptimisticStatus(row) ? pg?.active : pg?.inactive}
          </span>
        </div>
      ),
    },
    {
      key: "id",
      header: headers.actions,
      align: "center",
      render: (_, row) => (
        <div className="flex justify-center gap-2 flex-wrap">
          <Link href={`/${lang}/students/view/${row.id}`}>
            <Button type="button" size="sm" className={dash.tableView}>
              <Eye className="w-5 h-5" />
            </Button>
          </Link>
          <DeleteConfirmDialog
            title={pg?.deleteTitle ?? ""}
            description={pg?.deleteMessage ?? ""}
            confirmText={pg?.deleteBtn ?? ""}
            cancelText={pg?.cancelBtn ?? ""}
            onConfirm={() => handleDelete(row.id)}
          />
        </div>
      ),
    },
  ];

  const showSkeleton = !sessionReady || isLoading;

  const handleSelectChange = (key: FilterKey, value: string) => {
    const updates: Partial<Record<FilterKey, string>> = { [key]: value };
    const nextYear = key === "year" ? value : yearId;
    const nextTerm = key === "term" ? value : termId;
    const nextPassedTerm = key === "passedTerm" ? value : passedTermId;

    const termBelongs = (id: string, year: string) => {
      if (!id || !year) return true;
      const term = studyTerms.find((item) => String(item.id) === id);
      return !term || String(term.academic_year_id ?? "") === year;
    };

    if (!termBelongs(nextTerm, nextYear)) updates.term = "";

    const effectiveTerm = updates.term ?? nextTerm;
    const effectivePassed = nextPassedTerm;
    if (passedSubjectId && key !== "passedSubject") {
      const subject = subjects.find((item) => String(item.id) === passedSubjectId);
      const narrowed = Boolean(effectivePassed || effectiveTerm || nextYear);
      const allowed = new Set(
        (effectivePassed
          ? studyTerms.filter((term) => String(term.id) === effectivePassed)
          : effectiveTerm
            ? studyTerms.filter((term) => String(term.id) === effectiveTerm)
            : termsForYear(nextYear)
        ).map((term) => term.id),
      );
      if (subject && narrowed && !allowed.has(subject.study_term_id)) {
        updates.passedSubject = "";
      }
    }

    setParams(updates);
  };

  const clearFilter = (key: FilterKey) => {
    if (key === "name") setNameDraft("");
    if (key === "email") setEmailDraft("");
    if (key === "mobile") setMobileDraft("");
    handleSelectChange(key, "");
  };

  const fieldClass = (active: boolean) =>
    cn(
      dash.select,
      "bg-white",
      active && "border-emerald-400 bg-emerald-50/70 font-medium text-emerald-950",
    );

  const renderSelect = (
    key: FilterKey,
    value: string,
    label: string,
    allLabel: string,
    options: { id: string; label: string }[],
  ) => (
    <FilterField label={label}>
      <select
        value={value}
        onChange={(e) => handleSelectChange(key, e.target.value)}
        className={fieldClass(Boolean(value))}
      >
        <option value="">{allLabel}</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </FilterField>
  );

  const labelOf = (options: { id: string; label: string }[], id: string) =>
    options.find((opt) => opt.id === id)?.label ?? id;

  const activeChips: { key: FilterKey; label: string }[] = [
    name ? { key: "name", label: name } : null,
    email ? { key: "email", label: email } : null,
    mobile ? { key: "mobile", label: mobile } : null,
    cohortId
      ? { key: "cohort", label: labelOf(cohortOptions, cohortId) }
      : null,
    yearId ? { key: "year", label: labelOf(yearOptions, yearId) } : null,
    termId ? { key: "term", label: labelOf(termOptions, termId) } : null,
    passedTermId
      ? { key: "passedTerm", label: labelOf(passedTermOptions, passedTermId) }
      : null,
    passedSubjectId
      ? { key: "passedSubject", label: labelOf(subjectOptions, passedSubjectId) }
      : null,
    phase ? { key: "phase", label: phaseLabel(phase) } : null,
    enrollment
      ? {
          key: "enrollment",
          label:
            enrollment === "enrolled"
              ? (f?.enrolled ?? "ملتحقون")
              : (f?.notEnrolled ?? "غير ملتحقين"),
        }
      : null,
    verification
      ? {
          key: "verification",
          label:
            verification === "verified"
              ? (pg?.verified ?? "موثّق")
              : (pg?.notVerified ?? "غير موثّق"),
        }
      : null,
    status
      ? {
          key: "status",
          label:
            status === "active"
              ? (f?.active ?? "نشط")
              : (f?.inactive ?? "موقوف"),
        }
      : null,
    gender
      ? {
          key: "gender",
          label: gender === "male" ? (f?.male ?? "ذكر") : (f?.female ?? "أنثى"),
        }
      : null,
    countryId
      ? { key: "country", label: labelOf(countryOptions, countryId) }
      : null,
  ].filter((chip): chip is { key: FilterKey; label: string } => Boolean(chip));

  return (
    <IndexListPage
      icon={UserCircle}
      title={pg?.listTitle ?? ""}
      description={pg?.listDescription}
      createHref=""
      createLabel=""
      showCreate={false}
      showSkeleton={showSkeleton}
      dir={pageDir}
    >
      <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-100">
              <SlidersHorizontal className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {f?.title ?? (lang === "ar" ? "تصفية الطلاب" : "Filter students")}
              </p>
              <p className="text-xs text-slate-500">
                {isFetching && !showSkeleton
                  ? (f?.updating ?? (lang === "ar" ? "جاري تحديث النتائج" : "Updating results"))
                  : `${f?.results ?? (lang === "ar" ? "النتائج" : "Results")}: ${filtered.length}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setParams({ sort: e.target.value })}
              className={cn(dash.select, "h-10 w-full bg-white sm:w-44")}
              aria-label={f?.sortNewest ?? "Sort"}
            >
              <option value="newest">{f?.sortNewest ?? "الأحدث أولًا"}</option>
              <option value="oldest">{f?.sortOldest ?? "الأقدم أولًا"}</option>
              <option value="name">{f?.sortName ?? "حسب الاسم"}</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 gap-1.5 rounded-xl bg-white"
              onClick={handleExport}
              disabled={filtered.length === 0 || exporting}
            >
              <Download className="size-4" />
              {exporting
                ? (f?.exporting ?? "جاري التصدير...")
                : (f?.export ?? "تصدير Excel")}
            </Button>
            {isFiltered ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 gap-1.5 rounded-xl border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                onClick={handleReset}
              >
                <RotateCcw className="size-3.5" />
                {f?.reset ?? "مسح الفلاتر"}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="space-y-5 p-4">
          <section>
            <p className="mb-2.5 text-xs font-semibold text-emerald-800">
              {f?.searchGroup ?? (lang === "ar" ? "بحث" : "Search")}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FilterField label={f?.name ?? (lang === "ar" ? "الاسم" : "Name")}>
                <Input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder={f?.namePlaceholder ?? (lang === "ar" ? "ابحث بالاسم" : "Search by name")}
                  className={cn(dash.input, "h-11 rounded-xl bg-white", nameDraft && "border-emerald-400")}
                />
              </FilterField>
              <FilterField label={f?.email ?? (lang === "ar" ? "البريد الإلكتروني" : "Email")}>
                <Input
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  placeholder={f?.emailPlaceholder ?? (lang === "ar" ? "ابحث بالبريد" : "Search by email")}
                  className={cn(dash.input, "h-11 rounded-xl bg-white", emailDraft && "border-emerald-400")}
                  dir="ltr"
                />
              </FilterField>
              <FilterField label={f?.mobile ?? (lang === "ar" ? "رقم الجوال" : "Mobile")}>
                <Input
                  value={mobileDraft}
                  onChange={(e) => setMobileDraft(e.target.value)}
                  placeholder={f?.mobilePlaceholder ?? (lang === "ar" ? "ابحث برقم الجوال" : "Search by mobile")}
                  className={cn(dash.input, "h-11 rounded-xl bg-white", mobileDraft && "border-emerald-400")}
                  dir="ltr"
                />
              </FilterField>
            </div>
          </section>

          <section>
            <p className="mb-2.5 text-xs font-semibold text-emerald-800">
              {f?.pathGroup ?? (lang === "ar" ? "المسار الدراسي" : "Academic path")}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {renderSelect(
                "cohort",
                cohortId,
                f?.cohort ?? "الدفعة",
                f?.allCohorts ?? "الدفعات",
                cohortOptions,
              )}
              {renderSelect(
                "year",
                yearId,
                f?.academicYear ?? "العام الدراسي",
                f?.allAcademicYears ?? "الأعوام الدراسية",
                yearOptions,
              )}
              {renderSelect(
                "term",
                termId,
                f?.studyTerm ?? "المحور الدراسي",
                f?.allStudyTerms ?? "المحاور الدراسية",
                termOptions,
              )}
              {renderSelect(
                "passedTerm",
                passedTermId,
                f?.passedStudyTerm ?? "محور تم اجتيازه",
                f?.allPassedStudyTerms ?? "المحاور المجتازة",
                passedTermOptions,
              )}
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-500">
                  {f?.passedSubject ?? "مادة تم اجتيازها"}
                </span>
                <SearchableSelect
                  value={passedSubjectId}
                  allLabel={f?.allPassedSubjects ?? "المواد"}
                  searchPlaceholder={
                    f?.subjectSearch ?? (lang === "ar" ? "ابحث عن مادة" : "Search subjects")
                  }
                  emptyLabel={
                    f?.noSubjects ??
                    (lang === "ar" ? "لا توجد مادة مطابقة" : "No matching subject")
                  }
                  options={subjectOptions}
                  active={Boolean(passedSubjectId)}
                  onChange={(value) => handleSelectChange("passedSubject", value)}
                />
              </div>
              {renderSelect(
                "phase",
                phase,
                f?.phase ?? "مرحلة التقدم",
                f?.allPhases ?? "مراحل التقدم",
                PHASES.map((id) => ({ id, label: phaseLabel(id) })),
              )}
              {renderSelect(
                "enrollment",
                enrollment,
                headers.enrollment,
                f?.all ?? "الالتحاق",
                [
                  { id: "enrolled", label: f?.enrolled ?? "ملتحقون" },
                  { id: "not_enrolled", label: f?.notEnrolled ?? "غير ملتحقين" },
                ],
              )}
            </div>
          </section>

          <section>
            <p className="mb-2.5 text-xs font-semibold text-emerald-800">
              {f?.accountGroup ?? (lang === "ar" ? "بيانات الحساب" : "Account")}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {renderSelect(
                "verification",
                verification,
                headers.verification,
                f?.allVerifications ?? "حالات التوثيق",
                [
                  { id: "verified", label: pg?.verified ?? "موثّق" },
                  { id: "not_verified", label: pg?.notVerified ?? "غير موثّق" },
                ],
              )}
              {renderSelect(
                "status",
                status,
                f?.status ?? "الحالة",
                f?.allStatuses ?? "الحالات",
                [
                  { id: "active", label: f?.active ?? "نشط" },
                  { id: "inactive", label: f?.inactive ?? "موقوف" },
                ],
              )}
              {renderSelect(
                "gender",
                gender,
                f?.gender ?? "النوع",
                f?.allGenders ?? "الأنواع",
                [
                  { id: "male", label: f?.male ?? "ذكر" },
                  { id: "female", label: f?.female ?? "أنثى" },
                ],
              )}
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-500">
                  {f?.country ?? "الدولة"}
                </span>
                <SearchableSelect
                  value={countryId}
                  allLabel={f?.allCountries ?? "الدول"}
                  searchPlaceholder={
                    f?.countrySearch ?? (lang === "ar" ? "ابحث عن دولة" : "Search countries")
                  }
                  emptyLabel={
                    f?.noCountries ??
                    (lang === "ar" ? "لا توجد دولة مطابقة" : "No matching country")
                  }
                  options={countryOptions}
                  active={Boolean(countryId)}
                  onChange={(value) => handleSelectChange("country", value)}
                />
              </div>
            </div>
          </section>

          {activeChips.length > 0 ? (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearFilter(chip.key)}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 ring-1 ring-emerald-200"
                >
                  <span className="truncate">{chip.label}</span>
                  <X className="size-3 shrink-0" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        isSkeleton={showSkeleton}
        searchPlaceholder={pg?.searchPlaceholder ?? "Search…"}
        className={dash.dataTableOuter}
        tableCardClassName={dash.dataTableCard}
        tableHeaderClassName={dash.dataTableHeader}
      />
    </IndexListPage>
  );
}
