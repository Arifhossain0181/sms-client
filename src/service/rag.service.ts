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

interface IRagStats {
  totalActiveDocuments: number;
  totalStudents: number;
  totalTeachers: number;
}

interface IRagStatsApiResponse {
  success: boolean;
  message: string;
  data: IRagStats;
}

interface IRagIngestApiResponse {
  data: unknown;
}

export const queryRagService = async (
  payload: IRagQueryPayload
): Promise<IRagQueryResult> => {
  const response = await api.post<IRagQueryApiResponse>("/rag/query", payload);
  return response.data.data;
};

export const getRagStats = async (): Promise<IRagStats> => {
  const response = await api.get<IRagStatsApiResponse>("/rag/stats");
  return response.data.data;
};

export const ingestSchoolData = async (): Promise<unknown> => {
  const response = await api.post<IRagIngestApiResponse>("/rag/ingest");
  return response.data.data;
};
