"use server";

import axios from "axios";
import api from "@/lib/axios";
import { resolveServerApiBaseUrl } from "@/lib/server-api-url";
import type { Role } from "@/tyPes/auth.tyPes";

export type DemoLoginRole = "SUPER_ADMIN" | "SCHOOL_ADMIN";

export interface AuthenticatedSessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

type DemoLoginActionResult =
  | {
      success: true;
      error: null;
      data: {
        accessToken: string;
        refreshToken: string;
        user: AuthenticatedSessionUser;
      };
    }
  | {
      success: false;
      error: string;
      data: null;
    };

const DEMO_CREDENTIAL_CONFIG: Record<
  DemoLoginRole,
  {
    label: string;
    emailEnv: string;
    passwordEnv: string;
    defaultEmail: string;
  }
> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    emailEnv: "DEMO_SUPER_ADMIN_EMAIL",
    passwordEnv: "DEMO_SUPER_ADMIN_PASSWORD",
    defaultEmail: "superadmin@gmail.com",
  },
  SCHOOL_ADMIN: {
    label: "School Admin",
    emailEnv: "DEMO_SCHOOL_ADMIN_EMAIL",
    passwordEnv: "DEMO_SCHOOL_ADMIN_PASSWORD",
    defaultEmail: "schooladmin@gmail.com",
  },
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return error instanceof Error && error.message ? error.message : fallback;
};

/**
 * Authenticates a configured Super Admin or School Admin demo account via the
 * standard backend /auth/login endpoint without exposing credentials to the client.
 */
export const demoLoginAction = async (
  role: DemoLoginRole
): Promise<DemoLoginActionResult> => {
  const config = DEMO_CREDENTIAL_CONFIG[role];
  const email = (process.env[config.emailEnv] || config.defaultEmail).trim();
  const password = process.env[config.passwordEnv]?.trim() || "";

  if (!email || !password) {
    return {
      success: false,
      error: `${config.label} demo credentials are not configured. Set ${config.passwordEnv} in sms-client/.env.local.`,
      data: null,
    };
  }

  try {
    const baseURL = await resolveServerApiBaseUrl();
    const response = await api.post<{
      data?: {
        accessToken?: string;
        refreshToken?: string;
        user?: AuthenticatedSessionUser;
      };
    }>("/auth/login", { email, password }, { baseURL });

    const payload = response.data?.data;
    if (
      !payload?.accessToken ||
      !payload?.refreshToken ||
      !payload?.user
    ) {
      return {
        success: false,
        error: "Invalid login response from backend.",
        data: null,
      };
    }

    if (payload.user.role !== role) {
      return {
        success: false,
        error: `Configured demo account does not have the ${role} role.`,
        data: null,
      };
    }

    return {
      success: true,
      error: null,
      data: {
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
        user: payload.user,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error, `${config.label} quick login failed.`),
      data: null,
    };
  }
};

