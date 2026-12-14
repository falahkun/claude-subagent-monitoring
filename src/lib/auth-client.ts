"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? undefined,
});

export type ClientUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string;
};

export function useClientUser(): ClientUser | null {
  const { data } = authClient.useSession();
  return (data?.user as ClientUser | undefined) ?? null;
}
