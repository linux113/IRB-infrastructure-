import { z } from "zod";

// Strict schemas: unknown keys are rejected (mass-assignment defence).
const text = (min: number, max: number) => z.string().trim().min(min).max(max).refine((s) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s), "Control characters not allowed");
const oneLine = (min: number, max: number) => text(min, max).refine((s) => !/[\r\n]/.test(s), "Must be a single line");
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(80);
const imagePath = z.enum(["/images/hero-aerial.jpg", "/images/project-hills.jpg", "/images/project-plains.jpg", "/images/project-city.jpg", "/images/hq-building.jpg", "/images/sustainability.jpg", "/images/careers.jpg"]);

export const contactSchema = z.strictObject({
  type: z.enum(["general", "business", "investor", "media", "careers"]),
  name: oneLine(2, 100),
  email: z.string().trim().toLowerCase().max(254).email(),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{6,20}$/, "Invalid phone").optional().or(z.literal("")),
  message: text(10, 3000),
  website: z.string().max(200).optional(), // honeypot: humans leave it empty; handler silently discards filled ones
  startedAt: z.number().int().optional(), // client render time (bot timing heuristic)
});

export const loginSchema = z.strictObject({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(256) });
export const codeSchema = z.strictObject({ code: z.string().regex(/^\d{6}$/) });
// Login second factor: 6-digit TOTP or a single-use recovery code (xxxxx-xxxxx)
export const mfaLoginSchema = z.strictObject({ code: z.string().trim().regex(/^(\d{6}|[a-hj-km-np-z2-9]{5}-[a-hj-km-np-z2-9]{5})$/i) });
export const recoverySchema = z.strictObject({ password: z.string().min(1).max(256) });
export const changePasswordSchema = z.strictObject({ current: z.string().min(1).max(256), next: z.string().min(12).max(128) });

export const newsCreate = z.strictObject({
  slug, title: oneLine(5, 200), category: z.enum(["News", "Press Release", "Media Coverage", "Award"]),
  summary: text(10, 400), body: text(0, 20000).default(""), image: imagePath.default("/images/project-plains.jpg"),
  published_at: z.number().int().min(0).max(4102444800), published: z.boolean().default(false),
});
export const newsUpdate = newsCreate.partial();

export const projectCreate = z.strictObject({
  slug, name: oneLine(3, 150), state: oneLine(2, 60), mode: z.enum(["BOT", "TOT", "HAM"]),
  status: z.enum(["Operational", "Under Construction", "Upcoming"]), summary: text(10, 400), description: text(0, 8000).default(""),
  length_km: z.number().min(0).max(5000).nullable().optional(),
  lat: z.number().min(6).max(37), lng: z.number().min(68).max(98),
  start_lat: z.number().min(6).max(37).nullable().optional(), start_lng: z.number().min(68).max(98).nullable().optional(),
  end_lat: z.number().min(6).max(37).nullable().optional(), end_lng: z.number().min(68).max(98).nullable().optional(),
  image: imagePath.default("/images/project-hills.jpg"), verified: z.boolean().default(false), published: z.boolean().default(false),
});
export const projectUpdate = projectCreate.partial();

export const docUpdate = z.strictObject({ title: oneLine(3, 200).optional(), period: oneLine(0, 40).optional(), published: z.boolean().optional() });
export const DOC_CATEGORIES = ["Annual Report", "Quarterly Results", "Presentation", "Announcement", "Shareholding Pattern", "Governance", "Sustainability Report"] as const;

export const enquiryUpdate = z.strictObject({ status: z.enum(["new", "in_progress", "resolved", "spam"]) });
export const userCreate = z.strictObject({ email: z.string().trim().toLowerCase().email().max(254), role: z.enum(["admin", "editor"]), password: z.string().min(12).max(128) });
export const userUpdate = z.strictObject({ role: z.enum(["admin", "editor"]).optional(), disabled: z.boolean().optional() });
export const searchSchema = z.string().trim().min(2).max(60);

export const jobCreate = z.strictObject({
  slug, title: oneLine(5, 150), department: oneLine(2, 80), location: oneLine(2, 80),
  employment_type: z.enum(["Full-time", "Contract", "Internship"]), description: text(20, 8000),
  apply_by: z.number().int().min(0).max(4102444800).nullable().optional(), published: z.boolean().default(false),
});
export const jobUpdate = jobCreate.partial();
