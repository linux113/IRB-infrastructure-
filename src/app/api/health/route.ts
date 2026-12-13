import { getDb } from "@/lib/db";
export async function GET() {
  try { getDb().prepare("SELECT 1").get(); return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ status: "error" }, { status: 503 }); }
}
