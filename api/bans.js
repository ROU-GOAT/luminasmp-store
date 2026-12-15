import { ask, json, NAME } from "../lib/api.js";

export async function GET(request) {
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(1000, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const name = (url.searchParams.get("name") || "").trim();
  return json(await ask("bans", { page, name: NAME.test(name) ? name : "" }), 60);
}
