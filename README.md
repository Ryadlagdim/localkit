# LocalKit

Every file tool, right in your browser. Drop a file on the home page and LocalKit detects what it is and shows everything you can do with it. **618 tools** across 12 categories: Images, PDF, Data, Developer, Text, Design, Files, Utilities, Business, Social, Security and Media.

## Privacy model (honest version)

- **Local tools (615 of 618):** everything runs in your browser with WebAssembly and canvas. Your files never leave your device. Works offline once loaded.
- **Online tools (3 of 618):** a small number of things genuinely cannot run in a browser. Those tools are clearly marked **"uses an online service"**, name the service, explain what is sent, and refuse to run until you tick a consent box, every time:
  - **HTTP Client** sends your request through the free public CORS proxy `api.cors.lol` (browsers block most cross-site requests). The proxy can see the URL and data. It is rate-limited.
  - **LaTeX Formula Preview** sends the formula text to `latex.codecogs.com`, which returns an image.
- **Usage stats:** anonymous tool-usage events (tool name, category, run time, error type, zero-result searches, dropped file *types*) are stored **only in your own browser's localStorage** and visible only to you. Never transmitted, no file names, no contents, no identifiers. You can turn collection off from the first-visit notice.

## What each file type can do

| You drop | LocalKit offers |
| --- | --- |
| Images (jpg/png/webp/gif/bmp/avif/svg) | convert, compress, resize, crop, rotate, filters (40+), watermark, meme, borders, remove white/green background, signature extractor, batch everything to ZIP, images to PDF, EXIF, palette, OCR (eng/fra) |
| HEIC | convert to JPG/PNG (via heic2any; untested on a real device file) |
| PDF | merge, split, extract/delete/reorder/rotate/crop/resize pages, page numbers, watermarks, redact, sign, annotate (pen/highlight/text), **protect/unlock/change password/restrict (real AES-256 via qpdf-wasm)**, attachments add/extract, booklet imposition, extract text/images/fonts, to PNG/JPG/HTML/text, compare, presentation mode, compress (lossy), flatten |
| Video (mp4/webm/mov/mkv) | convert (MP4/WebM/GIF), trim, compress, extract audio, grab frames (ffmpeg.wasm, single-thread - big files are slow) |
| Audio | convert MP3/WAV/OGG, trim, waveform |
| Office (docx/xlsx/pptx/odt) | text extraction; xlsx/ods to CSV/JSON and back (SheetJS) |
| ZIP | browse, extract, create, batch rename |
| Text/code/data | 100+ text tools, JSON/CSV/XML/YAML/Markdown converters, formatters, diff, hash |
| Fonts (ttf/otf/woff) | inspector: names, metrics, tables, glyph preview (opentype.js) |
| Anything unknown | file-type detection by magic bytes, hex view, checksums |

No file type is silently accepted and then failed: detection says what was found and each tool states its limits.

## Jellykit parity

Matched against Jellykit's sitemap (548 tools): **541 have a LocalKit equivalent**. The remaining 7, honestly:

- **DOCX to PDF**: now built (Word to PDF, own layout engine, close to LibreOffice but not identical: standard fonts only). **PPTX to PDF** is still not built: faithful slide rendering needs a render engine; not available in the browser and no reliable free keyless API. Text Extractor pulls the text out instead.
- **AI background removal**: the ML models are too heavy/license-restricted to ship and not built yet. White-background and green-screen removal plus the signature extractor cover the simple cases.
- **PDF color space conversion (CMYK)**: not possible with browser PDF libraries.
- **Full PDF studio editor** (drag-and-drop objects): PDF Annotate plus the split/merge/stamp/sign tools cover most of it.
- **Full LaTeX document compiler**: no reliable free keyless service; formula preview is offered instead.

## Changelog (round 7)

