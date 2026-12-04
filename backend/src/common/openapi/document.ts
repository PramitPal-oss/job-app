import { markDoneSchema, reviewResponseSchema } from "../../modules/cv-review/cv-review.schema";
import { dashboardSchema } from "../../modules/dashboard/dashboard.schema";
import { z } from "zod";
import { healthPaths } from "../../modules/health/health.openapi";
import { cityListSchema } from "../../modules/locations/locations.schema";
import { aiTitleListSchema, marketSkillsSchema, titleListSchema } from "../../modules/suggestions/suggestions.schema";
import { requestOtpSchema, verifyOtpSchema } from "../../modules/auth/auth.schema";
import { jobCountsSchema, jobFacetsSchema, jobListSchema, jobSchema, trackedListSchema } from "../../modules/jobs/jobs.schema";
import { preferencesSchema } from "../../modules/preferences/preferences.schema";
import { profileInputSchema } from "../../modules/profile/profile.schema";
import { errorResponseSchema } from "../errors/error.schema";
import { toSchema } from "./to-schema";

const json = (schema: object) => ({ "application/json": { schema } });
const body = (schema: z.ZodType) => ({ required: true, content: json(toSchema(schema)) });
const ok = (description: string, schema?: object) => ({ description, ...(schema && { content: json(schema) }) });
const fail = (description: string) => ok(description, { $ref: "#/components/schemas/Error" });

const user = toSchema(
  z.object({ user: z.object({ id: z.uuid(), email: z.string(), createdAt: z.string(), profileConfirmed: z.boolean() }) }),
);
const profile = toSchema(
  z.object({
    profile: z.object({
      headline: z.string().nullable(),
      topSkills: z.array(z.string()),
      skills: z.array(z.string()),
      yearsExperience: z.number().nullable(),
      titles: z.array(z.string()),
      workHistory: z.array(z.object({ company: z.string(), title: z.string(), location: z.string().optional(), start: z.string().optional(), end: z.string().optional(), summary: z.string().optional() })),
      education: z.array(z.object({ institution: z.string(), degree: z.string(), location: z.string().optional(), start: z.string().optional(), end: z.string().optional(), grade: z.string().optional() })),
      projects: z.array(z.object({ name: z.string(), technologies: z.string().optional(), description: z.string().optional() })),
      summary: z.string().nullable(),
      source: z.enum(["ai", "manual"]),
      confirmedAt: z.string().nullable(),
      profileVersion: z.number(),
      cvUploadedAt: z.string().nullable(),
    }),
    notice: z.string().optional(),
  }),
);
const preferences = { type: "object", properties: { preferences: toSchema(preferencesSchema), queriesPerRefresh: { type: "integer" } } };

type Operation = {
  tag: string;
  summary: string;
  public?: boolean;
  request?: object;
  parameters?: object[];
  responses: Record<number, object>;
};

function operation({ tag, summary, public: open, request, parameters, responses }: Operation) {
  return {
    tags: [tag],
    summary,
    security: open ? [] : [{ cookieAuth: [] }],
    ...(parameters && { parameters }),
    ...(request && { requestBody: request }),
    responses: {
      ...(!open && { 401: fail("Not signed in") }),
      ...responses,
      429: fail("Rate limited; see error.retryAfter"),
    },
  };
}

const id = [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }];
const query = (name: string, schema: object, description?: string) => ({ name, in: "query", required: false, schema, description });
const string = { type: "string" };

const listParameters = [
  query("search", string, "Matches title, company or description"),
  query("location", string, "Comma-separated"),
  query("workMode", string, "Comma-separated: remote, hybrid, onsite"),
  query("source", string, "Comma-separated platform names"),
  query("postedWithin", { type: "string", enum: ["24h", "3d", "7d", "30d"] }, "Uses firstSeenAt for jobs without a posting date"),
  query("sort", { type: "string", enum: ["best", "newest"], default: "best" }),
  query("cursor", string),
  query("limit", { type: "integer", minimum: 1, maximum: 50, default: 20 }),
];

