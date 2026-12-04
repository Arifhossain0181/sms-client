"use server";

import axios from "axios";
import { cookies, headers } from "next/headers";
import api from "@/lib/axios";
import type { Role } from "@/tyPes/auth.tyPes";
import {
  getRagStats,
  ingestSchoolData,
  queryRagService,
  type IRagIngestResult,
  type IRagSource,
  type IRagStats,
  type RagDocumentType,
} from "./rag.service";

const ADMIN_INGEST_ROLES = new Set<string>(["SCHOOL_ADMIN", "SUPER_ADMIN", "ADMIN"]);

type QueryRagActionResult =
  | {
      success: true;
      error: null;
      data: string;
      sources: IRagSource[];
    }
  | {
      success: false;
      error: string;
      data: null;
      sources: [];
    };

type UserRoleActionResult =
  | {
      success: true;
      error: null;
      role: Role | null;
      canIngest: boolean;
    }
  | {
      success: false;
      error: string;
      role: null;
      canIngest: false;
    };

type IngestRagActionResult =
  | {
      success: true;
      error: null;
      data: IRagIngestResult;
    }
  | {
      success: false;
      error: string;
      data: null;
    };

type RagStatsActionResult =
  | {
      success: true;
      error: null;
      data: IRagStats;
    }
  | {
      success: false;
      error: string;
      data: null;
    };

const getErrorMessage = (error: unknown, fallback = "Failed to query school data.") => {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }

  return error instanceof Error ? error.message : fallback;
};

const resolveServerApiBaseUrl = async (): Promise<string> => {
  if (process.env.RAG_API_URL) {
    return process.env.RAG_API_URL;
  }

  try {
    const headerStore = await headers();
    const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "";
    const hostname = host.split(":")[0]?.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:5000/api/v1";
    }
  } catch {
    // Fallback to configured URL if request headers are unavailable
  }

  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
};

const fetchAuthenticatedUserRole = async (
  accessToken: string,
  baseURL: string
): Promise<Role | null> => {
  const response = await api.get<{
    data?: { role?: Role; user?: { role?: Role } };
    role?: Role;
  }>("/auth/me", {
    baseURL,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const payload = response.data?.data ?? response.data;
  const role =
    (payload && "user" in payload ? payload.user?.role : undefined) ??
    (payload && "role" in payload ? payload.role : undefined) ??
    null;

  return role;
};

export const queryRagAction = async (
  query: string,
  type?: RagDocumentType
): Promise<QueryRagActionResult> => {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return {
      success: false,
      error: "A non-empty query is required.",
      data: null,
      sources: [],
    };
  }

  try {
    const baseURL = await resolveServerApiBaseUrl();
    const result = await queryRagService(
      {
        query: normalizedQuery,
        limit: 10,
        ...(type ? { type } : {}),
      },
      { baseURL }
    );
    const answer =
      typeof result.answer === "string" ? result.answer : result.answer.answer;

    return {
      success: true,
      error: null,
      data: answer,
      sources: result.sources,
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      data: null,
      sources: [],
    };
  }
};

export const getuserRoleAction = async (): Promise<UserRoleActionResult> => {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    if (!accessToken) {
      return {
        success: true,
        error: null,
        role: null,
        canIngest: false,
      };
    }

    const baseURL = await resolveServerApiBaseUrl();
    const role = await fetchAuthenticatedUserRole(accessToken, baseURL);
    return {
      success: true,
      error: null,
      role,
      canIngest: Boolean(role && ADMIN_INGEST_ROLES.has(role.toUpperCase())),
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Failed to verify user role."),
      role: null,
      canIngest: false,
    };
  }
};

export const ingestSchoolDataAction = async (): Promise<IngestRagActionResult> => {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    if (!accessToken) {
      return {
        success: false,
        error: "Only Admin or Super Admin can ingest school data. Please sign in.",
        data: null,
      };
    }

    const baseURL = await resolveServerApiBaseUrl();
    const role = await fetchAuthenticatedUserRole(accessToken, baseURL);
    if (!role || !ADMIN_INGEST_ROLES.has(role.toUpperCase())) {
      return {
        success: false,
        error: "Forbidden: Only Admin or Super Admin can ingest student and teacher data.",
        data: null,
      };
    }

    const result = await ingestSchoolData({
      baseURL,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      success: true,
      error: null,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Failed to ingest school data."),
      data: null,
    };
  }
};

export const getRagStatsAction = async (): Promise<RagStatsActionResult> => {
  try {
    const baseURL = await resolveServerApiBaseUrl();
    const stats = await getRagStats({ baseURL });
    return {
      success: true,
      error: null,
      data: stats,
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, "Failed to load RAG stats."),
      data: null,
    };
  }
};
