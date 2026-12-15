export const ACADEMIC_YEAR_ERROR = 'Akademik yılı 2025-2026 biçiminde giriniz.';

export const parseAcademicYear = (value: string): string | null => {
  const match = value.trim().match(/^(\d{4})\s*[-–/]\s*(\d{4})$/);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) return null;
  return `${match[1]}-${match[2]}`;
};
