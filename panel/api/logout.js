import { panel, guard, reply, token, clearCookie } from "../lib/panel.js";

export async function POST(request) {
  if (!guard(request)) return reply({ ok: false, error: "forbidden" }, 403);
  const session = token(request);
  if (session) await panel("logout", { token: session }, request);
  return reply({ ok: true }, 200, clearCookie);
}
