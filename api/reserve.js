import { RANKS, CURRENCY, NAME } from "../lib/ranks.js";
import { lookup, CODE } from "../lib/lookup.js";

export async function GET(request) {
  const url = new URL(request.url);
  const rank = (url.searchParams.get("rank") || "").toLowerCase();
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();
  const creator = (url.searchParams.get("creator") || "").trim().toLowerCase();
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  const reply = (data) => new Response(JSON.stringify(data), { status: 200, headers });
  const email = process.env.PAYPAL_BUSINESS;
  if (!RANKS[rank] || !CODE.test(code) || (creator && !/^[a-z0-9_]{2,16}$/.test(creator))) return reply({ status: "invalid" });
  if (!email) return reply({ status: "closed" });
  const found = await lookup(code, rank, creator);
  if (found.status !== "ok") return reply({ status: found.status });
  if (!NAME.test(found.name)) return reply({ status: "invalid" });
  if (found.paid) return reply({ status: "paid", name: found.name });
  return reply({ status: "ok", name: found.name, rank, display: RANKS[rank].name, amount: RANKS[rank].price, currency: CURRENCY, email, note: `LUMINA-${code}`, creator: creator ? found.creator === true : undefined });
}
