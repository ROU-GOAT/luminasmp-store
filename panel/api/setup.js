import { panel, guard, reply, body, str } from "../lib/panel.js";

export async function POST(request) {
  if (!guard(request)) return reply({ ok: false, error: "forbidden" }, 403);
  const data = await body(request);
  if (!data) return reply({ ok: false, error: "invalid" }, 400);
  const token = str(data.token, 64);
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return reply({ ok: false, error: "setup-expired" });
  if (data.check === true) {
    const r = await panel("setup-info", { token }, request);
    return reply(r.ok ? { ok: true, name: r.name, reset: !!r.reset } : { ok: false, error: r.error || "offline" });
  }
  const password = str(data.password, 128);
  const r = await panel("setup", { token, password }, request);
  return reply(r.ok ? { ok: true, name: r.name } : { ok: false, error: r.error || "offline" });
}
