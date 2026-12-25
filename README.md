# Text & JSON Translator

A minimalist web tool for translating `.txt` and `.json` files directly in the browser using the MyMemory API.

## Features
- Supports `.txt` and `.json` files (max 5 MB)
- Preserves JSON structure & placeholders (`{{name}}`, `{id}`, `%s`, `<tag>`, `\n`)
- Automatically splits long text to fit API character limits
- Light & Dark Mode
- Progress bar, cancel button, copy result, and auto-download

## Usage
1. Run via a local server (e.g., **VS Code Live Server** or `python -m http.server`) or deploy directly to **GitHub Pages**.
2. Upload a `.txt` or `.json` file.
3. Choose the source & target languages, then click **Translate file →**.
