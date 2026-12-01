# Agent notes

## Replace the Bylaw tab file

The `/bylaw/` tab shows a single PDF. If asked to update it with a `.docx` or other format, ask for a PDF (or convert to PDF) first; browsers can't render `.docx` inline.

1. Copy the new PDF into `assets/` and delete the old one.
2. Set `file:` in the front matter of `content/bylaw/index.njk` to the new file name.
3. Run `npm test` (the test reads the PDF path from the page, so it needs no edit).
