"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Award, Eye, Users } from "lucide-react";
import { toast } from "sonner";

import {
  useGetStudentByIdQuery,
  useUpdateStudentNameMutation,
} from "@/store/students/studentsApi";
import { useSessionReady } from "@/hooks/useSessionReady";
import TranslateHook from "@/translate/TranslateHook";
import LangUseParams from "@/translate/LangUseParams";
import { dash } from "@/constants/dashboardUi";
import { cn } from "@/lib/utils";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ViewStudentSkeleton from "@/components/skeleton/ViewStudentSkeleton";
import StudentCertificateCard from "@/components/students/StudentCertificateCard";
import CarriedOverTerms from "@/components/students/CarriedOverTerms";
import type {
  IStudent,
  IStudentAcademicYear,
  IStudentDateRange,
} from "@/types/student";

function Field({
  label,
  value,
  dir,
}: {
  label: string;
  value: string | null | undefined;
  dir?: "ltr" | "rtl";
}) {
  const display =
    value && String(value).trim() !== "" ? String(value) : "—";
  return (
    <div>
      <Label className="font-semibold text-slate-800">{label}</Label>
      <div className={cn(dash.viewFieldBox)} dir={dir}>
        {display}
      </div>
    </div>
  );
}

function pickText(primary: string | null, fallback: string | null) {
  if (primary && String(primary).trim() !== "") return primary;
  if (fallback && String(fallback).trim() !== "") return fallback;
  return null;
}

function formatDateRange(range: IStudentDateRange | null) {
  if (!range) return null;
  const start = range.start_date?.trim() || "";
  const end = range.end_date?.trim() || "";
  if (start && end) return `${start} — ${end}`;
  return start || end || null;
}

function formatAcademicYear(year: IStudentAcademicYear | null) {
  if (!year) return null;
  const label = year.sequenceLabel || (year.sequence ? String(year.sequence) : "");
  const dates = formatDateRange({
    start_date: year.start_date,
    end_date: year.end_date,
  });
  if (label && dates) return `${label} (${dates})`;
  return label || dates || null;
}

function yesNo(
  value: boolean | null,
  labels: { yes?: string; no?: string },
) {
  if (value === true) return labels.yes;
  if (value === false) return labels.no;
  return null;
}

function phaseText(phase: string | null, lang: string | undefined) {
  const labels: Record<string, string> =
    lang === "ar"
      ? {
          studying: "يدرس",
          makeup_pending: "بانتظار الملحق",
          makeup: "ملحق",
          year_failed: "راسب في السنة",
          program_completed: "أتم البرنامج",
        }
      : {
          studying: "Studying",
          makeup_pending: "Makeup pending",
          makeup: "Makeup",
          year_failed: "Year failed",
          program_completed: "Program completed",
        };
  if (!phase) return null;
  return labels[phase] || phase;
}

function apiErrorMessage(err: unknown, fallback: string) {
  if (!err || typeof err !== "object" || !("data" in err)) return fallback;
  const data = (err as { data?: unknown }).data;
  if (!data || typeof data !== "object") return fallback;
  const body = data as {
    message?: string;
    errors?: Record<string, string[] | string>;
  };
  const firstError = body.errors
    ? Object.values(body.errors).flat()[0]
    : undefined;
  if (firstError) return String(firstError);
  if (body.message) return body.message;
  return fallback;
}

