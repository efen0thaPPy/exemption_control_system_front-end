export type TransferType = 'LATERAL_TRANSFER' | 'VERTICAL_TRANSFER' | 'PREVIOUS_EDUCATION';

export const getTransferTypeLabel = (type?: TransferType | null): string => {
  switch (type) {
    case 'LATERAL_TRANSFER':
      return 'Yatay Geçiş';
    case 'VERTICAL_TRANSFER':
      return 'Dikey Geçiş (DGS)';
    case 'PREVIOUS_EDUCATION':
      return 'Önceki Öğrenim';
    default:
      return type || '-';
  }
};

export type AssignedGrade = 'FIRST_YEAR' | 'SECOND_YEAR' | 'THIRD_YEAR' | 'FOURTH_YEAR';

export interface AssignedInfo {
  assignedGrade?: AssignedGrade | null;
  sumOfCredits?: number | null;
}

export const getAssignedGradeLabel = (grade?: AssignedGrade | null): string => {
  switch (grade) {
    case 'FIRST_YEAR':
      return '1. Sınıf';
    case 'SECOND_YEAR':
      return '2. Sınıf';
    case 'THIRD_YEAR':
      return '3. Sınıf';
    case 'FOURTH_YEAR':
      return '4. Sınıf';
    default:
      return 'Belirlenmedi';
  }
};

export type CourseLanguage = 'TURKISH' | 'ENGLISH';

export type CourseType = 'COMMON_MANDATORY' | 'MANDATORY' | 'ELECTIVE';

export const getCourseTypeLabel = (type?: CourseType | null): string => {
  switch (type) {
    case 'COMMON_MANDATORY':
      return 'Ortak Zorunlu';
    case 'MANDATORY':
      return 'Zorunlu';
    case 'ELECTIVE':
      return 'Seçmeli';
    default:
      return 'Belirtilmedi';
  }
};

export type Grade = 'AA' | 'BA' | 'BB' | 'CB' | 'CC' | 'DC' | 'DD' | 'FD' | 'FF' | 'S' | 'U' | 'M' | 'ET';

export const PASSING_GRADES: readonly Grade[] = ['AA', 'BA', 'BB', 'CB', 'CC', 'S', 'M', 'ET'] as const;

export const isPassingGrade = (grade?: Grade | null): boolean => {
  if (!grade) return false;
  return PASSING_GRADES.includes(grade);
};

export type ExemptionStatus = 'PASSED' | 'PENDING' | 'FAILED';

export type ApplicationStatus = 'PENDING' | 'CONCLUDED';

export type ContentMode = 'SEPARATE' | 'COMBINED';

export interface ValidateResponseDto {
  errors: string[];
  warnings: string[];
  coursesWithoutContent?: string[];
  valid: boolean;
}

export interface TranscriptCourses {
  courseCode: string;
  courseName: string;
  semester?: string;
  courseLanguage?: CourseLanguage;
  ects: number;
  grade?: Grade;
}

export interface TranscriptDto {
  firstName: string;
  lastName: string;
  university: string;
  transcriptCourses: TranscriptCourses[];
}

export interface ErciyesCourseResponseDto {
  courseCode: string;
  courseName: string;
  semesterName?: string;
  courseType: CourseType;
  ects: number;
}

export interface SelectedCourseRequestDto {
  courseCode: string;
  courseName: string;
  semester: string;
  courseLanguage?: CourseLanguage;
  courseType?: CourseType;
  ects: number;
  grade?: Grade;
  targetCourseCode: string;
}

export interface TranscriptRequestDto {
  firstName: string;
  lastName: string;
  university: string;
}

export interface ApplicationRequestDto {
  transcriptRequestDto: TranscriptRequestDto;
  courses: SelectedCourseRequestDto[];
  transferType: TransferType;
  isGraduated?: boolean | null;
  isAssociated?: boolean | null;
}

export interface ApplicationUserResponseDto {
  trackingCode: string;
  message: string;
}

export interface Student {
  firstName: string;
  lastName: string;
  university: string;
}

export interface SelectedCourseResponse {
  id?: number;
  courseCode: string;
  courseName: string;
  semesterName?: string;
  semester?: string;
  courseLanguage?: CourseLanguage;
  courseType?: CourseType;
  ects: number;
  grade?: Grade;
  targetCourseCode: string | null;
  exemptionStatus: ExemptionStatus;
}

export interface TargetCourseUpdateResponseDto {
  selectedCourse: SelectedCourseResponse;
  warnings: string[];
}

export interface ApplicationResponseDto {
  student: Student;
  trackingCode: string;
  applicationStatus: ApplicationStatus;
  transferType: TransferType;
  selectedCourses: SelectedCourseResponse[];
  academicYear?: string;
  assignedInfo?: AssignedInfo | null;
}

export interface SimpleApplicationResponseDto {
  firstName: string;
  lastName: string;
  university: string;
  trackingCode: string;
  applicationStatus: ApplicationStatus;
  transferType: TransferType;
}

export interface ExemptionResponseDto {
  sourceCourseCode?: string;
  sourceCourseName?: string;
  targetCourseCode?: string;
  targetCourseName?: string;
  llmReport?: string;
  missingTopics?: string;
  llmSimilarityPercent?: number;
  vectorSimilarityPercent?: number;
}

export interface CourseContentDto {
  courseContents: string;
}

export type StaffRole = 'COMMITTEE' | 'ADMIN';

export const getRoleLabel = (role?: StaffRole | null): string => {
  switch (role) {
    case 'ADMIN':
      return 'Yönetici';
    case 'COMMITTEE':
      return 'Komisyon';
    default:
      return role || '-';
  }
};

export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface AuthResponseDto {
  token: string;
  tokenType: string;
  expiresInMs: number;
  username: string;
  fullName: string;
  role: StaffRole;
}

export interface UserResponseDto {
  id: number;
  username: string;
  fullName: string;
  role: StaffRole;
  enabled: boolean;
}

export interface CreateUserRequestDto {
  username: string;
  password: string;
  fullName: string;
  role: StaffRole;
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  detail?: string;
}
