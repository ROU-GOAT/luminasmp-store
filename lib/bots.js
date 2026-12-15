import { createHash } from "node:crypto";

const EXTRA = new Set((process.env.LUMINA_HIDDEN_PLAYERS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean));
const PATTERN = /^_{2,}[A-Za-z0-9]?_{2,}$/;

export function botUuid(name) {
  const b = createHash("md5").update("ProjectNullBot:" + name.toLowerCase(), "utf8").digest();
  b[6] = (b[6] & 0x0f) | 0x30;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function isBot(name, uuid) {
  if (typeof name !== "string") return false;
  const n = name.replace(/^\./, "");
  if (EXTRA.has(n.toLowerCase()) || PATTERN.test(n)) return true;
  return typeof uuid === "string" && uuid.toLowerCase() === botUuid(n);
}

export function cleanBoards(data) {
  if (!data || typeof data !== "object") return data;
  for (const key of ["playtime", "kills", "kd", "mobkills"]) {
    if (Array.isArray(data[key])) data[key] = data[key].filter(r => !isBot(r && r.name, r && r.uuid));
  }
  return data;
}

export function cleanStatus(data) {
  if (!data || !Array.isArray(data.players)) return data;
  const before = data.players.length;
  data.players = data.players.filter(n => !isBot(typeof n === "string" ? n : n && n.name, n && n.uuid));
  if (typeof data.online === "number") data.online = Math.max(0, data.online - (before - data.players.length));
  return data;
}
