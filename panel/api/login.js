import { panel, guard, reply, body, str } from "../lib/panel.js";

export async function POST(request) {
  if (!guard(request)) return reply({ ok: false, error: "forbidden" }, 403);
  const data = await body(request);
  if (!data) return reply({ ok: false, error: "invalid" }, 400);
  const name = str(data.name, 17).trim();
  const password = str(data.password, 128);
  if (!/^\.?[A-Za-z0-9_]{2,16}$/.test(name) || !password) return reply({ ok: false, error: "invalid" });
  const r = await panel("login", { name, password }, request);
  return reply(r.ok ? { ok: true, challenge: r.challenge, name: r.name } : { ok: false, error: r.error || "offline" });
}
