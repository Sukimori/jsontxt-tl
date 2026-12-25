/**
 * Core translation processors for JSON and TXT files.
 */

import { translateStringWithProtection } from "./api.js";
import { sleep } from "./utils.js";

/**
 * Recursively collect all non-empty string values and their key/index paths.
 */
export function collectStrings(value, path = []) {
  const items = [];

  if (typeof value === "string") {
    if (value.trim() !== "") {
      items.push({ path, value });
    }
    return items;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      items.push(...collectStrings(item, [...path, index]));
    });
    return items;
  }

  if (value !== null && typeof value === "object") {
    for (const key of Object.keys(value)) {
      items.push(...collectStrings(value[key], [...path, key]));
    }
  }

  return items;
}

/**
 * Set a value deep inside a nested object/array using a path array.
 */
export function setNestedValue(object, path, value) {
  if (path.length === 0) return value;

  let current = object;
  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]];
  }

  current[path[path.length - 1]] = value;
  return object;
}

/**
 * Translate all string values inside a parsed JSON object while preserving structure.
 */
export async function translateJSON(data, source, target, delay, options = {}) {
  const { onProgress, ...apiOptions } = options;
  const items = collectStrings(data);
  let completed = 0;
  let result = JSON.parse(JSON.stringify(data));

  if (items.length === 0) {
    onProgress?.(0, 0, "Tidak ada nilai string untuk diterjemahkan.", "Done");
    return JSON.stringify(result, null, 2);
  }

  onProgress?.(0, items.length, "Menyiapkan JSON...", "Translating...");

  for (const item of items) {
    if (apiOptions.isCancelled?.() || apiOptions.signal?.aborted) {
      throw new Error("Proses dibatalkan.");
    }

    const translated = await translateStringWithProtection(
      item.value,
      source,
      target,
      delay,
      apiOptions
    );

    result = setNestedValue(result, item.path, translated);
    completed++;

    onProgress?.(
      completed,
      items.length,
      `String diterjemahkan: ${completed} / ${items.length}`,
      "Translating..."
    );

    if (completed < items.length) {
      await sleep(delay);
    }
  }

  onProgress?.(items.length, items.length, `Selesai: ${items.length} string.`, "Done");
  return JSON.stringify(result, null, 2);
}

/**
 * Translate a plain-text file line by line while preserving blank lines.
 */
export async function translateTXT(text, source, target, delay, options = {}) {
  const { onProgress, ...apiOptions } = options;
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const totalActive = lines.filter((line) => line.trim() !== "").length;
  const resultLines = [];
  let completed = 0;

  if (totalActive === 0) {
    onProgress?.(0, 0, "File teks tidak berisi kalimat untuk diterjemahkan.", "Done");
    return lines.join("\n");
  }

  onProgress?.(0, totalActive, "Menyiapkan TXT...", "Translating...");

  for (const line of lines) {
    if (apiOptions.isCancelled?.() || apiOptions.signal?.aborted) {
      throw new Error("Proses dibatalkan.");
    }

    if (line.trim() === "") {
      resultLines.push(line);
      continue;
    }

    const translatedLine = await translateStringWithProtection(
      line,
      source,
      target,
      delay,
      apiOptions
    );
    resultLines.push(translatedLine);
    completed++;

    onProgress?.(
      completed,
      totalActive,
      `Baris diterjemahkan: ${completed} / ${totalActive}`,
      "Translating..."
    );

    if (completed < totalActive) {
      await sleep(delay);
    }
  }

  onProgress?.(totalActive, totalActive, `Selesai: ${totalActive} baris.`, "Done");
  return resultLines.join("\n");
}
