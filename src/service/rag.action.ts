"use server";

import axios from "axios";
import {
  queryRagService,
  type IRagSource,
  type RagDocumentType,
} from "./rag.service";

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

const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }

  return error instanceof Error ? error.message : "Failed to query school data.";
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
    const result = await queryRagService({
      query: normalizedQuery,
      limit: 5,
      ...(type ? { type } : {}),
    });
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

export const getuserRoleAction = async () =>{
    try{
        
    }
    catch(error){
        return {
            success: false,
            error: getErrorMessage(error),
            data: null,
            sources: [],
        };
    }
}