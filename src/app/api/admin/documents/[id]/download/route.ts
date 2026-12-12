import { guard } from "@/lib/auth";
import { documentResponse } from "@/lib/file-response";
import { fail, parseId, safe } from "@/lib/http";

export const GET = safe("admin.documents.download", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id);
  if (!id) return fail(404, "Not found");
  return documentResponse(id, false);
});
