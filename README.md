# LocalKit

*Read this in French: [README.fr.md](README.fr.md).*

Every file tool, right in your browser. Drop a file on the home page and LocalKit detects what it is and shows everything you can do with it. **627 tools** across 12 categories: Images, PDF, Data, Developer, Text, Design, Files, Utilities, Business, Social, Security and Media.

## Privacy model (honest version)

- **Local tools (624 of 627):** everything runs in your browser with WebAssembly and canvas. Your files never leave your device. Works offline once loaded.
- **Online tools (3 of 627):** a small number of things genuinely cannot run in a browser. Those tools are clearly marked **"uses an online service"**, name the service, explain what is sent, and refuse to run until you tick a consent box, every time:
  - **HTTP Client** sends your request through the free public CORS proxy `api.cors.lol` (browsers block most cross-site requests). The proxy can see the URL and data. It is rate-limited.
  - **LaTeX Formula Preview** sends the formula text to `latex.codecogs.com`, which returns an image.
- **Usage stats:** anonymous tool-usage events (tool name, category, run time, error type, zero-result searches, dropped file *types*) are stored **only in your own browser's localStorage** and visible only to you. Never transmitted, no file names, no contents, no identifiers. You can turn collection off from the first-visit notice.

## What each file type can do

| You drop | LocalKit offers |
| --- | --- |
| Images (jpg/png/webp/gif/bmp/avif/svg) | convert, compress, resize, crop, rotate, filters (40+), watermark, meme, borders, remove white/green background, signature extractor, batch everything to ZIP, images to PDF, EXIF, palette, OCR (eng/fra) |
| HEIC | convert to JPG/PNG (via heic2any; untested on a real device file) |
| PDF | full editor (add text, highlight, whiteout, draw, rectangles, images, drawn signature; page rotate/delete/reorder), merge, split, extract/delete/reorder/rotate/crop/resize pages, page numbers, watermarks, redact, sign, annotate (pen/highlight/text), to Word/Excel/PowerPoint/Markdown, Excel/PowerPoint/Word to PDF, searchable OCR layer, repair, grayscale, **protect/unlock/change password/restrict (real AES-256 via qpdf-wasm)**, attachments add/extract, booklet imposition, extract text/images/fonts, to PNG/JPG/HTML/text, compare, presentation mode, compress (lossy), flatten |
| Video (mp4/webm/mov/mkv) | convert (MP4/WebM/GIF), trim, compress, extract audio, grab frames (ffmpeg.wasm, single-thread - big files are slow) |
| Audio | convert MP3/WAV/OGG, trim, waveform |
| Office (docx/xlsx/pptx/odt) | text extraction; xlsx/ods to CSV/JSON and back (SheetJS); DOCX editors (find/replace, metadata, split, merge); Excel to PDF, PowerPoint to PDF |
| ZIP | browse, extract, create, batch rename |
| Text/code/data | 100+ text tools, JSON/CSV/XML/YAML/Markdown converters, formatters, diff, hash |
| Fonts (ttf/otf/woff) | inspector: names, metrics, tables, glyph preview (opentype.js) |
| Anything unknown | file-type detection by magic bytes, hex view, checksums |

No file type is silently accepted and then failed: detection says what was found and each tool states its limits.

## Jellykit parity

Matched against Jellykit's sitemap (548 tools): **541 have a LocalKit equivalent**. The remaining 7, honestly:

- **DOCX to PDF and PPTX to PDF**: both built (own layout engines, close to LibreOffice but not identical: standard fonts only, no charts/SmartArt/animations on slides).
- **AI background removal**: the ML models are too heavy/license-restricted to ship and not built yet. White-background and green-screen removal plus the signature extractor cover the simple cases.
- **PDF color space conversion (CMYK)**: not possible with browser PDF libraries.
- **PDF studio editor**: built (PDF Editor). Honest limit: existing PDF text cannot be edited in place; cover it with the whiteout and type over it.
- **Full LaTeX document compiler**: no reliable free keyless service; formula preview is offered instead.

## Changelog (round 10)

- **Fully responsive**: phone (320px up), tablet, laptop and large screens, plus phone landscape. Full-screen sheets and a scrolling tab strip on phones, wider modal and grid on large screens, 44px touch targets, always-visible favorite stars on touch, safe-area padding for notched phones, tables scroll sideways instead of breaking the layout, and the PDF editor fits its page to the screen width on small screens (touch drawing and placing already used pointer events).
- Tested with headless-Chrome screenshots at 320 / 375 / 430 / 768 / 1024 / 1440 px and 740x360 landscape, with zero horizontal overflow on every screen checked.

## Changelog (round 9)

- **PDF Editor**: add text, highlights, whiteout, freehand drawing, rectangles, images and a drawn signature onto any page; rotate, delete and reorder pages; save flattens everything into a new PDF. Existing PDF text cannot be edited in place (stated in the tool).
- **PDF to Excel / PowerPoint / Markdown**: tables become sheets, pages become slides (page images), headings/lists/tables become Markdown.
- **Excel to PDF and PowerPoint to PDF**: own renderers with grid/header handling for sheets and text/shapes/pictures for slides. Limits stated in each tool (standard fonts, no charts/SmartArt).
- **OCR PDF (Searchable)**: invisible text layer over the page image (eng/fra).
- **Repair PDF**: structure rewrite first, page re-draw fallback; says exactly what was recovered and fails honestly when nothing is readable.
- **PDF Grayscale**: ink-saving grayscale, never returns a larger file.
- **Compression rework**: strength presets (light/balanced/extreme) on Compress Anything, Shrink Office File and ZIP Recompress. PDFs try a lossless rewrite with metadata strip, then picture re-draws at two qualities; images try format/quality/resize ladders; archives re-deflate and shrink pictures inside. Every attempt and its size is listed, and "nothing smaller found" only comes after all of them.
- **UI**: multi-tab workspace (open several tools at once, close with the x, Close or Esc; state kept per tab), favorite tools (star) and a Favorites chip, recent tools ("Jump back in" row and Recent chip), keyboard shortcuts (/ or Ctrl+K focuses search, Esc closes the active tab), smoother open/switch animations.
- **Cloudflare backend package** in `backend/` (Workers + D1, server-side admin auth, anonymous aggregate stats). Ready to deploy; steps in `backend/README.md`.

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

- **PDF/A conversion**: real PDF/A needs font embedding, color profiles and validation against the spec; no browser library can produce a file we could honestly call PDF/A, so we do not fake it.
- **AI background remover**: models too heavy/license-restricted to ship in a page.
- **Full LaTeX document compiler**: no reliable free keyless service.
- **CMYK conversion and legacy .doc/.ppt/.xls binaries**: not possible with browser libraries.
- **Cloudflare backend**: code is ready in `backend/`; deploying needs Ryad's account steps (`backend/README.md`).

## Security notes

- Static site: no server, no database, so there is no SQL to inject and no session to hijack. All parsing happens in sandboxed browser engines.
- Generated HTML/JS previews run in a sandboxed iframe (`sandbox="allow-scripts"`, no same-origin).
- A global error handler catches page errors, shows a friendly toast, logs the error *type* (never file data) to the local stats, and file tools offer a Retry button.
- The optional backend (`backend/`) adds server-side admin auth (salted PBKDF2, HttpOnly session cookie, login rate limiting) and anonymous aggregate stats. It is not deployed yet; the static site stands on its own.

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
