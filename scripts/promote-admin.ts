import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pgClient } from "../src/lib/db";
import { user } from "../src/lib/db/schema";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: pnpm admin:promote <email>");
    process.exit(1);
  }
  const [updated] = await db
    .update(user)
    .set({ role: "admin", updatedAt: new Date() })
    .where(eq(user.email, email))
    .returning({ id: user.id, email: user.email, role: user.role });
  if (!updated) {
    console.error(`No user found with email ${email}`);
    process.exit(1);
  }
  console.log(`Promoted ${updated.email} to ${updated.role}`);
  await pgClient.end();
}

main().catch(async (error) => {
  console.error(error);
  await pgClient.end();
  process.exit(1);
});
