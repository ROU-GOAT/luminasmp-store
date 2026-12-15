import { ask, json, NAME } from "../lib/api.js";
import { isBot } from "../lib/bots.js";

export async function GET(request) {
  const name = (new URL(request.url).searchParams.get("name") || "").trim();
  if (!NAME.test(name) || isBot(name)) return json({ status: 404, data: { ok: false, error: "not_found" } }, 0);
  const r = await ask("player", { name });
  if (r.status === 200 && isBot(r.data && r.data.name, r.data && r.data.uuid)) return json({ status: 404, data: { ok: false, error: "not_found" } }, 0);
  return json(r, 60);
}
