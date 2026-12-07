import type { IStudent, IStudentCertificate } from "@/types/student";
import type { WorkSheet } from "xlsx";

export type StudentsExcelCopy = {
  sheetStudents?: string;
  sheetCertificates?: string;
  id?: string;
  name?: string;
  email?: string;
  mobile?: string;
  country?: string;
  dateOfBirth?: string;
  gender?: string;
  educationLevel?: string;
  joinPurpose?: string;
  enrollment?: string;
  enrolledAt?: string;
  cohort?: string;
  academicYear?: string;
  academicYearStart?: string;
  academicYearEnd?: string;
  studyTerm?: string;
  makeupStart?: string;
  makeupEnd?: string;
  progressPhase?: string;
  carriedOverStudyTerms?: string;
  canReEnroll?: string;
  hasPassed?: string;
  hasCompletedProgram?: string;
  hasCompletionCertificate?: string;
  accountStatus?: string;
  verification?: string;
  accountType?: string;
  certificatesCount?: string;
  academyCount?: string;
  independentCount?: string;
  certificatesList?: string;
  avatar?: string;
  createdAt?: string;
  active?: string;
  inactive?: string;
  verified?: string;
  notVerified?: string;
  yes?: string;
  no?: string;
  certificateTitle?: string;
  certificateGroup?: string;
  certificateType?: string;
  serialNumber?: string;
  issuedAt?: string;
  pdfUrl?: string;
  imageUrl?: string;
};

type ExcelLabels = { [K in keyof StudentsExcelCopy]-?: string };

const AR: ExcelLabels = {
  sheetStudents: "الطلاب",
  sheetCertificates: "الشهادات",
  id: "المعرّف",
  name: "الاسم",
  email: "البريد الإلكتروني",
  mobile: "رقم الجوال",
  country: "الدولة",
  dateOfBirth: "تاريخ الميلاد",
  gender: "الجنس",
  educationLevel: "المستوى التعليمي",
  joinPurpose: "هدف الانضمام",
  enrollment: "حالة الالتحاق",
  enrolledAt: "تاريخ الالتحاق",
  cohort: "الدفعة",
  academicYear: "السنة الدراسية",
  academicYearStart: "بداية العام الدراسي",
  academicYearEnd: "نهاية العام الدراسي",
  studyTerm: "المحور الدراسي",
  makeupStart: "بداية فترة الملحق",
  makeupEnd: "نهاية فترة الملحق",
  progressPhase: "مرحلة التقدم",
  carriedOverStudyTerms: "المحاور المرحّلة",
  canReEnroll: "قابلية إعادة القيد",
  hasPassed: "اجتاز السنة",
  hasCompletedProgram: "أكمل البرنامج",
  hasCompletionCertificate: "شهادة إتمام البرنامج",
  accountStatus: "حالة الحساب",
  verification: "التحقق",
  accountType: "نوع الحساب",
  certificatesCount: "إجمالي الشهادات",
  academyCount: "شهادات أكاديمية",
  independentCount: "شهادات المسارات المستقلة",
  certificatesList: "قائمة الشهادات",
  avatar: "رابط الصورة الشخصية",
  createdAt: "تاريخ الإنشاء",
  active: "نشط",
  inactive: "غير نشط",
  verified: "موثّق",
  notVerified: "غير موثّق",
  yes: "نعم",
  no: "لا",
  certificateTitle: "عنوان الشهادة",
  certificateGroup: "مجموعة الشهادة",
  certificateType: "نوع الشهادة",
  serialNumber: "الرقم التسلسلي",
  issuedAt: "تاريخ الإصدار",
  pdfUrl: "رابط ملف PDF",
  imageUrl: "رابط صورة الشهادة",
};

const EN: ExcelLabels = {
  sheetStudents: "Students",
  sheetCertificates: "Certificates",
  id: "ID",
  name: "Full name",
  email: "Email",
  mobile: "Mobile",
  country: "Country",
  dateOfBirth: "Date of birth",
  gender: "Gender",
  educationLevel: "Education level",
  joinPurpose: "Join purpose",
  enrollment: "Enrollment",
  enrolledAt: "Enrolled at",
  cohort: "Cohort",
  academicYear: "Academic year",
  academicYearStart: "Academic year start",
  academicYearEnd: "Academic year end",
  studyTerm: "Study term",
  makeupStart: "Makeup period start",
  makeupEnd: "Makeup period end",
  progressPhase: "Progress phase",
  carriedOverStudyTerms: "Carried-over study terms",
  canReEnroll: "Can re-enroll",
  hasPassed: "Passed the year",
  hasCompletedProgram: "Completed the program",
  hasCompletionCertificate: "Program completion certificate",
  accountStatus: "Account status",
  verification: "Verification",
  accountType: "Account type",
  certificatesCount: "Total certificates",
  academyCount: "Academy certificates",
  independentCount: "Independent track certificates",
  certificatesList: "Certificates list",
  avatar: "Avatar URL",
  createdAt: "Created at",
  active: "Active",
  inactive: "Inactive",
  verified: "Verified",
  notVerified: "Not verified",
  yes: "Yes",
  no: "No",
  certificateTitle: "Certificate title",
  certificateGroup: "Certificate group",
  certificateType: "Certificate type",
  serialNumber: "Serial number",
  issuedAt: "Issued at",
  pdfUrl: "PDF URL",
  imageUrl: "Certificate image URL",
};

