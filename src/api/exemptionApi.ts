import { apiClient } from './apiClient';
import type {
  ApplicationRequestDto,
  ApplicationResponseDto,
  ApplicationStatus,
  ApplicationUserResponseDto,
  AuthResponseDto,
  CourseContentDto,
  CreateUserRequestDto,
  ErciyesCourseResponseDto,
  ExemptionResponseDto,
  ExemptionStatus,
  LoginRequestDto,
  SelectedCourseRequestDto,
  SelectedCourseResponse,
  SimpleApplicationResponseDto,
  TargetCourseUpdateResponseDto,
  TranscriptDto,
  TransferType,
  UserResponseDto,
  ValidateResponseDto,
} from '../types';

export interface GetErciyesCoursesParams {
  transferType: TransferType;
  academicYear?: string;
  isGraduated?: boolean | null;
  isAssociated?: boolean | null;
}

export const exemptionApi = {
  /**
   * Authenticate staff user (COMMITTEE or ADMIN) and receive JWT token
   * POST /api/auth/login
   */
  async login(dto: LoginRequestDto): Promise<AuthResponseDto> {
    const response = await apiClient.post<AuthResponseDto>('/api/auth/login', dto);
    return response.data;
  },

  /**
   * Validate stored Bearer JWT and fetch current staff user profile
   * GET /api/auth/me
   */
  async getCurrentUser(): Promise<UserResponseDto> {
    const response = await apiClient.get<UserResponseDto>('/api/auth/me');
    return response.data;
  },

  /**
   * List all staff users (ADMIN only)
   * GET /api/admin/users
   */
  async getAdminUsers(): Promise<UserResponseDto[]> {
    const response = await apiClient.get<UserResponseDto[]>('/api/admin/users');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Create a new staff user (ADMIN only)
   * POST /api/admin/users
   */
  async createAdminUser(dto: CreateUserRequestDto): Promise<UserResponseDto> {
    const response = await apiClient.post<UserResponseDto>('/api/admin/users', dto);
    return response.data;
  },

  /**
   * Enable or disable a staff user account (ADMIN only)
   * PATCH /api/admin/users/{id}/enabled?enabled=true|false
   */
  async setAdminUserEnabled(id: number, enabled: boolean): Promise<UserResponseDto> {
    const response = await apiClient.patch<UserResponseDto>(
      `/api/admin/users/${encodeURIComponent(id)}/enabled`,
      null,
      {
        params: { enabled },
      }
    );
    return response.data;
  },

  /**
   * Fetch all available curriculum academic years from backend
   * GET /api/erciyes/academic-years
   */
  async getAcademicYears(): Promise<string[]> {
    const response = await apiClient.get<string[]>('/api/erciyes/academic-years');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Fetch active / maximum academic year from backend
   * GET /api/erciyes/academic-years/max-academic-year
   */
  async getMaxAcademicYear(): Promise<string> {
    const response = await apiClient.get<string>('/api/erciyes/academic-years/max-academic-year');
    return response.data;
  },

  /**
   * Fetch all Erciyes courses for a specific academic year
   * GET /api/erciyes/courses/{academicYear}
   */
  async getCoursesByAcademicYear(academicYear: string): Promise<ErciyesCourseResponseDto[]> {
    const response = await apiClient.get<ErciyesCourseResponseDto[]>(
      `/api/erciyes/courses/${encodeURIComponent(academicYear.trim())}`
    );
    return response.data;
  },

  /**
   * Get available Erciyes courses filtered by transferType and optional academicYear / isGraduated / isAssociated
   * GET /api/erciyes/courses
   */
  async getErciyesCourses(params: GetErciyesCoursesParams): Promise<ErciyesCourseResponseDto[]> {
    const queryParams: Record<string, string | boolean> = {
      transferType: params.transferType,
    };
    if (params.academicYear) {
      queryParams.academicYear = params.academicYear.trim();
    }
    if (typeof params.isGraduated === 'boolean') {
      queryParams.isGraduated = params.isGraduated;
    }
    if (typeof params.isAssociated === 'boolean') {
      queryParams.isAssociated = params.isAssociated;
    }
    const response = await apiClient.get<ErciyesCourseResponseDto[]>('/api/erciyes/courses', {
      params: queryParams,
    });
    return response.data;
  },

  /**
   * Pre-validate complete student application before final submission
   * POST /api/applications/validations
   */
  async validateApplication(
    dto: ApplicationRequestDto,
    transcriptFile: File,
    courseFiles: Record<string, File>,
    combinedCourseFile?: File | null
  ): Promise<ValidateResponseDto> {
    const formData = new FormData();

    const jsonBlob = new Blob([JSON.stringify(dto)], { type: 'application/json' });
    formData.append('applicationRequestDto', jsonBlob);
    formData.append('transcriptFile', transcriptFile);
    if (combinedCourseFile) {
      formData.append('combinedCourseFile', combinedCourseFile);
    }

    for (const [courseCode, file] of Object.entries(courseFiles)) {
      if (file) {
        formData.append(courseCode, file);
      }
    }

    const response = await apiClient.post<ValidateResponseDto>(
      '/api/applications/validations?courseFiles=',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * Submit complete student application with transcript and course syllabus PDFs
   * POST /api/applications/submissions
   */
  async submitApplication(
    dto: ApplicationRequestDto,
    transcriptFile: File,
    courseFiles: Record<string, File>,
    combinedCourseFile?: File | null
  ): Promise<ApplicationUserResponseDto> {
    const formData = new FormData();

    const jsonBlob = new Blob([JSON.stringify(dto)], { type: 'application/json' });
    formData.append('applicationRequestDto', jsonBlob);
    formData.append('transcriptFile', transcriptFile);
    if (combinedCourseFile) {
      formData.append('combinedCourseFile', combinedCourseFile);
    }

    for (const [courseCode, file] of Object.entries(courseFiles)) {
      if (file) {
        formData.append(courseCode, file);
      }
    }

    const response = await apiClient.post<ApplicationUserResponseDto>(
      '/api/applications/submissions?courseFiles=',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * List all applications with optional status filter
   * GET /api/applications
   */
  async getApplications(status?: ApplicationStatus): Promise<SimpleApplicationResponseDto[]> {
    const params: Record<string, string> = {};
    if (status) {
      params.applicationStatus = status;
    }
    const response = await apiClient.get<SimpleApplicationResponseDto[]>('/api/applications', {
      params,
    });
    return response.data;
  },

  /**
   * Get application details by tracking code
   * GET /api/applications/{trackingCode}
   */
  async getApplication(trackingCode: string): Promise<ApplicationResponseDto> {
    const response = await apiClient.get<ApplicationResponseDto>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}`
    );
    return response.data;
  },

  /**
   * Manage / update overall application status (PENDING <-> CONCLUDED)
   * PATCH /api/applications/{trackingCode}/status?applicationStatus=...
   */
  async updateApplicationStatus(
    trackingCode: string,
    applicationStatus: ApplicationStatus
  ): Promise<ApplicationResponseDto> {
    const response = await apiClient.patch<ApplicationResponseDto>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/status`,
      null,
      {
        params: { applicationStatus },
      }
    );
    return response.data;
  },

  /**
   * Change application curriculum academic year
   * PUT /api/applications/{trackingCode}/academic-year?academicYear=...
   */
  async updateAcademicYear(
    trackingCode: string,
    academicYear: string
  ): Promise<ApplicationResponseDto> {
    const response = await apiClient.put<ApplicationResponseDto>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/academic-year`,
      null,
      {
        params: { academicYear: academicYear.trim() },
      }
    );
    return response.data;
  },

  /**
   * Update target Erciyes course code for a selected course
   * PATCH /api/applications/{trackingCode}/courses/{courseId}/target-course-code?newTargetCourseCode=...
   */
  async updateCourseTargetCode(
    trackingCode: string,
    courseId: number,
    newTargetCourseCode: string
  ): Promise<TargetCourseUpdateResponseDto> {
    const response = await apiClient.patch<TargetCourseUpdateResponseDto>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/courses/${courseId}/target-course-code`,
      null,
      {
        params: { newTargetCourseCode },
      }
    );
    return response.data;
  },

  /**
   * Update exemption decision status for a selected course
   * PATCH /api/applications/{trackingCode}/courses/{courseId}/exemption-status?exemptionStatus=...
   */
  async updateCourseExemptionStatus(
    trackingCode: string,
    courseId: number,
    exemptionStatus: ExemptionStatus
  ): Promise<ExemptionStatus> {
    const response = await apiClient.patch<ExemptionStatus>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/courses/${courseId}/exemption-status`,
      null,
      {
        params: { exemptionStatus },
      }
    );
    return response.data;
  },

  /**
   * Delete a selected course from an application
   * DELETE /api/applications/{trackingCode}/courses/{courseId}
   */
  async deleteCourse(trackingCode: string, courseId: number): Promise<void> {
    await apiClient.delete(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/courses/${courseId}`
    );
  },

  /**
   * Add a new course to an existing application with syllabus PDF
   * POST /api/applications/{trackingCode}/courses
   */
  async addCourse(
    trackingCode: string,
    courseDto: SelectedCourseRequestDto,
    multipartFile: File
  ): Promise<SelectedCourseResponse> {
    const formData = new FormData();
    const jsonBlob = new Blob([JSON.stringify(courseDto)], { type: 'application/json' });
    formData.append('selectedCourseRequestDto', jsonBlob);
    formData.append('multipartFile', multipartFile);

    const response = await apiClient.post<SelectedCourseResponse>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/courses`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * Get previously generated LLM exemption reports for a specific course
   * GET /api/exemptions/exemption
   */
  async getExemptionReports(
    trackingCode: string,
    courseId: number
  ): Promise<ExemptionResponseDto[]> {
    const response = await apiClient.get<ExemptionResponseDto[]>(
      '/api/exemptions/exemption',
      {
        params: {
          trackingCode: trackingCode.trim(),
          courseId,
        },
      }
    );
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Run LLM-based exemption evaluation / re-evaluation (calls exemptCourse on backend)
   * POST /api/exemptions/exemption
   */
  async runExemptionEvaluation(
    trackingCode: string,
    courseId: number
  ): Promise<ExemptionResponseDto[]> {
    const response = await apiClient.post<ExemptionResponseDto[] | ExemptionResponseDto>(
      '/api/exemptions/exemption',
      null,
      {
        params: {
          trackingCode: trackingCode.trim(),
          courseId,
        },
      }
    );
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data ? [response.data] : [];
  },

  /**
   * Get existing exemption reports, or run evaluation if none exist yet
   */
  async evaluateExemption(
    trackingCode: string,
    courseId: number,
    forceReevaluate = false
  ): Promise<ExemptionResponseDto[]> {
    if (!forceReevaluate) {
      try {
        const existing = await this.getExemptionReports(trackingCode, courseId);
        if (existing && existing.length > 0) {
          return existing;
        }
      } catch (err) {
        console.warn('Could not fetch existing reports, falling back to evaluation', err);
      }
    }
    return this.runExemptionEvaluation(trackingCode, courseId);
  },

  /**
   * Fetch the protected transcript PDF as a Blob using Bearer authentication
   * GET /api/applications/{trackingcode}/pdfs/transcripts
   */
  async fetchTranscriptPdf(trackingCode: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/pdfs/transcripts`,
      {
        responseType: 'blob',
        headers: {
          Accept: 'application/pdf',
        },
      }
    );
    return response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: 'application/pdf' });
  },

  /**
   * Fetch a protected course syllabus PDF as a Blob using Bearer authentication
   * GET /api/applications/{trackingcode}/pdfs/course-contents/{courseId}
   */
  async fetchCourseContentPdf(trackingCode: string, courseId: number | string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/api/applications/${encodeURIComponent(trackingCode.trim())}/pdfs/course-contents/${encodeURIComponent(courseId)}`,
      {
        responseType: 'blob',
        headers: {
          Accept: 'application/pdf',
        },
      }
    );
    return response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: 'application/pdf' });
  },

  /**
   * Upload transcript PDF and extract student info + courses using AI
   * POST /api/ai/transcript
   */
  async parseTranscript(file: File): Promise<TranscriptDto> {
    const formData = new FormData();
    formData.append('transcript', file);

    const response = await apiClient.post<TranscriptDto>('/api/ai/transcript', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * AI Course Content Analysis
   * POST /api/ai/coursecontent
   */
  async analyzeCourseContent(file: File): Promise<CourseContentDto> {
    const formData = new FormData();
    formData.append('courseContent', file);
    const response = await apiClient.post<CourseContentDto>('/api/ai/coursecontent', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Raw PDF text extraction
   * POST /api/pdfs/extract-text
   */
  async extractPdfText(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<string>('/api/pdfs/extract-text', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Seed Erciyes courses from web
   * POST /api/courses/web/seed
   */
  async seedCoursesFromWeb(academicYear: string): Promise<unknown> {
    const response = await apiClient.post('/api/courses/web/seed', academicYear, {
      headers: { 'Content-Type': 'text/plain' },
    });
    return response.data;
  },

  /**
   * Seed Erciyes courses from PDF
   * POST /api/courses/pdf/seed
   */
  async seedCoursesFromPdf(file: File): Promise<unknown> {
    const formData = new FormData();
    formData.append('multipartFile', file);
    const response = await apiClient.post('/api/courses/pdf/seed', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Truncate vector store table
   * DELETE /api/vector-store/truncate
   */
  async truncateVectorStore(): Promise<void> {
    await apiClient.delete('/api/vector-store/truncate');
  },
};
