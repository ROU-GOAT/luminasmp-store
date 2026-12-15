import { createHmac } from "node:crypto";
import { CURRENCY } from "../lib/ranks.js";

function findCode(text) {
  const t = (text || "").toUpperCase();
  const tagged = t.match(/LUMINA[\s_:#-]*([A-Z0-9]{6})(?![A-Z0-9])/);
  if (tagged) return tagged[1];
  const loose = t.match(/(?<![A-Z0-9])([A-HJ-NP-Z2-9]{6})(?![A-Z0-9])/);
  return loose ? loose[1] : "";
}

export async function POST(request) {
  const raw = await request.text();
  const sandbox = process.env.PAYPAL_SANDBOX === "1";
  const verifyUrl = sandbox ? "https://ipnpb.sandbox.paypal.com/cgi-bin/webscr" : "https://ipnpb.paypal.com/cgi-bin/webscr";
  const check = await fetch(verifyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "LuminaSMP-IPN" },
    body: "cmd=_notify-validate&" + raw
  });
  if ((await check.text()).trim() !== "VERIFIED") {
    return new Response("invalid", { status: 400 });
  }
  const f = new URLSearchParams(raw);
  const business = (process.env.PAYPAL_BUSINESS || "").toLowerCase();
  const receiver = (f.get("receiver_email") || f.get("business") || "").toLowerCase();
  if (f.get("payment_status") !== "Completed" || !business || receiver !== business) {
    return new Response("ignored", { status: 200 });
  }
  if (f.get("mc_currency") !== CURRENCY || !(Number(f.get("mc_gross")) > 0)) {
    return new Response("ignored", { status: 200 });
  }
  const target = process.env.LUMINA_WEBHOOK_URL;
  const secret = process.env.LUMINA_WEBHOOK_SECRET;
  if (!target || !secret) {
    return new Response("not configured", { status: 500 });
  }
  const code = findCode([f.get("memo"), f.get("custom"), f.get("transaction_subject"), f.get("item_name")].filter(Boolean).join(" "));
  const body = JSON.stringify({ txn: f.get("txn_id"), code, amount: f.get("mc_gross"), timestamp: Math.floor(Date.now() / 1000) });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const res = await fetch(target, { method: "POST", headers: { "Content-Type": "application/json", "X-Lumina-Signature": signature }, body });
    if (res.status === 409) return new Response("flagged", { status: 200 });
    if (!res.ok) return new Response("server rejected", { status: 502 });
  } catch {
    return new Response("server offline", { status: 503 });
  }
  return new Response("ok", { status: 200 });
}
