/**
 * Pure utility functions (no DOM dependencies).
 */

import { MAX_CHUNK_CHARS } from "./config.js";

/**
 * Format byte count into a human-readable string (B, KB, MB).
 */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Build the output filename prefixed with the target language code.
 */
export function getOutputFilename(originalName, targetCode) {
  return `${targetCode}_${originalName}`;
}

/**
 * Pause execution for a given number of milliseconds.
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Temporarily replace placeholders (e.g. {{name}}, {id}, %s, <tag>, \n)
 * so the translation service does not alter them.
 */
export function protectPlaceholders(text) {
  const tokens = [];
  const pattern = /\{\{[^}]+\}\}|\{[a-zA-Z0-9_.-]+\}|%\d*\$?[sdifuxX]|<[^>]+>|\\[nrt]/g;

  const protectedText = text.replace(pattern, (match) => {
    const token = `__PH_${tokens.length}__`;
    tokens.push(match);
    return token;
  });

  return { protectedText, tokens };
}

/**
 * Restore previously protected placeholder tokens.
 */
export function restorePlaceholders(text, tokens) {
  return text.replace(/__\s*PH\s*_\s*(\d+)\s*__/gi, (full, idx) => {
    const index = Number(idx);
    return index < tokens.length ? tokens[index] : full;
  });
}

/**
 * Split long text into chunks that stay within the API character limit.
 */
export function splitLongText(text, maxLen = MAX_CHUNK_CHARS) {
  if (text.length <= maxLen) return [text];

  const chunks = [];
  let remaining = text;

  while (remaining.length > maxLen) {
    let cut = remaining.lastIndexOf(". ", maxLen);
    if (cut > maxLen * 0.4) {
      cut += 1;
    } else {
      cut = remaining.lastIndexOf(" ", maxLen);
    }
    if (cut <= 0) {
      cut = maxLen;
    }

    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}
