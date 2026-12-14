import crypto from "node:crypto";

type RealtimeTokenPayload = {
  projectId: string;
  userId: string;
  role: string;
  expiresAt: number;
};

const TOKEN_TTL_MS = 1000 * 60 * 60 * 6;

function secret(): string {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) throw new Error("BETTER_AUTH_SECRET is not configured");
  return value;
}

function sign(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", secret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createRealtimeToken(input: {
  projectId: string;
  userId: string;
  role: string;
}): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload: RealtimeTokenPayload = { ...input, expiresAt };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return { token: `${encoded}.${sign(encoded)}`, expiresAt };
}

export function verifyRealtimeToken(token: string): RealtimeTokenPayload | null {
  if (!token || token.length > 2048) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  const expected = sign(encoded);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as RealtimeTokenPayload;
    if (
      typeof payload.projectId !== "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.expiresAt !== "number"
    ) {
      return null;
    }
    if (payload.expiresAt < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
