import { getSession } from "@/lib/auth";
import { fail, json, safe } from "@/lib/http";

export const GET = safe("admin.me", async (req: Request) => {
  const ctx = getSession(req);
  if (!ctx) return fail(401, "Authentication required");
  return json({ stage: ctx.stage, csrf: ctx.csrf, user: { email: ctx.user.email, role: ctx.user.role } });
});
