import { ask, json } from "../lib/api.js";
import { cleanBoards } from "../lib/bots.js";

export async function GET() {
  const r = await ask("leaderboard");
  if (r.status === 200) cleanBoards(r.data);
  return json(r, 300);
}