export default function ViewStudent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sessionReady = useSessionReady();
  const translate = TranslateHook();
  const lang = LangUseParams();
  const pageDir = lang === "ar" ? "rtl" : "ltr";

  const t = translate?.pages.students?.viewStudent;
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [updateStudentName, { isLoading: savingName }] =
    useUpdateStudentNameMutation();

  const { data: student, isLoading, isError } = useGetStudentByIdQuery(
    Number(id),
    { skip: !sessionReady || !id || Number.isNaN(Number(id)) },
  );

  useEffect(() => {
    setEditingName(false);
    setNameDraft("");
  }, [id]);

  if (!sessionReady || isLoading) {
    return <ViewStudentSkeleton />;
  }

  if (isError || !student) {
    return (
      <div
        className={cn(dash.formPage, "text-center text-muted-foreground")}
        dir={pageDir}
      >
        {t?.notFound}
      </div>
    );
  }

  const s: IStudent = student;

  const handleSaveName = async () => {
    const nextName = nameDraft.trim();
    if (!nextName) {
      toast.error(
        t?.nameRequired ??
          (lang === "ar" ? "يرجى إدخال الاسم" : "Please enter the name"),
      );
      return;
    }
    try {
      const res = await updateStudentName({
        id: s.id,
        name: nextName,
      }).unwrap();
      setEditingName(false);
      toast.success(
        res?.message ||
          t?.nameUpdated ||
          (lang === "ar" ? "تم تحديث اسم الطالب" : "Student name updated"),
      );
    } catch (err) {
      toast.error(
        apiErrorMessage(
          err,
          t?.nameUpdateFailed ??
            (lang === "ar"
              ? "تعذر تحديث اسم الطالب"
              : "Could not update the student name"),
        ),
      );
    }
  };

  const certificateTabs =
    s.tabs.length > 0
      ? s.tabs
      : s.certificates.length > 0
        ? [
            {
              key: "all",
              label: t?.certificatesTitle ?? "",
              count: s.certificates.length,
              certificates: s.certificates,
            },
          ]
        : [];

  return (
    <div className={dash.formPage} dir={pageDir}>
      <Card className={dash.formCard}>
        <CardHeader className={dash.formCardHeader}>
          <CardTitle className="flex flex-wrap items-start gap-4 text-xl md:text-2xl font-bold text-slate-900">
            <span className={dash.pageIconBox}>
              <Eye className="w-6 h-6" />
            </span>
            <div className="space-y-2 min-w-0">
              <span className="leading-tight block">{t?.title}</span>
              <CardDescription className={cn(dash.listDescription, "mt-0")}>
                {t?.description}
              </CardDescription>
            </div>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-8 px-4 py-8 md:px-10 md:py-10">
          <section className={dash.sectionNeutral}>
            <div className="mb-6 flex flex-wrap items-start gap-4">
              <span className={dash.sectionIconWrap}>
                <Users className="h-5 w-5" strokeWidth={2} />
              </span>
              <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
                {t?.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
              {s.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.avatar}
                  alt=""
                  className="h-22 w-22 rounded-2xl object-cover border border-slate-200/90 shadow-sm ring-1 ring-slate-900/5"
                />
              ) : (
                <div className="h-22 w-22 rounded-2xl border border-slate-200/90 bg-slate-50 flex items-center justify-center text-2xl font-semibold text-slate-600 ring-1 ring-slate-900/5">
                  {s.name?.charAt(0)?.toUpperCase() ?? "—"}
                </div>
              )}
              <div className="space-y-1 min-w-0">
                <p className="text-lg font-semibold text-slate-900 truncate">
                  {s.name}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {s.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <Label className="font-semibold text-slate-800">
                  {t?.name ?? ""}
                </Label>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {editingName ? (
                    <Input
                      value={nameDraft}
                      onChange={(event) => setNameDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleSaveName();
                        }
                      }}
                      disabled={savingName}
                      className="h-10 min-w-48 flex-1 rounded-xl"
                      autoFocus
                    />
                  ) : (
                    <div
                      className={cn(dash.viewFieldBox, "mt-0 min-w-48 flex-1")}
                    >
                      {s.name?.trim() ? s.name : "—"}
                    </div>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="h-10 rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-700"
                    disabled={editingName || savingName}
                    onClick={() => {
                      setNameDraft(s.name ?? "");
                      setEditingName(true);
                    }}
                  >
                    {t?.editName ?? "تعديل"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-10 rounded-xl bg-emerald-600 px-4 text-white hover:bg-emerald-700"
                    disabled={!editingName || savingName}
                    onClick={() => void handleSaveName()}
                  >
                    {savingName
                      ? (t?.savingName ?? "جارٍ الحفظ...")
                      : (t?.saveName ?? "حفظ")}
                  </Button>
                </div>
              </div>
              <Field label={t?.email ?? ""} value={s.email} />
              <Field
                label={t?.mobile ?? ""}
                value={s.mobile}
                dir="ltr"
              />
              <Field
                label={t?.country ?? ""}
                value={s.country?.name}
              />
              <Field
                label={t?.dateOfBirth ?? ""}
                value={s.date_of_birth}
              />
              <Field
                label={t?.gender ?? ""}
                value={pickText(s.genderLabel, s.gender) ?? undefined}
              />
              <Field
                label={t?.educationLevel ?? ""}
                value={
                  pickText(s.educationLevelLabel, s.educationLevel) ??
                  undefined
                }
              />
              <Field
                label={t?.joinPurpose ?? ""}
                value={
                  pickText(s.joinPurposeLabel, s.joinPurpose) ?? undefined
                }
              />
              <Field
                label={t?.enrollment ?? ""}
                value={
                  pickText(s.enrollmentStatusLabel, s.enrollmentStatus) ??
                  undefined
                }
              />
              <Field
                label={t?.enrolledAt ?? ""}
                value={s.enrolled_at}
              />
              <Field
                label={t?.cohort ?? ""}
                value={s.cohort?.name}
              />
              <Field
                label={t?.academicYear ?? ""}
                value={formatAcademicYear(s.academic_year)}
              />
              <Field
                label={t?.studyTerm ?? ""}
                value={s.study_term?.name}
              />
              <Field
                label={t?.makeupExamPeriod ?? ""}
                value={formatDateRange(s.makeup_exam_period)}
              />
              <Field
                label={t?.progressPhase ?? ""}
                value={phaseText(s.progressPhase, lang) ?? undefined}
              />
              <div>
                <Label className="font-semibold text-slate-800">
                  {t?.carriedOverStudyTerms ?? "المحاور المرحّلة"}
                </Label>
                <div className={cn(dash.viewFieldBox)}>
                  <CarriedOverTerms
                    terms={s.carried_over_study_terms}
                    emptyLabel={t?.noCarriedOver ?? "لا يوجد"}
                  />
                </div>
              </div>
              <Field
                label={t?.canReEnroll ?? "قابلية إعادة القيد"}
                value={yesNo(s.can_re_enroll, { yes: t?.yes, no: t?.no })}
              />
              <Field
                label={t?.hasPassed ?? ""}
                value={yesNo(s.has_passed, { yes: t?.yes, no: t?.no })}
              />
              <Field
                label={t?.hasCompletedProgram ?? ""}
                value={yesNo(s.has_completed_program, {
                  yes: t?.yes,
                  no: t?.no,
                })}
              />
              <Field
                label={t?.hasCompletionCertificate ?? ""}
                value={yesNo(s.has_program_completion_certificate, {
                  yes: t?.yes,
                  no: t?.no,
                })}
              />
            </div>
          </section>

          <Separator />

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 px-5 py-4">
            <Label className="font-semibold text-slate-800">
              {t?.accountStatus}
            </Label>
            {s.is_active ? (
              <Badge className="bg-emerald-600 hover:bg-emerald-600 font-semibold px-3 py-1">
                {translate?.pages.students.active}
              </Badge>
            ) : (
              <Badge variant="destructive" className="font-semibold px-3 py-1">
                {translate?.pages.students.inactive}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 px-5 py-4">
            <Label className="font-semibold text-slate-800">
              {t?.verification}
            </Label>
            {s.is_verified ? (
              <Badge className="bg-sky-600 hover:bg-sky-600 font-semibold px-3 py-1">
                {translate?.pages.students.verified}
              </Badge>
            ) : (
              <Badge variant="secondary" className="font-semibold px-3 py-1">
                {translate?.pages.students.notVerified}
              </Badge>
            )}
          </div>

          <Separator />

          <section className={dash.sectionNeutral}>
            <div className="mb-6 flex flex-wrap items-start gap-4">
              <span className={dash.sectionIconWrap}>
                <Award className="h-5 w-5" strokeWidth={2} />
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {t?.certificatesTitle}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t?.certificatesCount}: {s.certificates_count} ·{" "}
                  {t?.academyCount}: {s.academy_count} ·{" "}
                  {t?.independentCount}: {s.independent_count}
                </p>
              </div>
            </div>

            {certificateTabs.length === 0 ? (
              <p className="text-sm text-slate-500">{t?.noCertificates}</p>
            ) : (
              <div className="space-y-6">
                {certificateTabs.map((tab) => (
                  <div key={tab.key} className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-800">
                      {tab.label} ({tab.count})
                    </h4>
                    {tab.certificates.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-emerald-800/20 bg-[#f7f4ec]/60 px-6 py-5 text-sm text-slate-500">
                        {t?.noCertificates}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {tab.certificates.map((cert) => (
                          <StudentCertificateCard
                            key={cert.id}
                            cert={cert}
                            dir={pageDir}
                            labels={{
                              type: t?.certificateType,
                              serial: t?.serialNumber,
                              issued: t?.issuedAt,
                              viewImage: t?.viewImage,
                              downloadPdf: t?.downloadPdf,
                              close: t?.closeCertificate,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {s.created_at ? (
            <>
              <Separator />
              <Field
                label={t?.createdAt ?? ""}
                value={s.created_at}
              />
            </>
          ) : null}

          <Button
            type="button"
            className={dash.viewBackButton}
            onClick={() => router.back()}
          >
            {t?.backBtn}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
