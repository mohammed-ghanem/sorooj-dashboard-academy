/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import LangUseParams from "@/translate/LangUseParams";

import { useGetStudyTermsQuery } from "@/store/studyTerms/studyTermsApi";
import {
  useGetSubjectsQuery,
  useDeleteSubjectMutation,
  useToggleSubjectStatusMutation,
} from "@/store/subjects/subjectsApi";
import { useDeleteSubjectExamMutation } from "@/store/subjectExams/subjectExamsApi";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

import { useOptimisticToggle } from "@/hooks/useOptimisticToggle";
import { useSessionReady } from "@/hooks/useSessionReady";
import { cn } from "@/lib/utils";

import { BookOpenText, Edit3, Eye } from "lucide-react";
import { Column, DataTable } from "../datatable/DataTable";
import { TABLE_HEADERS } from "@/constants/tableHeaders";
import { dash } from "@/constants/dashboardUi";
import IndexListPage from "@/components/shared/IndexListPage";
import TranslateHook from "@/translate/TranslateHook";
import DeleteConfirmDialog from "../shared/DeleteConfirmDialog";
import SubjectExamActionsCell from "@/components/subjects/exam/SubjectExamActionsCell";

import type { ISubject } from "@/types/subject";
import { parseLocalizedNameFromModel } from "@/utils/localizedName";
import { ACADEMIC_STUDY_SUBJECTS_PATH } from "@/utils/lessonsPaths";
import { canDoctorMutateSubjects } from "@/lib/doctorAccess";
import { isDoctorPortal } from "@/lib/portal";

type StudyTermTab = "all" | number;

