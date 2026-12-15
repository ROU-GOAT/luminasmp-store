import { panel, guard, reply, body, str, int, token, clearCookie } from "../lib/panel.js";

const ACTIONS = new Set(["me", "logout-all", "sessions", "online", "player", "punishments", "reports", "report", "alerts", "chat", "staffchat", "staffchat-send", "audit", "run"]);

export async function POST(request) {
  if (!guard(request)) return reply({ ok: false, error: "forbidden" }, 403);
  const session = token(request);
  if (!session) return reply({ ok: false, error: "auth" });
  const data = await body(request);
  if (!data || !ACTIONS.has(data.action)) return reply({ ok: false, error: "invalid" }, 400);
  const extra = {
    token: session,
    name: str(data.name, 36),
    query: str(data.query, 48),
    filter: str(data.filter, 12),
    op: str(data.op, 12),
    message: str(data.message, 256),
    command: str(data.command, 400),
    page: int(data.page) || 1,
    id: int(data.id),
    since: Number.isSafeInteger(data.since) ? data.since : 0
  };
  const r = await panel(data.action, extra, request, data.action === "run" ? 9500 : 7000);
  if (!r.ok && (r.error === "auth" || r.error === "not-staff")) return reply(r, 200, clearCookie);
  if (data.action === "logout-all" && r.ok) return reply(r, 200, clearCookie);
  return reply(r);
}
