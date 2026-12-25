/**
 * MyMemory Translation API client with retry, rate-limit handling,
 * placeholder protection, and cancellation support.
 */

import { API_ENDPOINT } from "./config.js";
import {
  sleep,
  protectPlaceholders,
  restorePlaceholders,
  splitLongText
} from "./utils.js";

/**
 * Send a single translation request to MyMemory API.
 */
export async function translateRequest(
  text,
  source,
  target,
  { email = "", signal = null, isCancelled = () => false, retries = 3 } = {}
) {
  if (!text.trim()) return text;

  const sourcePair = source === "auto" ? "autodetect" : source;
  const params = new URLSearchParams({
    q: text,
    langpair: `${sourcePair}|${target}`
  });

  if (email.trim()) {
    params.set("de", email.trim());
  }

  const url = `${API_ENDPOINT}?${params.toString()}`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    if (isCancelled() || (signal && signal.aborted)) {
      throw new Error("Proses dibatalkan.");
    }

    try {
      const response = await fetch(url, signal ? { signal } : undefined);

      if (response.status === 429) {
        if (attempt === retries) {
          throw new Error(
            "Batas request tercapai (rate limit). Naikkan jeda atau isi email MyMemory."
          );
        }
        await sleep(1600 * attempt);
        continue;
      }

      if (!response.ok) {
        throw new Error(`Gagal menghubungi server terjemahan (HTTP ${response.status}).`);
      }

      const payload = await response.json();
      if (payload.responseStatus && Number(payload.responseStatus) !== 200) {
        throw new Error(payload.responseDetails || "Layanan terjemahan mengembalikan error.");
      }

      const translated =
        payload && payload.responseData ? payload.responseData.translatedText : null;
      if (typeof translated !== "string") {
        throw new Error("Format respons layanan terjemahan tidak dikenali.");
      }

      return translated;
    } catch (err) {
      if (err.name === "AbortError" || isCancelled() || (signal && signal.aborted)) {
        throw new Error("Proses dibatalkan.");
      }
      if (attempt === retries) {
        throw err;
      }
      await sleep(1000 * attempt);
    }
  }

  return text;
}

/**
 * Translate a string while preserving leading/trailing whitespace,
 * protecting placeholders, and splitting long text into safe chunks.
 */
export async function translateStringWithProtection(
  text,
  source,
  target,
  delay,
  options = {}
) {
  const leading = (text.match(/^\s*/) || [""])[0];
  const trailing = (text.match(/\s*$/) || [""])[0];
  const core = text.trim();

  if (!core) return text;

  const { protectedText, tokens } = protectPlaceholders(core);
  const parts = splitLongText(protectedText);
  const translatedParts = [];

  for (let i = 0; i < parts.length; i++) {
    if (options.isCancelled?.() || options.signal?.aborted) {
      throw new Error("Proses dibatalkan.");
    }

    if (i > 0) {
      await sleep(delay);
    }

    const translatedPart = await translateRequest(parts[i], source, target, options);
    translatedParts.push(translatedPart);
  }

  const merged = translatedParts.join(" ").replace(/\s{2,}/g, " ").trim();
  const restored = restorePlaceholders(merged, tokens);

  return leading + restored + trailing;
}
