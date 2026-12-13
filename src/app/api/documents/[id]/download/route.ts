import { documentResponse } from "@/lib/file-response";
import { fail, limited, parseId, safe } from "@/lib/http";

export const GET = safe("documents.download", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const rl = limited(req, "download", 60, 60_000); if (rl) return rl;
  const id = parseId((await ctx.params).id);
  if (!id) return fail(404, "Not found");
  return documentResponse(id, true); // published documents only
});
