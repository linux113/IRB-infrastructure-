import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ctxId, getDb, login, makeUser, req, reset } from "../helpers";
import { POST as jobsPost } from "@/app/api/admin/jobs/route";
import { PATCH as jobPatch } from "@/app/api/admin/jobs/[id]/route";
import { listJobs } from "@/lib/repo";

type S = { cookie: string; csrf: string };
let admin: S, editor: S;
const as = (s: S, o = {}) => ({ cookie: s.cookie, csrf: s.csrf, ...o });
const job = (over = {}) => ({ slug: "job-" + Math.random().toString(36).slice(2, 8), title: "Site Engineer (test)", department: "Engineering", location: "Pune", employment_type: "Full-time", description: "A test description that is long enough to pass validation.", published: false, ...over });

beforeAll(async () => {
  const a = await makeUser("jobs-admin@example.test", "admin");
  const e = await makeUser("jobs-editor@example.test", "editor");
  admin = await login(a.email, a.secret);
  editor = await login(e.email, e.secret);
});
beforeEach(() => reset());

describe("careers: no fabricated / unauthorised vacancies", () => {
  it("no vacancy is seeded or public by default", () => {
    expect(listJobs()).toHaveLength(0);
  });
  it("anonymous users cannot create a vacancy", async () => {
    expect((await jobsPost(req("/api/admin/jobs", { body: job() }))).status).toBe(401);
  });
  it("editors cannot publish a vacancy; admins can", async () => {
    expect((await jobsPost(req("/api/admin/jobs", as(editor, { body: job({ published: true }) })))).status).toBe(403);
    const d = await jobsPost(req("/api/admin/jobs", as(editor, { body: job() })));
    expect(d.status).toBe(201);
    const id = (await d.json()).id;
    expect(listJobs()).toHaveLength(0); // drafts are never public
    expect((await jobPatch(req(`/api/admin/jobs/${id}`, as(editor, { method: "PATCH", body: { published: true } })), ctxId(id))).status).toBe(403);
    expect((await jobPatch(req(`/api/admin/jobs/${id}`, as(admin, { method: "PATCH", body: { published: true } })), ctxId(id))).status).toBe(200);
    expect(listJobs()).toHaveLength(1);
    getDb().prepare("DELETE FROM jobs").run();
  });
});
