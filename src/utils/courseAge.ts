import type { CourseType, TransferType } from '../types';

export const MAX_COURSE_AGE = 5;

export const parseIssuedYear = (semester?: string): number | null => {
  const year = (semester ?? '').split(' ')[0].split('-')[0];
  return /^\d{4}$/.test(year) ? Number(year) : null;
};

export const getCourseAgeError = (
  semester: string | undefined,
  transferType: TransferType,
  targetType?: CourseType
): string | null => {
  if (transferType !== 'PREVIOUS_EDUCATION' || targetType === 'COMMON_MANDATORY') return null;
  const issuedYear = parseIssuedYear(semester);
  if (issuedYear === null) {
    return 'Dersin alındığı yıl transkriptten okunamadı. Yalnızca ortak zorunlu bir dersle eşleştirilebilir.';
  }
  if (new Date().getFullYear() - issuedYear > MAX_COURSE_AGE) {
    return `Bu ders ${issuedYear} yılına ait, ${MAX_COURSE_AGE} yıldan eski. Yalnızca ortak zorunlu bir dersle eşleştirilebilir.`;
  }
  return null;
};
