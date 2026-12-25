# Text & JSON Translator

A minimalist web tool for translating `.txt` and `.json` files directly in the browser using the MyMemory API.

## Features
- Supports `.txt` and `.json` files (max 5 MB)
- Preserves JSON structure & placeholders (`{{name}}`, `{id}`, `%s`, `<tag>`, `\n`)
- Automatically splits long text to fit API character limits
- Light & Dark Mode
- Progress bar, cancel button, copy result, and auto-download

## Usage

1. Open the live app: [Text & JSON Translator](https://dmaswinata.github.io/jsontxt-tl/)
2. Upload a `.txt` or `.json` file (max 5 MB).
3. Select the input and output languages.
4. Click translate, then copy the result or download the translated file (`{lang}_{filename}.{ext}`).