function labelsFor(lang: string, copy?: StudentsExcelCopy): ExcelLabels {
  const base = lang === "ar" ? AR : EN;
  if (!copy) return base;
  const merged = { ...base };
  for (const key of Object.keys(base) as (keyof ExcelLabels)[]) {
    const value = copy[key];
    if (value && value.trim()) merged[key] = value;
  }
  return merged;
}

function text(value: string | null | undefined) {
  return value && String(value).trim() ? String(value).trim() : "";
}

function pickText(
  primary: string | null | undefined,
  fallback: string | null | undefined,
) {
  return text(primary) || text(fallback);
}

function yesNo(value: boolean | null | undefined, labels: ExcelLabels) {
  if (value === true) return labels.yes;
  if (value === false) return labels.no;
  return "";
}

function joinList(items: string[]) {
  return items.filter(Boolean).join(" | ");
}

function studentCertificates(student: IStudent): IStudentCertificate[] {
  if (student.certificates.length > 0) return student.certificates;
  const seen = new Set<number>();
  return student.tabs.flatMap((tab) => tab.certificates).filter((cert) => {
    if (!cert.id || seen.has(cert.id)) return false;
    seen.add(cert.id);
    return true;
  });
}

function certificateSummary(cert: IStudentCertificate) {
  const title = pickText(cert.displayTitle, cert.title);
  const serial = text(cert.serialNumber);
  if (title && serial) return `${title} (${serial})`;
  return title || serial;
}

function sheetName(name: string) {
  return name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Sheet";
}

function applySheetLayout(
  XLSX: typeof import("xlsx"),
  ws: WorkSheet,
) {
  const ref = ws["!ref"];
  if (!ref) return;
  ws["!autofilter"] = { ref };
  const range = XLSX.utils.decode_range(ref);
  const widths: number[] = [];
  const lastRow = Math.min(range.e.r, range.s.r + 80);
  for (let c = range.s.c; c <= range.e.c; c++) {
    let max = 12;
    for (let r = range.s.r; r <= lastRow; r++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      const len = cell?.v == null ? 0 : String(cell.v).length;
      if (len > max) max = len;
    }
    widths.push(Math.min(Math.max(max + 2, 14), 46));
  }
  ws["!cols"] = widths.map((wch) => ({ wch }));
}

function forceTextColumn(
  XLSX: typeof import("xlsx"),
  ws: WorkSheet,
  rows: Record<string, unknown>[],
  header: string,
  headers: string[],
) {
  const col = headers.indexOf(header);
  if (col < 0) return;
  rows.forEach((row, index) => {
    const ref = XLSX.utils.encode_cell({ r: index + 1, c: col });
    const cell = ws[ref];
    if (!cell) return;
    cell.t = "s";
    cell.v = String(row[header] ?? "");
    delete cell.w;
  });
}

