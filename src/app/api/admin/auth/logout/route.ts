import { COOKIE_NAME, clearCookie, destroySessionByToken, getSession, readCookie } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { checkOrigin, fail, json, safe } from "@/lib/http";
import { safeEqual } from "@/lib/crypto";

export const POST = safe("admin.logout", async (req: Request) => {
  if (!checkOrigin(req)) return fail(403, "Forbidden");
  const ctx = getSession(req);
  const token = readCookie(req, COOKIE_NAME());
  if (ctx && token && safeEqual(req.headers.get("x-csrf-token") || "", ctx.csrf)) {
    destroySessionByToken(token);
    audit(req, ctx.user, "auth.logout");
  }
  return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
});
