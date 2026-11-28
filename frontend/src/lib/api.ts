const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000/api/v1";

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string | null;
}

export interface ResumeListItem {
  id: string;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  user_id: string;
  created_at: string;
  score?: number | null;
}

export interface ResumeResponse {
  id: string;
  user_id: string;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  raw_text: string;
  word_count?: number | null;
  parsed_data?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  score?: number | null;
  score_breakdown?: Record<string, number> | null;
  matched_skills?: string[] | null;
  suggestions?: string[] | null;
  latest_analysis?: JobMatchResponse | Record<string, unknown> | null;
}

export interface ResumeUploadResponse {
  id: string;
  user_id: string;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  text_extracted: boolean;
  word_count: number;
  score: number;
  score_breakdown?: Record<string, number>;
  matched_skills: string[];
  suggestions: string[];
  message: string;
}

export interface JobMatchRequest {
  resume_id: string;
  job_title: string;
  company?: string | null;
  job_description: string;
}

export interface JobMatchResponse {
  analysis_id: string;
  resume_id: string;
  job_description_id: string;
  job_title: string;
  company?: string | null;
  match_score: number;
  total_job_skills: number;
  total_resume_skills: number;
  matching_skills: string[];
  missing_skills: string[];
  additional_skills: string[];
  recommendations: string[];
  detailed_breakdown?: Record<string, unknown>;
  created_at: string;
}

export interface OptimizedBulletPoint {
  original_bullet: string;
  improved_bullet: string;
  rationale?: string;
}

export interface SkillGuidance {
  skill: string;
  guidance: string;
}

export interface ResumeOptimizationResponse {
  analysis_id: string;
  resume_id: string;
  job_title: string;
  target_company?: string | null;
  match_score: number;
  optimized_summary: string;
  bullet_point_improvements: OptimizedBulletPoint[];
  skills_gap_guidance: SkillGuidance[];
  general_tips: string[];
  source: string;
}

export interface AnalysisHistoryItem {
  id: string;
  resume_id: string;
  job_description_id?: string | null;
  overall_score: number;
  ats_score: number;
  created_at: string;
}

export interface ResumeItem {
  id: string;
  filename: string;
  file_type?: string | null;
  file_size_bytes?: number | null;
  created_at?: string | null;
  score?: number | null;
  score_breakdown?: Record<string, number> | null;
  matched_skills?: string[] | null;
  suggestions?: string[] | null;
  raw_text?: string | null;
  parsed_data?: Record<string, unknown> | null;
  analysis?: JobMatchResponse | null;
  latest_analysis?: JobMatchResponse | Record<string, unknown> | null;
  word_count?: number | null;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem("sra_access_token");
}

export function setStoredToken(token: string): void {
  localStorage.setItem("sra_access_token", token);
}

export function clearStoredToken(): void {
  localStorage.removeItem("sra_access_token");
}

function formatErrorDetail(detail: unknown, fallback: string): string {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (item && typeof item === "object") {
          const loc = Array.isArray((item as { loc?: unknown }).loc)
            ? (item as { loc: unknown[] }).loc
                .filter((part) => part !== "body")
                .join(".")
            : "";
          const msg =
            typeof (item as { msg?: unknown }).msg === "string"
              ? (item as { msg: string }).msg
              : "";
          return loc ? `${loc}: ${msg}` : msg;
        }
        return "";
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }
  return fallback;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = true
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (requiresAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const fallback = `Request failed with status ${response.status}`;
    let detail = fallback;
    try {
      const errorBody = await response.json();
      detail = formatErrorDetail(errorBody?.detail, fallback);
    } catch {
      // Keep fallback status message when response body is not JSON
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthTokenResponse> {
  const data = await apiRequest<AuthTokenResponse>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
    false
  );
  setStoredToken(data.access_token);
  return data;
}

export async function registerUser(payload: {
  email: string;
  password: string;
  full_name?: string;
}): Promise<UserProfile> {
  return apiRequest<UserProfile>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    false
  );
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  return apiRequest<UserProfile>("/auth/me");
}

