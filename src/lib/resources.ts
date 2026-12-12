import { crud } from "./admin-crud";
import { jobCreate, jobUpdate, newsCreate, newsUpdate, projectCreate, projectUpdate } from "./validation";

export const newsAdmin = crud({
  table: "news", label: "news", order: "published_at DESC", create: newsCreate, update: newsUpdate, adminOnlyFields: ["published"],
  cols: ["slug", "title", "category", "summary", "body", "image", "published_at", "published"],
});
export const projectsAdmin = crud({
  table: "projects", label: "projects", order: "sort ASC, id ASC", create: projectCreate, update: projectUpdate, adminOnlyFields: ["published", "verified"],
  cols: ["slug", "name", "state", "mode", "status", "summary", "description", "length_km", "lat", "lng", "start_lat", "start_lng", "end_lat", "end_lng", "image", "verified", "published"],
});
export const jobsAdmin = crud({
  table: "jobs", label: "jobs", order: "updated_at DESC", create: jobCreate, update: jobUpdate, adminOnlyFields: ["published"],
  cols: ["slug", "title", "department", "location", "employment_type", "description", "apply_by", "published"],
});
