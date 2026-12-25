/**
 * DOM helpers and UI state management.
 */

import {
  LANGUAGES,
  DEFAULT_SOURCE_LANG,
  DEFAULT_TARGET_LANG,
  THEME_STORAGE_KEY
} from "./config.js";
import { formatBytes, getOutputFilename } from "./utils.js";

/**
 * Shorthand selector for elements by ID.
 */
export const $ = (id) => document.getElementById(id);

/**
 * Initialize light/dark theme from localStorage and bind the toggle button.
 */
export function initTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") {
    document.documentElement.setAttribute("data-theme", saved);
  }

  $("themeToggle").addEventListener("click", () => {
    const root = document.documentElement;
    const current = root.getAttribute("data-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = current ? current === "dark" : prefersDark;
    const next = isDark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  });
}

/**
 * Populate source and target language dropdowns.
 */
export function initLanguages() {
  const sourceSelect = $("sourceLang");
  const targetSelect = $("targetLang");

  sourceSelect.add(new Option("Auto Detect", "auto"));

  for (const lang of LANGUAGES) {
    sourceSelect.add(new Option(lang.label, lang.code));
    targetSelect.add(new Option(lang.label, lang.code));
  }

  sourceSelect.value = DEFAULT_SOURCE_LANG;
  targetSelect.value = DEFAULT_TARGET_LANG;
}

/**
 * Display or clear the status banner.
 */
export function showBanner(type, message) {
  const el = $("statusBanner");
  el.className = "status-banner";
  if (!message) {
    el.textContent = "";
    return;
  }
  el.classList.add(type);
  el.textContent = message;
}

/**
 * Update the progress bar and status detail text.
 */
export function updateProgress(completed, total, detailText, titleText = "Translating...") {
  const safeTotal = total > 0 ? total : 1;
  const percent = total === 0 ? 100 : Math.min(100, Math.round((completed / safeTotal) * 100));
  $("progressLabel").textContent = titleText;
  $("progressPercent").textContent = `${percent}%`;
  $("progressFill").style.width = `${percent}%`;
  $("progressDetail").textContent = detailText;
}

/**
 * Toggle visibility of the progress section.
 */
export function setProgressVisible(visible) {
  $("progressSection").classList.toggle("visible", visible);
}

/**
 * Update output filename labels in the file info bar and preview header.
 */
export function updateOutputPreviewLabel(currentFile) {
  if (!currentFile) {
    $("outMeta").textContent = "";
    return;
  }
  const outName = getOutputFilename(currentFile.name, $("targetLang").value);
  $("outMeta").textContent = outName;
  $("fileSub").textContent = `${formatBytes(currentFile.size)} · Output: ${outName}`;
}

/**
 * Trigger a browser download for the translated content.
 */
export function downloadOutput(currentFile, translatedContent) {
  if (!currentFile || !translatedContent) return;

  const targetCode = $("targetLang").value;
  const outputName = getOutputFilename(currentFile.name, targetCode);
  const isJson = currentFile.name.toLowerCase().endsWith(".json");
  const mime = isJson ? "application/json;charset=utf-8" : "text/plain;charset=utf-8";

  const blob = new Blob([translatedContent], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = outputName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
