const DEFAULT_MAX_SIZE_MB = 5;
const DEFAULT_MAX_TEXT_CHARS = 8000;

function getMaxSizeBytes() {
  const mb = Number(process.env.MAX_RESUME_SIZE_MB || DEFAULT_MAX_SIZE_MB);
  return mb * 1024 * 1024;
}

function getMaxTextChars() {
  return Number(process.env.MAX_RESUME_TEXT_CHARS || DEFAULT_MAX_TEXT_CHARS);
}

function truncateText(rawText, maxChars = getMaxTextChars()) {
  const text = rawText.length > maxChars ? rawText.slice(0, maxChars) : rawText;
  return { text, truncated: rawText.length > maxChars };
}

export function validateBuffer(buffer, maxBytes = getMaxSizeBytes()) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error("Invalid file payload");
  }
  if (buffer.length === 0) throw new Error("Uploaded file is empty");
  if (buffer.length > maxBytes) {
    throw new Error(`File must be ${Math.round(maxBytes / (1024 * 1024))}MB or smaller`);
  }
}

export function validatePdfBuffer(buffer) {
  validateBuffer(buffer);
  const header = buffer.subarray(0, 4).toString("utf8");
  if (!header.startsWith("%PDF")) {
    throw new Error("Only valid PDF files are supported");
  }
}

export async function extractTextFromPdf(buffer, maxChars = getMaxTextChars()) {
  validatePdfBuffer(buffer);
  // The serverless PDF.js build works without native canvas or a browser DOM.
  const { extractText } = await import("unpdf");
  let result;
  try {
    result = await extractText(new Uint8Array(buffer), { mergePages: true });
  } catch (error) {
    if (error.name === "PasswordException") {
      throw new Error("This PDF is locked. Upload an unlocked PDF or DOCX file.", { cause: error });
    }
    if (error.name === "InvalidPDFException") {
      throw new Error("Cannot read this PDF. Export a new PDF or upload a DOCX file.", { cause: error });
    }
    throw error;
  }
  const rawText = result.text.trim();
  if (!rawText) {
    throw new Error("No text found. Upload a PDF with selectable text or a DOCX file.");
  }
  const { text, truncated } = truncateText(rawText, maxChars);
  return { text, wordCount: text.split(/\s+/).filter(Boolean).length, truncated };
}

export async function extractTextFromDocx(buffer) {
  validateBuffer(buffer);
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  const rawText = (result.value || "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!rawText) {
    throw new Error("Could not extract text from this DOCX file.");
  }
  const { text, truncated } = truncateText(rawText);
  return { text, wordCount: text.split(/\s+/).filter(Boolean).length, truncated };
}

export async function extractTextFromDocument(buffer, fileName = "") {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".docx")) return extractTextFromDocx(buffer);
  if (lower.endsWith(".pdf")) return extractTextFromPdf(buffer);
  throw new Error("Unsupported file type. Use PDF or DOCX.");
}

export function parseJsonFromLLM(raw) {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}
