import { extractTextFromPdf as parsePdf } from "./documents.js";

export { validatePdfBuffer } from "./documents.js";

// Keep the original text limit for clients of /api/parse-resume.
export function extractTextFromPdf(buffer) {
  return parsePdf(buffer, Number(process.env.MAX_RESUME_TEXT_CHARS || 6000));
}
