import crypto from "node:crypto";
import "server-only";

const API_KEY_PREFIX = "as_live";

function encryptionKey(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("BETTER_AUTH_SECRET must be set (min 16 chars)");
  }
  return crypto.scryptSync(secret, "agent-station:api-key:v1", 32);
}

export type GeneratedApiKey = {
  key: string;
  hash: string;
  encrypted: string;
  preview: string;
};

export function generateApiKey(projectId: string): GeneratedApiKey {
  const projectTag = projectId.replace(/-/g, "").slice(0, 8);
  const raw = crypto.randomBytes(32).toString("base64url");
  const key = `${API_KEY_PREFIX}_${projectTag}_${raw}`;
  return {
    key,
    hash: hashApiKey(key),
    encrypted: encryptSecret(key),
    preview: key.slice(-4),
  };
}

export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key, "utf8").digest("hex");
}

export function verifyApiKey(key: string, expectedHash: string): boolean {
  if (!key || !expectedHash) return false;
  const actual = Buffer.from(hashApiKey(key), "utf8");
  const expected = Buffer.from(expectedHash, "utf8");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64url");
}

export function decryptSecret(payload: string): string {
  const buffer = Buffer.from(payload, "base64url");
  if (buffer.length < 29) throw new Error("Invalid encrypted secret");
  const iv = buffer.subarray(0, 12);
  const tag = buffer.subarray(12, 28);
  const ciphertext = buffer.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}

export function redactKey(key: string): string {
  if (key.length <= 10) return "***";
  return `${key.slice(0, 12)}…${key.slice(-4)}`;
}
