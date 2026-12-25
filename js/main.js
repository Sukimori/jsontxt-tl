/**
 * Application entry point.
 * Manages state and binds all UI events to translator, API, and UI modules.
 */

import { MAX_FILE_BYTES } from "./config.js";
import { formatBytes, getOutputFilename } from "./utils.js";
import { translateJSON, translateTXT } from "./translator.js";
import {
  $,
  initTheme,
  initLanguages,
  showBanner,
  updateProgress,
  setProgressVisible,
  updateOutputPreviewLabel,
  downloadOutput
} from "./ui.js";

const state = {
  currentFile: null,
  originalContent: "",
  translatedContent: "",
  cancelRequested: false,
  abortController: null
};

/**
 * Validate and load a selected or dropped TXT/JSON file.
 */
async function handleFile(file) {
  showBanner("", "");
  state.translatedContent = "";
  $("copyBtn").disabled = true;
  $("downloadBtn").disabled = true;
  $("translatedPreview").textContent = "Hasil terjemahan akan muncul di sini.";
  setProgressVisible(false);

  if (!file) return;

  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".txt") && !lower.endsWith(".json")) {
    showBanner("error", "Format tidak didukung. Pilih file .txt atau .json.");
    return;
  }

  if (file.size > MAX_FILE_BYTES) {
    showBanner("error", "Ukuran file melebihi batas maksimal 5 MB.");
    return;
  }

  try {
    const content = await file.text();
    if (lower.endsWith(".json")) {
      JSON.parse(content);
    }

    state.currentFile = file;
    state.originalContent = content;
    $("fileName").textContent = file.name;
    $("origMeta").textContent = formatBytes(file.size);
    $("fileInfo").classList.add("visible");
    $("originalPreview").textContent = content || "(File kosong)";
    $("translateBtn").disabled = false;
    updateOutputPreviewLabel(state.currentFile);
  } catch (err) {
    state.currentFile = null;
    state.originalContent = "";
    $("fileInfo").classList.remove("visible");
    $("translateBtn").disabled = true;
    $("origMeta").textContent = "";
    $("outMeta").textContent = "";
    showBanner("error", `File JSON tidak valid: ${err.message}`);
  }
}

/**
 * Reset the selected file and preview panels to their initial state.
 */
function clearFile() {
  state.currentFile = null;
  state.originalContent = "";
  state.translatedContent = "";
  $("fileInput").value = "";
  $("fileInfo").classList.remove("visible");
  setProgressVisible(false);
  $("originalPreview").textContent = "Belum ada file dipilih.";
  $("translatedPreview").textContent = "Hasil terjemahan akan muncul di sini.";
  $("origMeta").textContent = "";
  $("outMeta").textContent = "";
  $("translateBtn").disabled = true;
  $("copyBtn").disabled = true;
  $("downloadBtn").disabled = true;
  showBanner("", "");
}

/**
 * Run the translation workflow for the currently loaded file.
 */
async function startTranslation() {
  if (!state.currentFile) return;

  showBanner("", "");
  state.cancelRequested = false;
  state.abortController = new AbortController();

  $("translateBtn").disabled = true;
  $("cancelBtn").hidden = false;
  $("copyBtn").disabled = true;
  $("downloadBtn").disabled = true;

  const source = $("sourceLang").value;
  const target = $("targetLang").value;
  const delay = Number($("requestDelay").value);
  const email = $("apiEmail").value.trim();

  try {
    if (source === target) {
      throw new Error("Bahasa sumber dan bahasa target tidak boleh sama.");
    }

    setProgressVisible(true);

    const options = {
      email,
      signal: state.abortController.signal,
      isCancelled: () => state.cancelRequested,
      onProgress: (completed, total, detail, title) => {
        updateProgress(completed, total, detail, title);
      }
    };

    const isJson = state.currentFile.name.toLowerCase().endsWith(".json");
    state.translatedContent = isJson
      ? await translateJSON(JSON.parse(state.originalContent), source, target, delay, options)
      : await translateTXT(state.originalContent, source, target, delay, options);

    $("translatedPreview").textContent = state.translatedContent;
    $("copyBtn").disabled = false;
    $("downloadBtn").disabled = false;

    const outName = getOutputFilename(state.currentFile.name, target);
    showBanner("ok", `Terjemahan selesai. File siap diunduh sebagai ${outName}.`);

    if ($("autoDownload").checked) {
      downloadOutput(state.currentFile, state.translatedContent);
    }
  } catch (err) {
    showBanner("error", err.message || "Terjadi kesalahan saat menerjemahkan file.");
  } finally {
    state.abortController = null;
    $("translateBtn").disabled = !state.currentFile;
    $("cancelBtn").hidden = true;
  }
}

/**
 * Bind all DOM event listeners.
 */
function bindEvents() {
  const dropzone = $("dropzone");
  const fileInput = $("fileInput");

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("dragover");
    });
  });

  dropzone.addEventListener("drop", (event) => {
    const files = event.dataTransfer && event.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  });

  fileInput.addEventListener("change", (event) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  });

  $("clearFileBtn").addEventListener("click", clearFile);

  $("targetLang").addEventListener("change", () => {
    updateOutputPreviewLabel(state.currentFile);
  });

  $("swapBtn").addEventListener("click", () => {
    const sourceSelect = $("sourceLang");
    const targetSelect = $("targetLang");
    if (sourceSelect.value === "auto") {
      sourceSelect.value = targetSelect.value;
      targetSelect.value = targetSelect.value === "en" ? "id" : "en";
    } else {
      const prev = sourceSelect.value;
      sourceSelect.value = targetSelect.value;
      targetSelect.value = prev;
    }
    updateOutputPreviewLabel(state.currentFile);
  });

  $("cancelBtn").addEventListener("click", () => {
    state.cancelRequested = true;
    state.abortController?.abort();
    $("progressDetail").textContent = "Membatalkan proses...";
  });

  $("translateBtn").addEventListener("click", startTranslation);

  $("copyBtn").addEventListener("click", async () => {
    if (!state.translatedContent) return;
    try {
      await navigator.clipboard.writeText(state.translatedContent);
      const originalLabel = $("copyBtn").textContent;
      $("copyBtn").textContent = "Copied!";
      setTimeout(() => {
        $("copyBtn").textContent = originalLabel;
      }, 1400);
    } catch {
      showBanner("error", "Gagal menyalin hasil ke clipboard.");
    }
  });

  $("downloadBtn").addEventListener("click", () => {
    downloadOutput(state.currentFile, state.translatedContent);
  });
}

initTheme();
initLanguages();
bindEvents();