const cvUpload = {
  required: true,
  content: { "multipart/form-data": { schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary", description: "PDF or DOCX" } } } } },
};

const apiPaths = {
  "/auth/request-otp": {
    post: operation({ tag: "Auth", summary: "Email a 6-digit code", public: true, request: body(requestOtpSchema), responses: { 200: ok("Same response for any email"), 400: fail("Invalid email"), 503: fail("Email could not be sent") } }),
  },
  "/auth/verify-otp": {
    post: operation({ tag: "Auth", summary: "Check the code and sign in (sets cookies)", public: true, request: body(verifyOtpSchema), responses: { 200: ok("Signed in", user), 400: fail("OTP_INVALID or OTP_EXPIRED") } }),
  },
  "/auth/refresh": {
    post: operation({ tag: "Auth", summary: "Rotate the refresh token", public: true, responses: { 204: ok("New cookies set"), 401: fail("Sign in again") } }),
  },
  "/auth/logout": { post: operation({ tag: "Auth", summary: "Revoke this session", public: true, responses: { 204: ok("Signed out") } }) },
  "/me": { get: operation({ tag: "Users", summary: "Current user", responses: { 200: ok("User", user) } }) },
  "/profile/cv": {
    post: operation({ tag: "Profile", summary: "Upload a CV and get a draft profile. Remove identifying details first: free-tier AI may train on the text.", request: cvUpload, responses: { 201: ok("Draft profile", profile), 413: fail("Too large"), 415: fail("Not a PDF or DOCX"), 422: fail("CV_UNREADABLE"), 503: fail("AI_UNAVAILABLE") } }),
    delete: operation({ tag: "Profile", summary: "Delete the CV record (the file is never stored)", responses: { 200: ok("Profile", profile), 404: fail("No profile") } }),
  },
  "/profile": {
    get: operation({ tag: "Profile", summary: "Get profile", responses: { 200: ok("Profile", profile), 404: fail("No profile") } }),
    put: operation({ tag: "Profile", summary: "Create or edit the profile", request: body(profileInputSchema), responses: { 200: ok("Profile", profile), 400: fail("Invalid input") } }),
    delete: operation({ tag: "Profile", summary: "Delete all extracted data", responses: { 204: ok("Deleted") } }),
  },
  "/profile/summary/ai": { post: operation({ tag: "Profile", summary: "AI summary options from your saved profile (one AI request; nothing is saved)", responses: { 200: ok("Up to 3 options", { type: "object", properties: { options: { type: "array", items: { type: "string" } } } }), 404: fail("No profile"), 503: fail("AI_UNAVAILABLE") } }) },
  "/profile/confirm": { post: operation({ tag: "Profile", summary: "Confirm the profile so matching can start", responses: { 200: ok("Profile", profile), 404: fail("No profile") } }) },
  "/locations/cities": { get: operation({ tag: "Locations", summary: "Search Indian cities (data: GeoNames, CC BY 4.0)", parameters: [query("q", string, "Start of a city name; empty returns the largest")], responses: { 200: ok("Up to 20 cities", toSchema(cityListSchema)), 400: fail("Invalid query") } }) },
  "/ai/limits": { get: operation({ tag: "AI", summary: "How many AI uses are left today, and when they reset", responses: { 200: ok("Allowance", { type: "object", properties: { resetsIn: { type: "integer" }, appLimitReached: { type: "boolean" }, features: { type: "object" } } }) } }) },
  "/suggestions/titles": { get: operation({ tag: "Suggestions", summary: "Job title suggestions with how often each appears in your jobs", parameters: [query("q", string)], responses: { 200: ok("Up to 8 titles", toSchema(titleListSchema)), 400: fail("Invalid query") } }) },
  "/suggestions/titles/ai": { post: operation({ tag: "Suggestions", summary: "AI title ideas from your profile (one AI request per profile change)", responses: { 200: ok("Titles", toSchema(aiTitleListSchema)), 404: fail("No profile"), 503: fail("AI_UNAVAILABLE") } }) },
  "/suggestions/skills": { get: operation({ tag: "Suggestions", summary: "Skills your AI-scored jobs ask for that you don't list (no AI request)", responses: { 200: ok("Skills", toSchema(marketSkillsSchema)) } }) },
  "/preferences": {
    get: operation({ tag: "Preferences", summary: "Get preferences", responses: { 200: ok("Preferences", preferences) } }),
    put: operation({ tag: "Preferences", summary: "Replace preferences", request: body(preferencesSchema), responses: { 200: ok("Preferences", preferences), 400: fail("Invalid input") } }),
  },
  "/cv-review": {
    get: operation({ tag: "CV review", summary: "The saved review, or null", responses: { 200: ok("Review", toSchema(reviewResponseSchema)) } }),
    post: operation({ tag: "CV review", summary: "Review a CV (one AI request). The file is not stored. Free-tier AI may train on the text.", request: { required: true, content: { "multipart/form-data": { schema: { type: "object", required: ["file", "consent"], properties: { file: { type: "string", format: "binary", description: "PDF or DOCX" }, consent: { type: "string", enum: ["true"] } } } } } }, responses: { 201: ok("Review (basic checks only if AI is down)", toSchema(reviewResponseSchema)), 400: fail("Consent or file missing"), 413: fail("Too large"), 415: fail("Not a PDF or DOCX"), 422: fail("CV_UNREADABLE"), 503: fail("AI_UNAVAILABLE and your full review was kept") } }),
    delete: operation({ tag: "CV review", summary: "Delete the saved review", responses: { 204: ok("Deleted") } }),
  },
  "/cv-review/items/{id}": { put: operation({ tag: "CV review", summary: "Mark a suggestion done or not", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], request: body(markDoneSchema), responses: { 204: ok("Saved"), 404: fail("Not found") } }) },
  "/dashboard": { get: operation({ tag: "Dashboard", summary: "Search progress and what to do next, counted from saved data", responses: { 200: ok("Dashboard", toSchema(dashboardSchema)), 409: fail("PROFILE_NOT_CONFIRMED") } }) },
  "/jobs": { get: operation({ tag: "Jobs", summary: "Matched jobs", parameters: listParameters, responses: { 200: ok("Page of jobs", toSchema(jobListSchema)), 400: fail("Invalid query"), 409: fail("PROFILE_NOT_CONFIRMED") } }) },
  "/jobs/counts": { get: operation({ tag: "Jobs", summary: "Counts for the navigation", responses: { 200: ok("Counts", toSchema(jobCountsSchema)) } }) },
  "/jobs/facets": { get: operation({ tag: "Jobs", summary: "Filter options with counts", parameters: listParameters.slice(0, 5), responses: { 200: ok("Options", toSchema(jobFacetsSchema)), 409: fail("PROFILE_NOT_CONFIRMED") } }) },
  "/jobs/refresh": { post: operation({ tag: "Jobs", summary: "Queue a new search", responses: { 202: ok("Queued"), 409: fail("PROFILE_NOT_CONFIRMED") } }) },
  "/jobs/applied": { get: operation({ tag: "Tracking", summary: "Applied jobs", responses: { 200: ok("Jobs", toSchema(trackedListSchema)) } }) },
  "/jobs/dismissed": { get: operation({ tag: "Tracking", summary: "Dismissed jobs", responses: { 200: ok("Jobs", toSchema(trackedListSchema)) } }) },
  "/jobs/{id}": { get: operation({ tag: "Jobs", summary: "One job", parameters: id, responses: { 200: ok("Job", { type: "object", properties: { job: toSchema(jobSchema) } }), 404: fail("Not found") } }) },
  "/jobs/{id}/applied": { post: operation({ tag: "Tracking", summary: "Mark as applied", parameters: id, responses: { 204: ok("Saved"), 404: fail("Not found") } }) },
  "/jobs/{id}/dismissed": { post: operation({ tag: "Tracking", summary: "Dismiss", parameters: id, responses: { 204: ok("Saved"), 404: fail("Not found") } }) },
  "/jobs/{id}/status": { delete: operation({ tag: "Tracking", summary: "Undo applied or dismissed", parameters: id, responses: { 204: ok("Cleared") } }) },
};

/** A test checks that every route in the app appears here. */
export function buildOpenApiDocument() {
  return {
    openapi: "3.1.0",
    info: {
      title: "Job Tracker API",
      version: "1.0.0",
      description:
        "Errors are `{ error: { code, message } }`. Sign in with request-otp then verify-otp; the browser keeps the cookies. " +
        "State-changing requests need the header `X-CSRF-Protection: 1` (added automatically on this page).",
    },
    servers: [{ url: "/api/v1" }],
    paths: { ...healthPaths, ...apiPaths },
    components: {
      securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "jt_access" } },
      schemas: { Error: toSchema(errorResponseSchema) },
    },
  };
}
