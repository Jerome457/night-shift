import { createHash } from "node:crypto";
import { closeSync, existsSync, fstatSync, fsyncSync, lstatSync, mkdtempSync, openSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const reservationName = "discord-delivery-reservation.json";
const receiptName = "discord-delivery-receipt.json";
const maxReportBytes = 1024 * 1024;
const manualCheck = "Discord delivery is unconfirmed. Check the Discord channel before resending manually; a duplicate is possible.";

export function readDiscordReport(dir: string, filename: string): Buffer {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.md$/i.test(filename) || /\s/.test(filename)
      || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])\./i.test(filename)) {
    throw new Error("Use a Markdown filename directly inside the run directory.");
  }
  const path = join(dir, filename);
  try {
    if (realpathSync(join(dir, ".")) !== join(dir, ".")) throw new Error();
    const before = lstatSync(path);
    if (!before.isFile() || before.nlink !== 1 || realpathSync(path) !== path || before.size < 1 || before.size > maxReportBytes) throw new Error();
    const fd = openSync(path, "r");
    try {
      const opened = fstatSync(fd);
      if (opened.dev !== before.dev || opened.ino !== before.ino || opened.size !== before.size || realpathSync(path) !== path) throw new Error();
      const bytes = readFileSync(fd);
      if (bytes.length !== opened.size) throw new Error();
      return bytes;
    } finally { closeSync(fd); }
  } catch {
    throw new Error("Report must be an existing local Markdown file of 1 byte to 1 MiB.");
  }
}

function webhookEndpoint(value: string | undefined): URL {
  if (!value) throw new Error("Set DISCORD_WEBHOOK_URL in the ignored .env or environment.");
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("Invalid DISCORD_WEBHOOK_URL."); }
  if (url.origin !== "https://discord.com" || url.username || url.password || url.hash
      || !/^\/api(?:\/v\d+)?\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname)) {
    throw new Error("DISCORD_WEBHOOK_URL must be an HTTPS discord.com webhook URL.");
  }
  url.search = "?wait=true";
  return url;
}

export class DiscordDeliveryError extends Error {}

function writeExclusive(path: string, value: object): void {
  const fd = openSync(path, "wx", 0o600);
  try {
    writeFileSync(fd, JSON.stringify(value, null, 2) + "\n");
    fsyncSync(fd);
  } finally { closeSync(fd); }
}

export async function deliverDiscordReport(options: {
  dir: string; runId: string; filename: string; summary: string; webhook: string | undefined;
  mode: "automatic" | "manual";
}, transport: typeof fetch): Promise<{ httpStatus: number; messageId: string }> {
  const { dir, runId, filename, summary, webhook, mode } = options;
  const endpoint = webhookEndpoint(webhook);
  const bytes = readDiscordReport(dir, filename);
  const reservation = { runId, filename, mode, sha256: createHash("sha256").update(bytes).digest("hex"), reservedAt: new Date().toISOString() };
  const form = new FormData();
  form.set("payload_json", JSON.stringify({ content: summary, allowed_mentions: { parse: [] }, attachments: [{ id: 0, filename }] }));
  form.set("files[0]", new Blob([Uint8Array.from(bytes)], { type: "text/markdown" }), filename);
  if (mode === "automatic" && existsSync(join(dir, receiptName))) throw new DiscordDeliveryError("Automatic Discord delivery skipped: already confirmed for this run.");
  let attemptDir = dir;
  // Automatic delivery claims the run-level reservation. Explicit sends get independent audit records.
  try {
    if (mode === "manual") attemptDir = mkdtempSync(join(dir, "discord-manual-"));
    writeExclusive(join(attemptDir, reservationName), reservation);
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new DiscordDeliveryError("Automatic Discord delivery skipped: already reserved for this run. Check its receipt or the Discord channel manually.");
    }
    throw new Error("Could not save the Discord delivery reservation; no request was sent.");
  }
  let httpStatus: number | undefined;
  try {
    const response = await transport(endpoint, { method: "POST", body: form, redirect: "error", signal: AbortSignal.timeout(30_000) });
    httpStatus = response.status;
    if (!response.ok) throw new Error();
    const message = await response.json() as { id?: unknown } | null;
    if (typeof message?.id !== "string" || !message.id.length || message.id.length > 20 || /\D/.test(message.id)) throw new Error();
    const confirmed = { httpStatus, messageId: message.id };
    writeExclusive(join(attemptDir, receiptName), { ...reservation, ...confirmed, confirmedAt: new Date().toISOString() });
    return confirmed;
  } catch {
    throw new DiscordDeliveryError(`${manualCheck}${httpStatus === undefined ? "" : ` HTTP status: ${httpStatus}.`}`);
  }
}
