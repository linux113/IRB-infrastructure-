import { getDb } from "./db";

export interface Project {
  id: number; slug: string; name: string; state: string; mode: "BOT" | "TOT" | "HAM"; status: "Operational" | "Under Construction" | "Upcoming";
  summary: string; description: string; length_km: number | null; lat: number; lng: number;
  start_lat: number | null; start_lng: number | null; end_lat: number | null; end_lng: number | null; image: string; verified: number;
}
export interface NewsItem { id: number; slug: string; title: string; category: string; summary: string; body: string; image: string; published_at: number; is_sample: number }
export interface Doc { id: number; title: string; category: string; period: string; size: number; is_sample: number; created_at: number }
export interface Job { id: number; slug: string; title: string; department: string; location: string; employment_type: string; description: string; apply_by: number | null }

const PCOLS = "id,slug,name,state,mode,status,summary,description,length_km,lat,lng,start_lat,start_lng,end_lat,end_lng,image,verified";
export const listProjects = () => getDb().prepare(`SELECT ${PCOLS} FROM projects WHERE published=1 ORDER BY sort, id`).all() as Project[];
export const getProject = (slug: string) => getDb().prepare(`SELECT ${PCOLS} FROM projects WHERE published=1 AND slug=?`).get(slug) as Project | undefined;
export const listNews = (limit = 50) => getDb().prepare("SELECT id,slug,title,category,summary,body,image,published_at,is_sample FROM news WHERE published=1 ORDER BY published_at DESC LIMIT ?").all(limit) as NewsItem[];
export const getNews = (slug: string) => getDb().prepare("SELECT id,slug,title,category,summary,body,image,published_at,is_sample FROM news WHERE published=1 AND slug=?").get(slug) as NewsItem | undefined;
export const listDocs = () => getDb().prepare("SELECT id,title,category,period,size,is_sample,created_at FROM documents WHERE published=1 ORDER BY created_at DESC, id DESC").all() as Doc[];
export const listJobs = () => getDb().prepare("SELECT id,slug,title,department,location,employment_type,description,apply_by FROM jobs WHERE published=1 AND (apply_by IS NULL OR apply_by > strftime('%s','now')) ORDER BY updated_at DESC").all() as Job[];

export { fmtDate, fmtSize } from "./format";
