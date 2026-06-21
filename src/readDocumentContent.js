const fs = require('node:fs');
const path = require('node:path');
const { loadDriveScanConfig } = require('./loadDriveConfig');

/**
 * Reads plain text from supported document files.
 * @param {string} filePath
 * @returns {Promise<{ filePath: string, fileName: string, extension: string, content: string, error?: string }>}
 */
async function readDocumentContent(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const fileName = path.basename(filePath);
  const config = loadDriveScanConfig();

  try {
    if (['.txt', '.md', '.csv'].includes(extension)) {
      const content = await fs.promises.readFile(filePath, 'utf8');
      return buildResult(filePath, fileName, extension, content, config.maxPreviewCharacters);
    }

    if (extension === '.pdf') {
      const content = await readPdf(filePath);
      return buildResult(filePath, fileName, extension, content, config.maxPreviewCharacters);
    }

    if (extension === '.docx') {
      const content = await readDocx(filePath);
      return buildResult(filePath, fileName, extension, content, config.maxPreviewCharacters);
    }

    if (extension === '.doc') {
      return {
        filePath,
        fileName,
        extension,
        content: '',
        error: 'Legacy .doc files are listed but not supported for text extraction. Convert to .docx or .pdf.',
      };
    }

    return {
      filePath,
      fileName,
      extension,
      content: '',
      error: `Reading ${extension} files is not supported yet.`,
    };
  } catch (error) {
    return {
      filePath,
      fileName,
      extension,
      content: '',
      error: error.message,
    };
  }
}

/**
 * Reads multiple documents up to the configured limit.
 * PDF and office documents are prioritized over plain text files.
 * @param {Array<{ path: string, extension?: string }>} documents
 * @returns {Promise<object[]>}
 */
async function readDocuments(documents) {
  const config = loadDriveScanConfig();
  const priority = ['.pdf', '.docx', '.doc', '.odt', '.rtf', '.md', '.csv', '.txt'];

  const sorted = [...documents].sort((left, right) => {
    const leftPriority = priority.indexOf(left.extension ?? path.extname(left.path).toLowerCase());
    const rightPriority = priority.indexOf(right.extension ?? path.extname(right.path).toLowerCase());
    const safeLeft = leftPriority === -1 ? priority.length : leftPriority;
    const safeRight = rightPriority === -1 ? priority.length : rightPriority;
    return safeLeft - safeRight;
  });

  const selected = sorted.slice(0, config.maxDocumentsToRead);
  const results = [];

  for (const document of selected) {
    results.push(await readDocumentContent(document.path));
  }

  return results;
}

/**
 * @param {string} filePath
 * @returns {Promise<string>}
 */
async function readPdf(filePath) {
  const pdfParse = require('pdf-parse');
  const buffer = await fs.promises.readFile(filePath);
  const parsed = await pdfParse(buffer);
  return parsed.text ?? '';
}

/**
 * @param {string} filePath
 * @returns {Promise<string>}
 */
async function readDocx(filePath) {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value ?? '';
}

/**
 * @param {string} filePath
 * @param {string} fileName
 * @param {string} extension
 * @param {string} content
 * @param {number} maxPreviewCharacters
 * @returns {{ filePath: string, fileName: string, extension: string, content: string, preview: string, truncated: boolean }}
 */
function buildResult(filePath, fileName, extension, content, maxPreviewCharacters) {
  const normalized = content.replace(/\s+/g, ' ').trim();
  const truncated = normalized.length > maxPreviewCharacters;

  return {
    filePath,
    fileName,
    extension,
    content: normalized,
    preview: truncated ? `${normalized.slice(0, maxPreviewCharacters)}...` : normalized,
    truncated,
  };
}

module.exports = {
  readDocumentContent,
  readDocuments,
};
