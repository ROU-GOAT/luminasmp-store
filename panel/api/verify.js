import { panel, guard, reply, body, str, setCookie } from "../lib/panel.js";

export async function POST(request) {
  if (!guard(request)) return reply({ ok: false, error: "forbidden" }, 403);
  const data = await body(request);
  if (!data) return reply({ ok: false, error: "invalid" }, 400);
  const challenge = str(data.challenge, 64);
  const code = str(data.code, 6);
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(challenge) || !/^\d{6}$/.test(code)) return reply({ ok: false, error: "code-wrong" });
  const r = await panel("verify", { challenge, code }, request);
  if (!r.ok || !r.token) return reply({ ok: false, error: r.error || "offline" });
  const maxAge = Math.max(60, Math.floor((r.expires - Date.now()) / 1000));
  return reply({ ok: true }, 200, setCookie(r.token, maxAge));
}
