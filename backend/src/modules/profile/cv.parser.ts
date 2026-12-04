import mammoth from "mammoth";
import { AppError } from "../../common/errors/app-error";

export const PDF_MIME = "application/pdf";
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_TEXT = 30_000;
const MAX_UNZIPPED = 30 * 1024 * 1024;

export type CvKind = "pdf" | "docx";

const unreadable = () =>
  new AppError(422, "CV_UNREADABLE", "We couldn't read this CV. Try another file or fill in your details manually.");

/** The declared MIME type and the first bytes must agree. Neither is trusted alone. */
export function detectCvKind(buffer: Buffer, mimetype: string): CvKind {
  if (mimetype === PDF_MIME && buffer.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  const isZip = buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  if (mimetype === DOCX_MIME && isZip && buffer.includes("word/document.xml")) return "docx";
  throw new AppError(415, "UNSUPPORTED_FILE", "Upload a PDF or DOCX file");
}

/** A small DOCX can expand to gigabytes. Reads the declared sizes from the zip directory first. */
export function assertSafeZip(buffer: Buffer) {
  let total = 0;
  const signature = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  for (let at = buffer.indexOf(signature); at !== -1 && at + 46 <= buffer.length; at = buffer.indexOf(signature, at + 4)) {
    total += buffer.readUInt32LE(at + 24);
    if (total > MAX_UNZIPPED) throw unreadable();
  }
}

/** Removes the most common identifiers as a second line of defence before text goes to the AI. */
export function scrubIdentifiers(text: string) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[link]")
    .replace(/\b(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|twitter\.com|x\.com|medium\.com)\/\S+/gi, "[link]")
    .replace(/\b[\w-]+\.(?:vercel|netlify|github|web|firebaseapp|herokuapp)\.(?:app|io|com)\b\S*/gi, "[link]")
    .replace(/(?<!\w)\+?\d[\d ()-]{8,}\d(?!\w)/g, (match) => (match.replace(/\D/g, "").length >= 10 ? "[phone]" : match));
}

export async function extractCvText(buffer: Buffer, mimetype: string): Promise<string> {
  const kind = detectCvKind(buffer, mimetype);
  let text: string;
  try {
    if (kind === "docx") {
      assertSafeZip(buffer);
      text = (await mammoth.extractRawText({ buffer })).value;
    } else {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      if (pdf.numPages > 15) throw unreadable();
      text = (await extractText(pdf, { mergePages: true })).text;
    }
  } catch (err) {
    // Parser errors can contain document content, so they are dropped.
    throw err instanceof AppError ? err : unreadable();
  }
  text = text.replace(/[ \t]+/g, " ").trim();
  if (text.length < 80) throw unreadable(); // for example a scanned image
  return scrubIdentifiers(text).slice(0, MAX_TEXT);
}
