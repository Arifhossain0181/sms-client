import { headers } from "next/headers";

/**
 * Resolves the backend API base URL for Next.js Server Actions,
 * preferring the local backend when accessed from localhost.
 */
export const resolveServerApiBaseUrl = async (): Promise<string> => {
  if (process.env.RAG_API_URL) {
    return process.env.RAG_API_URL;
  }

  try {
    const headerStore = await headers();
    const host =
      headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "";
    const hostname = host.split(":")[0]?.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:5000/api/v1";
    }
  } catch {
    // Fallback to configured URL if request headers are unavailable
  }

  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
};