export async function fetchResumes(): Promise<ResumeItem[]> {
  const list = await apiRequest<ResumeListItem[]>("/resumes/");
  return list.map((item) => ({
    id: item.id,
    filename: item.filename,
    file_type: item.file_type,
    file_size_bytes: item.file_size_bytes,
    created_at: item.created_at,
    score: item.score ?? null,
  }));
}

export async function fetchResumeDetails(resumeId: string): Promise<ResumeResponse> {
  return apiRequest<ResumeResponse>(`/resumes/${resumeId}`);
}

export async function fetchResumeById(resumeId: string): Promise<ResumeResponse> {
  return apiRequest<ResumeResponse>(`/resumes/${resumeId}`);
}

export async function uploadResumeFile(file: File): Promise<ResumeItem> {
  const formData = new FormData();
  formData.append("file", file);
  const data = await apiRequest<ResumeUploadResponse>("/resumes/upload", {
    method: "POST",
    body: formData,
  });
  return {
    id: data.id,
    filename: data.filename,
    file_type: data.file_type,
    file_size_bytes: data.file_size_bytes,
    score: data.score,
    score_breakdown: data.score_breakdown,
    matched_skills: data.matched_skills,
    suggestions: data.suggestions,
    word_count: data.word_count,
  };
}

export async function updateResume(
  resumeId: string,
  payload: { filename?: string; file?: File }
): Promise<ResumeResponse> {
  if (payload.file) {
    const formData = new FormData();
    if (payload.filename?.trim()) {
      formData.append("filename", payload.filename.trim());
    }
    formData.append("file", payload.file);
    return apiRequest<ResumeResponse>(`/resumes/${resumeId}`, {
      method: "PATCH",
      body: formData,
    });
  }

  return apiRequest<ResumeResponse>(`/resumes/${resumeId}`, {
    method: "PATCH",
    body: JSON.stringify({ filename: payload.filename?.trim() }),
  });
}

export async function deleteResume(
  resumeId: string
): Promise<{ message: string; id: string } | void> {
  return apiRequest<{ message: string; id: string } | void>(
    `/resumes/${resumeId}`,
    {
      method: "DELETE",
    }
  );
}

export async function matchJobDescription(
  payload: JobMatchRequest
): Promise<JobMatchResponse> {
  return apiRequest<JobMatchResponse>("/analysis/match", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function analyzeResume(
  resumeId: string,
  jobDescriptionOrRole?: string
): Promise<ResumeItem> {
  let jobTitle = "Software Developer";
  let jobDescription =
    "Looking for a qualified software developer with experience in python, react, javascript, git, database systems, testing, and modern application development.";

  if (jobDescriptionOrRole?.trim()) {
    const raw = jobDescriptionOrRole.trim();
    if (raw.startsWith("Target Role:")) {
      const parts = raw.split("\n");
      const titleLine = parts[0].replace("Target Role:", "").trim();
      if (titleLine) jobTitle = titleLine;
      const descRest = parts.slice(1).join("\n").trim();
      if (descRest.length >= 10) jobDescription = descRest;
    } else if (raw.length >= 10) {
      jobDescription = raw;
    } else if (raw.length >= 2) {
      jobTitle = raw;
    }
  }

  const matchRes = await matchJobDescription({
    resume_id: resumeId,
    job_title: jobTitle,
    job_description: jobDescription,
  });

  return {
    id: resumeId,
    filename: `Resume-${resumeId.slice(0, 8)}`,
    score: Math.round(matchRes.match_score),
    matched_skills: matchRes.matching_skills,
    suggestions: matchRes.recommendations,
    analysis: matchRes,
  };
}

export async function optimizeResume(
  analysisId: string
): Promise<ResumeOptimizationResponse> {
  return apiRequest<ResumeOptimizationResponse>(`/analysis/${analysisId}/optimize`, {
    method: "POST",
  });
}

export async function fetchAnalysisHistory(): Promise<AnalysisHistoryItem[]> {
  return apiRequest<AnalysisHistoryItem[]>("/analysis/history");
}
