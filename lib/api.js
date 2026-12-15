import { createHmac } from "node:crypto";

export const NAME = /^\.?[A-Za-z0-9_]{2,16}$/;

export async function ask(action, extra = {}) {
  const target = process.env.LUMINA_WEBHOOK_URL;
  const secret = process.env.LUMINA_WEBHOOK_SECRET;
  if (!target || !secret) return { status: 503, data: { ok: false, error: "closed" } };
  const url = new URL(target);
  url.pathname = "/lumina/api";
  const body = JSON.stringify({ action, ...extra, timestamp: Math.floor(Date.now() / 1000) });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina-Signature": signature }, body, signal: AbortSignal.timeout(6000) });
    if (res.status === 404) return { status: 404, data: { ok: false, error: "not_found" } };
    if (!res.ok) return { status: 502, data: { ok: false, error: "offline" } };
    return { status: 200, data: await res.json() };
  } catch {
    return { status: 503, data: { ok: false, error: "offline" } };
  }
}

export function json(result, maxAge) {
  const ok = result.status === 200;
  return new Response(JSON.stringify(result.data), {
    status: result.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": ok ? `public, max-age=${Math.min(maxAge, 15)}, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 4}` : "no-store"
    }
  });
}
