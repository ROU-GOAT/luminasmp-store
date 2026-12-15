import { createHmac } from "node:crypto";

export const COOKIE = "lp_session";

export function clientIp(request) {
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim();
}

export async function panel(action, extra, request, timeout = 9000) {
  const target = process.env.LUMINA_WEBHOOK_URL;
  const secret = process.env.LUMINA_WEBHOOK_SECRET;
  if (!target || !secret) return { ok: false, error: "closed" };
  const url = new URL(target);
  url.pathname = "/lumina/panel";
  url.search = "";
  const body = JSON.stringify({
    ...extra,
    action,
    ip: clientIp(request),
    agent: (request.headers.get("user-agent") || "").slice(0, 120),
    timestamp: Math.floor(Date.now() / 1000)
  });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina-Signature": signature }, body, signal: AbortSignal.timeout(timeout) });
    if (!res.ok && res.status !== 200) return { ok: false, error: res.status === 404 ? "closed" : "offline" };
    return await res.json();
  } catch {
    return { ok: false, error: "offline" };
  }
}

export function token(request) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return decodeURIComponent(v.join("="));
  }
  return "";
}

export function guard(request) {
  if (request.method !== "POST") return false;
  if (request.headers.get("x-lumina") !== "1") return false;
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function reply(data, status = 200, cookie = null) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (cookie !== null) headers["Set-Cookie"] = cookie;
  return new Response(JSON.stringify(data), { status, headers });
}

export function setCookie(value, maxAge) {
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export async function body(request, max = 8192) {
  const text = await request.text();
  if (text.length > max) return null;
  try {
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export const str = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
export const int = v => Number.isInteger(v) ? v : (typeof v === "string" && /^\d{1,9}$/.test(v) ? Number(v) : 0);
