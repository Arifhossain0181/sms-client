import api from "@/lib/axios";

export type RagDocumentType = "student" | "teacher" | "all";

export interface IRagQueryPayload {
  query: string;
  limit?: number;
  type?: RagDocumentType;
  asJson?: boolean;
}

export interface IRagSource {
  id: string;
  sourceType: "Student Data" | "Teacher Data";
  sourceId: string;
  sourceLevel: string;
  content: string;
  metadata: unknown;
  similarity: number;
}

export interface IRagQueryResult {
  answer: string | { answer: string };
  sources: IRagSource[];
}

interface IRagQueryApiResponse {
  message: string;
  data: IRagQueryResult;
}

export interface IRagStats {
  totalActiveDocuments: number;
  totalStudents: number;
  totalTeachers: number;
}

interface IRagStatsApiResponse {
  success: boolean;
  message: string;
  data: IRagStats;
}

export interface IRagIngestResult {
  success: boolean;
  studentsIndexed: number;
  teachersIndexed: number;
  message: string;
}

interface IRagIngestApiResponse {
  data: IRagIngestResult;
}

export interface IRagRequestOptions {
  baseURL?: string;
  headers?: Record<string, string>;
}

export const queryRagService = async (
  payload: IRagQueryPayload,
  options?: IRagRequestOptions
): Promise<IRagQueryResult> => {
  const response = await api.post<IRagQueryApiResponse>(
    "/rag/query",
    payload,
    options
  );
  return response.data.data;
};

export const getRagStats = async (
  options?: IRagRequestOptions
): Promise<IRagStats> => {
  const response = await api.get<IRagStatsApiResponse>("/rag/stats", options);
  return response.data.data;
};

export const ingestSchoolData = async (
  options?: IRagRequestOptions
): Promise<IRagIngestResult> => {
  const response = await api.post<IRagIngestApiResponse>(
    "/rag/ingest",
    {},
    options
  );
  return response.data.data;
};
