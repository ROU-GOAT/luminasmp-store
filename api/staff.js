import { ask, json } from "../lib/api.js";

export async function GET() {
  return json(await ask("staff"), 60);
}
