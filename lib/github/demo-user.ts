import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { normalizeRepoSelection } from "./user-repos";

export interface DemoUserConfig {
  email: string;
  repos: string[];
}

/**
 * Optional demo-account gateway fallback configuration:
 *   SHIPFIG_DEMO_USER_EMAIL=demo@example.com
 *   SHIPFIG_DEMO_REPOS=silentworks/shipfig-demo
 *
 * Both variables must be set and valid for the fallback to activate, ensuring
 * a demo account is always strictly pinned to its allowlisted demo repo(s) and
 * can never expose other repositories on the Sprites GitHub gateway.
 */
export function demoUserConfig(env: Record<string, string | undefined> = process.env): DemoUserConfig | null {
  const email = env.SHIPFIG_DEMO_USER_EMAIL?.trim().toLowerCase();
  const rawRepos = env.SHIPFIG_DEMO_REPOS?.trim();
  if (!email || !rawRepos) return null;
  const parts = rawRepos
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const repos = normalizeRepoSelection(parts);
  return { email, repos };
}

export function isDemoEmail(email: string | null | undefined, config: DemoUserConfig | null = demoUserConfig()): boolean {
  if (!config || !email) return false;
  return email.trim().toLowerCase() === config.email;
}

export async function getUserEmailById(userId: string): Promise<string | null> {
  if (!process.env.DATABASE_URL) return null;
  const rows = await db()
    .select({ email: schema.user.email })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);
  return rows[0]?.email ?? null;
}