- **PDF to Word** (.docx): headings, lists, tables, images, two-column pages, header/footer removal, OCR for scanned pages (text only: tables/pictures in scans are not rebuilt).
- **Word to PDF**: own DOCX parser and layout (headings, lists, tables, images, links). Limits: standard fonts, no text boxes/charts, no old .doc.
- **DOCX tools**: to Text, to HTML, to Markdown, Word Count, Extract Images, Find and Replace (keeps formatting), Metadata (view/edit/strip), Split, Merge.
- **CSV/Excel tools**: XLSX to CSV, XLSX Split Sheets, XLSX/CSV Merge to Workbook, Spreadsheet to JSON, Spreadsheet to SQL, CSV Merge Files, Split, Remove Duplicates, Transpose, Filter Rows, Sort, Clean, Column Stats, Pivot Summary, Join Files.
- **Batch Processor**: drop many files, pick any single-file tool, run it on each with per-file progress and error status, rename outputs, download all as ZIP.
- **Open and Edit**: basic editors for text/code/JSON (find/replace, JSON format), CSV/Excel (editable grid, add/delete rows and columns, sort, save as xlsx/csv) and ZIP-based files (browse, add, rename, remove, extract). No syntax colours and no rich Word-style editing; PDFs, Word, images and audio/video use their dedicated tools.
- **Hover/focus/long-press descriptions** on every tool card; online tools say they work outside the browser.
- Tools can carry hidden search keywords and appear in several categories.

- **Compression**: Compress Anything (auto, before/after sizes, never returns a larger file), Compress Image to Target Size, Shrink Office File, ZIP Recompress, GZIP Compress/Decompress. 7z/RAR/tar cannot be created in the browser.
- **Media converters by name**: MP4 to MP3, Video to MP3 (MOV/MKV/WebM/AVI), Video to WAV/AAC/OGG/FLAC/M4A, audio pairs (WAV/M4A/OGG/FLAC/AAC/MP3), MOV/MKV/AVI/WebM/WMV/FLV to MP4, MP4/MOV/MKV to WebM.
- **Fetch File from Direct Link** (online, consent box): direct file links only. YouTube and other streaming/social sites are blocked on purpose (their terms forbid downloading).
- **Loading splash** with reduced-motion support.

## Not built yet (honest list)

Full PDF editor (add/edit text on the page) and further iLovePDF parity, the Cloudflare backend and admin page (held back until then).

PPTX/Excel to PDF, PDF to Excel/PowerPoint/Markdown, searchable-PDF OCR, Repair PDF, PDF grayscale, AI background remover, LaTeX compiler. CMYK conversion and legacy .doc/.ppt/.xls binaries are not possible with browser libraries.

## Security notes

- Static site: no server, no database, so there is no SQL to inject and no session to hijack. All parsing happens in sandboxed browser engines.
- Generated HTML/JS previews run in a sandboxed iframe (`sandbox="allow-scripts"`, no same-origin).
- A global error handler catches page errors, shows a friendly toast, logs the error *type* (never file data) to the local stats, and file tools offer a Retry button.
- A small backend (for cross-device analytics, a proper CORS proxy, server-side rate limiting) is designed but **not built** - it needs a hosting account decision first. See the design discussion with the project owner.

## Run it

It is a static site. Open `index.html`, or serve the folder with any static server:

```bash
python3 -m http.server 8000
```

All libraries are vendored in `lib/` (pdf-lib, pdf.js, qpdf-wasm, ffmpeg.wasm, Tesseract OCR, SheetJS, JSZip, opentype.js, qrcode, jsQR, marked, turndown, js-yaml, JsBarcode, heic2any). No build step, no npm install.

## Deploy

The folder is ready for GitHub Pages: no file exceeds 50 MB and the whole site is ~49 MB. Push and enable Pages on the root.

## Known limits (tested honestly)

- Camera, microphone, webcam/screen recorders need a real device over HTTPS - untested headless.
- HEIC conversion is bundled but untested with a real iPhone file.
- ffmpeg.wasm is single-threaded (~31 MB download on first video tool use); expect slow work on large videos.
- PDF Compress is lossy (pages become images; text is no longer selectable).
- OCR ships English and French data.
- The free CORS proxy behind HTTP Client is rate-limited and may occasionally be down; the tool says so when it happens.

MIT License. Built by Ryad with Instinct.
