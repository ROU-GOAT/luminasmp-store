import { lookup, CODE } from "../lib/lookup.js";

export async function GET(request) {
  const code = (new URL(request.url).searchParams.get("code") || "").trim();
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (!CODE.test(code)) {
    return new Response(JSON.stringify({ status: "invalid" }), { status: 200, headers });
  }
  const r = await lookup(code);
  return new Response(JSON.stringify(r), { status: 200, headers });
}
