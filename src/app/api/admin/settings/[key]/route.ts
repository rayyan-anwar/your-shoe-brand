import { api, authed, HttpError } from "@/lib/http"; import { isSettingKey, readSetting, writeSetting } from "@/lib/services/settings";
const key = (k: string) => { if (!isSettingKey(k)) throw new HttpError(404, "Unknown setting.", "NOT_FOUND"); return k; };
export const GET = authed("admin:settings", {}, async (c) => readSetting(key(c.params.key)));
export const PUT = authed("admin:settings", {}, async (c) => writeSetting(c.user.id, key(c.params.key), await c.json()));
