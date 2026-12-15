import { SITE } from "../lib/ranks.js";

export async function GET() {
  return Response.redirect(`${SITE}/store`, 302);
}
