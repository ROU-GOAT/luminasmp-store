const SOURCES = [
  name => `https://minotar.net/skin/${name}`,
  name => `https://mc-heads.net/skin/${name}`
];

export async function GET(request) {
  const name = (new URL(request.url).searchParams.get("name") || "").trim();
  if (!/^[A-Za-z0-9_]{2,16}$/.test(name)) {
    return new Response("Invalid name.", { status: 400 });
  }
  for (const build of SOURCES) {
    try {
      const res = await fetch(build(encodeURIComponent(name)), { signal: AbortSignal.timeout(5000) });
      const type = res.headers.get("content-type") || "";
      if (res.ok && type.startsWith("image/png")) {
        return new Response(await res.arrayBuffer(), {
          headers: {
            "content-type": "image/png",
            "cache-control": "public, max-age=600, s-maxage=3600"
          }
        });
      }
    } catch {}
  }
  return new Response("Skin not found.", { status: 404 });
}
