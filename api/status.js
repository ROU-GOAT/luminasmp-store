import { ask, json } from "../lib/api.js";
import { cleanStatus } from "../lib/bots.js";

export async function GET() {
  const r = await ask("status");
  if (r.status !== 200) {
    return new Response(JSON.stringify({ ok: false, online: false }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, s-maxage=15" } });
  }
  cleanStatus(r.data);
  return json(r, 20);
}