export default function Subjects() {
  const sessionReady = useSessionReady();
  const lang = LangUseParams();
  const translate = TranslateHook();
  const pageDir = lang === "ar" ? "rtl" : "ltr";

  const headers = TABLE_HEADERS[lang as "ar" | "en"].subjects;
  const pg = translate?.pages.subjects;

  const [studyTermTab, setStudyTermTab] = useState<StudyTermTab>("all");

  const { data: studyTerms = [] } = useGetStudyTermsQuery(undefined, {
    skip: !sessionReady || isDoctorPortal(),
  });

  const { data: subjects = [], isLoading } = useGetSubjectsQuery(undefined, {
    skip: !sessionReady,
  });
  const [deleteSubject] = useDeleteSubjectMutation();
  const [deleteSubjectExam] = useDeleteSubjectExamMutation();
  const [toggleStatus] = useToggleSubjectStatusMutation();

  const studyTermLabelMap = useMemo(() => {
    const m = new Map<number, string>();

    studyTerms.forEach((st) => {
      const loc = parseLocalizedNameFromModel(st);
      const label =
        lang === "ar"
          ? loc.name_ar || loc.name || loc.name_en
          : loc.name_en || loc.name || loc.name_ar;
      if (label) m.set(st.id, label);
    });

    subjects.forEach((row) => {
      const id = row.study_term_id || row.study_term?.id;
      if (!id || m.has(id)) return;
      if (row.study_term) {
        const loc = parseLocalizedNameFromModel(row.study_term);
        const label =
          lang === "ar"
            ? loc.name_ar || loc.name || loc.name_en
            : loc.name_en || loc.name || loc.name_ar;
        if (label) {
          m.set(id, label);
          return;
        }
      }
      m.set(id, `#${id}`);
    });

    return m;
  }, [studyTerms, subjects, lang]);

  const studyTermTabs = useMemo(() => {
    const counts = new Map<number, number>();
    subjects.forEach((row) => {
      const id = row.study_term_id || row.study_term?.id;
      if (!id) return;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    });

    const ids = new Set<number>([
      ...studyTerms.map((st) => st.id),
      ...counts.keys(),
    ]);

    return [...ids]
      .map((id) => ({
        id,
        label: studyTermLabelMap.get(id) || `#${id}`,
        count: counts.get(id) ?? 0,
      }))
      .sort((a, b) => a.id - b.id);
  }, [subjects, studyTerms, studyTermLabelMap]);

  const filteredSubjects = useMemo(() => {
    if (studyTermTab === "all") return subjects;
    return subjects.filter((row) => {
      const id = row.study_term_id || row.study_term?.id;
      return id === studyTermTab;
    });
  }, [subjects, studyTermTab]);

  const displayStudyTerm = (row: ISubject) => {
    const nested = row.study_term;
    if (nested) {
      const loc = parseLocalizedNameFromModel(nested);
      return lang === "ar"
        ? loc.name_ar || loc.name || loc.name_en || "—"
        : loc.name_en || loc.name || loc.name_ar || "—";
    }
    const fromMap = studyTermLabelMap.get(row.study_term_id);
    if (fromMap) return fromMap;
    return row.study_term_id ? `#${row.study_term_id}` : "—";
  };

  const { getOptimisticStatus, toggle, isPending } =
    useOptimisticToggle<ISubject>({
      getId: (row) => row.id,
      getStatus: (row) => row.is_active,
      onToggle: async (row) => {
        await toggleStatus(row.id);
      },
    });

  const displayName = (s: ISubject) => {
    const loc = parseLocalizedNameFromModel(s);
    return lang === "ar" ? loc.name_ar || loc.name : loc.name_en || loc.name;
  };

  const handleDeleteExam = async (subjectId: number) => {
    try {
      const res = await deleteSubjectExam(subjectId).unwrap();
      toast.success(res?.message);
    } catch (err: any) {
      const errorData = err?.data ?? err;
      if (errorData?.message) {
        toast.error(errorData.message);
        return;
      }
      if (errorData?.errors) {
        Object.values(errorData.errors).forEach((messages: any) =>
          messages.forEach((msg: string) => toast.error(msg)),
        );
      }
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await deleteSubject(id).unwrap();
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

  const columns: Column<ISubject>[] = [
    {
      key: "name_ar",
      header: headers.name,
      render: (_, s) => (
        <span className="font-medium text-slate-900">{displayName(s)}</span>
      ),
    },
    {
      key: "study_term_id",
      header: headers.studyTerm,
      render: (_, row) => (
        <span className="text-sm text-slate-700">{displayStudyTerm(row)}</span>
      ),
    },
    {
      key: "passed_students_count",
      header: headers.passedStudents,
      align: "center",
      render: (value) => (
        <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-bold tabular-nums text-emerald-800">
          {Number(value ?? 0) || 0}
        </span>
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
            disabled={isPending(row) || isDoctorPortal()}
            onCheckedChange={(checked) => {
              if (isDoctorPortal()) return;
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
        <div className="flex flex-col items-center gap-2 min-w-50">
          <div className="flex justify-center gap-2 flex-wrap">
            <Link
              href={`/${lang}/${ACADEMIC_STUDY_SUBJECTS_PATH}/view/${row.id}`}
            >
              <Button
                type="button"
                size="sm"
                className={dash.tableView}
                title={translate?.pages.subjects.viewSubject?.title}
              >
                <Eye className="w-5 h-5" />
              </Button>
            </Link>
            {canDoctorMutateSubjects() ? (
              <>
                <Link
                  href={`/${lang}/${ACADEMIC_STUDY_SUBJECTS_PATH}/edit/${row.id}`}
                >
                  <Button
                    type="button"
                    size="sm"
                    className={dash.tableEdit}
                    title={translate?.pages.subjects.editSubject?.title}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                </Link>

                <DeleteConfirmDialog
                  title={pg?.deleteTitle ?? ""}
                  description={pg?.deleteMessage ?? ""}
                  confirmText={pg?.deleteBtn ?? ""}
                  cancelText={pg?.cancelBtn ?? ""}
                  onConfirm={() => handleDelete(row.id)}
                />
              </>
            ) : null}
          </div>

          <SubjectExamActionsCell
            subjectId={row.id}
            lang={lang ?? "ar"}
            examUi={pg?.subjectExam}
            onDeleteExam={() => handleDeleteExam(row.id)}
          />
        </div>
      ),
    },
  ];

  const showSkeleton = !sessionReady || isLoading;

  return (
    <IndexListPage
      icon={BookOpenText}
      title={pg?.listTitle ?? ""}
      description={pg?.listDescription}
      createHref={`/${lang}/${ACADEMIC_STUDY_SUBJECTS_PATH}/create`}
      createLabel={pg?.createSubject?.title ?? ""}
      showCreate={canDoctorMutateSubjects()}
      showSkeleton={showSkeleton}
      dir={pageDir}
    >
      <div className="space-y-4">
        {studyTermTabs.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-50/80 p-1.5 ring-1 ring-slate-200/80">
            <button
              type="button"
              onClick={() => setStudyTermTab("all")}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                studyTermTab === "all"
                  ? "bg-white text-emerald-900 shadow-sm ring-1 ring-emerald-200/70"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900",
              )}
            >
              <span>
                {pg?.tabAll ??
                  (lang === "ar" ? "جميع المواد" : "All subjects")}
              </span>
              <span
                className={cn(
                  "inline-flex min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums",
                  studyTermTab === "all"
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-slate-200/70 text-slate-600",
                )}
              >
                {subjects.length}
              </span>
            </button>

            {studyTermTabs.map((tab) => {
              const active = studyTermTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudyTermTab(tab.id)}
                  className={cn(
                    "inline-flex max-w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                    active
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-300"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900",
                  )}
                  title={tab.label}
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={cn(
                      "inline-flex min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums",
                      active
                        ? "bg-slate-200 text-slate-800"
                        : "bg-slate-200/70 text-slate-600",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <DataTable
          data={filteredSubjects}
          columns={columns}
          isSkeleton={showSkeleton}
          searchPlaceholder={`${pg?.searchPlaceholder}`}
          className={dash.dataTableOuter}
          tableCardClassName={dash.dataTableCard}
          tableHeaderClassName={dash.dataTableHeader}
        />
      </div>
    </IndexListPage>
  );
}
