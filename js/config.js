/**
 * Application configuration and constants.
 * No DOM or other module dependencies.
 */

export const LANGUAGES = [
  { code: "id", label: "Indonesia" },
  { code: "en", label: "English" },
  { code: "ja", label: "Japanese" },
  { code: "zh-CN", label: "Chinese Simplified" },
  { code: "ko", label: "Korean" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "ru", label: "Russian" },
  { code: "ar", label: "Arabic" }
];

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_CHUNK_CHARS = 450;
export const API_ENDPOINT = "https://api.mymemory.translated.net/get";

export const DEFAULT_SOURCE_LANG = "auto";
export const DEFAULT_TARGET_LANG = "en";
export const THEME_STORAGE_KEY = "translator_theme";
