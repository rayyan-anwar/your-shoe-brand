import { api, authed, HttpError } from "@/lib/http";
export const GET = authed(true, {}, async (c) => ({ user: c.user }));