export async function downloadStudentsExcel(
  students: IStudent[],
  lang: string,
  copy?: StudentsExcelCopy,
) {
  const XLSX = await import("xlsx");
  const labels = labelsFor(lang, copy);

  const studentRows = students.map((student) => {
    const certs = studentCertificates(student);
    const year = student.academic_year;
    return {
      [labels.id]: student.id,
      [labels.name]: text(student.name),
      [labels.email]: text(student.email),
      [labels.mobile]: text(student.mobile),
      [labels.gender]: pickText(student.genderLabel, student.gender),
      [labels.dateOfBirth]: text(student.date_of_birth),
      [labels.country]: text(student.country?.name),
      [labels.educationLevel]: pickText(
        student.educationLevelLabel,
        student.educationLevel,
      ),
      [labels.joinPurpose]: pickText(
        student.joinPurposeLabel,
        student.joinPurpose,
      ),
      [labels.cohort]: text(student.cohort?.name),
      [labels.academicYear]:
        text(year?.sequenceLabel) ||
        (year?.sequence ? String(year.sequence) : ""),
      [labels.academicYearStart]: text(year?.start_date),
      [labels.academicYearEnd]: text(year?.end_date),
      [labels.studyTerm]: text(student.study_term?.name),
      [labels.progressPhase]: pickText(
        student.progressPhaseLabel,
        student.progressPhase,
      ),
      [labels.enrollment]: pickText(
        student.enrollmentStatusLabel,
        student.enrollmentStatus,
      ),
      [labels.enrolledAt]: text(student.enrolled_at),
      [labels.makeupStart]: text(student.makeup_exam_period?.start_date),
      [labels.makeupEnd]: text(student.makeup_exam_period?.end_date),
      [labels.carriedOverStudyTerms]: joinList(
        student.carried_over_study_terms.map((term) => text(term.name)),
      ),
      [labels.canReEnroll]: yesNo(student.can_re_enroll, labels),
      [labels.hasPassed]: yesNo(student.has_passed, labels),
      [labels.hasCompletedProgram]: yesNo(
        student.has_completed_program,
        labels,
      ),
      [labels.hasCompletionCertificate]: yesNo(
        student.has_program_completion_certificate,
        labels,
      ),
      [labels.verification]: student.is_verified
        ? labels.verified
        : labels.notVerified,
      [labels.accountStatus]: student.is_active ? labels.active : labels.inactive,
      [labels.accountType]: text(student.type),
      [labels.certificatesCount]: student.certificates_count,
      [labels.academyCount]: student.academy_count,
      [labels.independentCount]: student.independent_count,
      [labels.certificatesList]: joinList(certs.map(certificateSummary)),
      [labels.avatar]: text(student.avatar),
      [labels.createdAt]: text(student.created_at),
    };
  });

  const studentHeaders = [
    labels.id,
    labels.name,
    labels.email,
    labels.mobile,
    labels.gender,
    labels.dateOfBirth,
    labels.country,
    labels.educationLevel,
    labels.joinPurpose,
    labels.cohort,
    labels.academicYear,
    labels.academicYearStart,
    labels.academicYearEnd,
    labels.studyTerm,
    labels.progressPhase,
    labels.enrollment,
    labels.enrolledAt,
    labels.makeupStart,
    labels.makeupEnd,
    labels.carriedOverStudyTerms,
    labels.canReEnroll,
    labels.hasPassed,
    labels.hasCompletedProgram,
    labels.hasCompletionCertificate,
    labels.verification,
    labels.accountStatus,
    labels.accountType,
    labels.certificatesCount,
    labels.academyCount,
    labels.independentCount,
    labels.certificatesList,
    labels.avatar,
    labels.createdAt,
  ];

  const studentsSheet = XLSX.utils.json_to_sheet(studentRows, {
    header: studentHeaders,
  });
  forceTextColumn(XLSX, studentsSheet, studentRows, labels.mobile, studentHeaders);
  applySheetLayout(XLSX, studentsSheet);

  const certificateHeaders = [
    labels.id,
    labels.name,
    labels.email,
    labels.mobile,
    labels.certificateTitle,
    labels.certificateGroup,
    labels.certificateType,
    labels.serialNumber,
    labels.issuedAt,
    labels.pdfUrl,
    labels.imageUrl,
  ];

  const certificateRows = students.flatMap((student) =>
    studentCertificates(student).map((cert) => ({
      [labels.id]: student.id,
      [labels.name]: text(student.name),
      [labels.email]: text(student.email),
      [labels.mobile]: text(student.mobile),
      [labels.certificateTitle]: pickText(cert.displayTitle, cert.title),
      [labels.certificateGroup]: pickText(cert.groupLabel, cert.group),
      [labels.certificateType]: pickText(cert.typeLabel, cert.type),
      [labels.serialNumber]: text(cert.serialNumber),
      [labels.issuedAt]: pickText(cert.issuedAtLabel, cert.issuedAt),
      [labels.pdfUrl]: text(cert.pdfUrl) || text(cert.downloadUrl),
      [labels.imageUrl]: text(cert.imageUrl),
    })),
  );

  const certificatesSheet = XLSX.utils.json_to_sheet(certificateRows, {
    header: certificateHeaders,
  });
  forceTextColumn(
    XLSX,
    certificatesSheet,
    certificateRows,
    labels.mobile,
    certificateHeaders,
  );
  applySheetLayout(XLSX, certificatesSheet);

  const workbook = XLSX.utils.book_new();
  workbook.Props = {
    Title: labels.sheetStudents,
    CreatedDate: new Date(),
  };
  if (lang === "ar") {
    workbook.Workbook = { Views: [{ RTL: true }] };
  }
  XLSX.utils.book_append_sheet(
    workbook,
    studentsSheet,
    sheetName(labels.sheetStudents),
  );
  XLSX.utils.book_append_sheet(
    workbook,
    certificatesSheet,
    sheetName(labels.sheetCertificates),
  );

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `students-${stamp}.xlsx`);
}
