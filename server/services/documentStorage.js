import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const MAX_PDF_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

const PRIVATE_DOCS_DIR_CANDIDATES = [
  path.resolve(__dirname, '../storage/private_docs'),
  '/tmp/trishul_private_docs',
];

function getWritableStorageDir() {
  for (const dir of PRIVATE_DOCS_DIR_CANDIDATES) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const testFile = path.join(dir, `.write-test-${Date.now()}`);
      fs.writeFileSync(testFile, 'ok');
      fs.unlinkSync(testFile);
      return dir;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export function sanitizePdfFilename(rawName, fallbackPrefix = 'Trishul-Document') {
  const base = path.basename(String(rawName || '')).trim();
  const stripped = base.replace(/[^\w.\-() ]+/g, '_').replace(/\s+/g, '_');
  const withoutTrailingDots = stripped.replace(/^\.+/, '') || `${fallbackPrefix}-${Date.now()}`;
  if (withoutTrailingDots.toLowerCase().endsWith('.pdf')) {
    return withoutTrailingDots.slice(0, 220);
  }
  return `${withoutTrailingDots.slice(0, 215)}.pdf`;
}

/**
 * Validates decoded PDF buffer (type, extension, magic bytes %PDF-, size bounds).
 */
export function validatePdfBuffer(buffer, fileName = '', mimeType = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return { valid: false, error: 'Uploaded PDF file is empty or corrupted.' };
  }

  if (buffer.length > MAX_PDF_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `PDF exceeds maximum allowed file size of ${Math.round(MAX_PDF_UPLOAD_BYTES / (1024 * 1024))} MB.`,
    };
  }

  if (fileName && !String(fileName).toLowerCase().trim().endsWith('.pdf')) {
    return { valid: false, error: 'Only .pdf files are permitted for customer document delivery.' };
  }

  if (mimeType && mimeType !== 'application/octet-stream' && !String(mimeType).toLowerCase().includes('pdf')) {
    return { valid: false, error: 'Invalid MIME type. Only PDF documents (application/pdf) are allowed.' };
  }

  const head = buffer.subarray(0, Math.min(1024, buffer.length)).toString('latin1');
  if (!head.includes('%PDF-')) {
    return { valid: false, error: 'File content failed PDF header verification (%PDF- missing). Please upload a valid PDF.' };
  }

  return { valid: true };
}

/**
 * Decodes base64 or data URL into Buffer safely.
 */
export function decodeBase64Pdf(dataStr) {
  if (!dataStr || typeof dataStr !== 'string') {
    return null;
  }
  const clean = dataStr.includes(',') ? dataStr.slice(dataStr.indexOf(',') + 1) : dataStr;
  return Buffer.from(clean.trim(), 'base64');
}

/**
 * Stores PDF bytes privately outside any public folder, computing SHA-256 checksum.
 */
export function storePrivatePdf({ docId, buffer, activeEngine }) {
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const storageKey = `${docId}.pdf`;
  let diskStored = false;

  const storageDir = getWritableStorageDir();
  if (storageDir) {
    try {
      const targetPath = path.join(storageDir, path.basename(storageKey));
      fs.writeFileSync(targetPath, buffer);
      diskStored = true;
    } catch (diskErr) {
      console.warn('[Private Storage Notice]: Could not write disk copy:', diskErr.message);
    }
  }

  // Always persist file_data BLOB in MySQL; in SQLite fallback use BLOB only if disk write failed
  const persistBlobInDb = activeEngine === 'mysql' || !diskStored;

  return {
    storageKey: diskStored ? storageKey : null,
    storageDriver: activeEngine === 'mysql' ? 'mysql_blob' : diskStored ? 'private_disk' : 'sqlite_blob',
    fileSize: buffer.length,
    sha256,
    dbBlob: persistBlobInDb ? buffer : null,
    storedOk: activeEngine === 'mysql' || diskStored || persistBlobInDb ? 1 : 0,
  };
}

/**
 * Loads exact PDF Buffer from MySQL/DB BLOB or private disk storage safely (zero path traversal).
 */
export function loadPrivatePdfBuffer({ storageKey, fileData }) {
  if (fileData) {
    if (Buffer.isBuffer(fileData) && fileData.length > 0) return fileData;
    if (fileData instanceof Uint8Array && fileData.byteLength > 0) return Buffer.from(fileData);
    if (typeof fileData === 'string' && fileData.length > 0) return Buffer.from(fileData, 'base64');
  }

  if (storageKey) {
    const safeName = path.basename(String(storageKey));
    for (const dir of PRIVATE_DOCS_DIR_CANDIDATES) {
      const candidate = path.resolve(dir, safeName);
      if (!candidate.startsWith(path.resolve(dir))) continue;
      try {
        if (fs.existsSync(candidate)) {
          return fs.readFileSync(candidate);
        }
      } catch {
        // Check next candidate
      }
    }
  }

  return null;
}

/**
 * Safely deletes a private stored PDF copy (e.g. cleanup if upload transaction fails or aborts mid-request).
 */
export function cleanupPrivatePdf(storageKey) {
  if (!storageKey) return false;
  const safeName = path.basename(String(storageKey));
  let removed = false;
  for (const dir of PRIVATE_DOCS_DIR_CANDIDATES) {
    const resolvedDir = path.resolve(dir);
    const candidate = path.resolve(dir, safeName);
    if (!candidate.startsWith(resolvedDir)) continue;
    try {
      if (fs.existsSync(candidate)) {
        fs.unlinkSync(candidate);
        removed = true;
      }
    } catch {
      // ignore cleanup error
    }
  }
  return removed;
}
