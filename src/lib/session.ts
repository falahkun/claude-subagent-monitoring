import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import type { User } from "@/lib/db/schema";

export async function getSessionUser(): Promise<User | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;
  return session.user as unknown as User;
}

export function isAdmin(user: Pick<User, "role"> | null | undefined): boolean {
  return user?.role === "admin";
}
