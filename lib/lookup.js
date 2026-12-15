import { createHmac } from "node:crypto";

export const CODE = /^[A-Za-z0-9]{6}$/;

export async function lookup(code, rank = null, creator = "") {
  const target = process.env.LUMINA_WEBHOOK_URL;
  const secret = process.env.LUMINA_WEBHOOK_SECRET;
  if (!target || !secret) return { status: "closed" };
  const url = new URL(target);
  url.pathname = "/lumina/verify";
  const body = JSON.stringify({ code: code.toUpperCase(), rank, reserve: !!rank, creator, timestamp: Math.floor(Date.now() / 1000) });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina-Signature": signature }, body, signal: AbortSignal.timeout(6000) });
    if (res.status === 404) return { status: "invalid" };
    if (!res.ok) return { status: "offline" };
    const data = await res.json();
    return data && data.ok && data.name ? { status: "ok", name: data.name, paid: !!data.paid, rank: data.rank || null, creator: data.creator } : { status: "invalid" };
  } catch {
    return { status: "offline" };
  }
}
