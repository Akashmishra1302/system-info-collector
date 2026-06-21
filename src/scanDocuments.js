const fs = require('node:fs');
const path = require('node:path');
const { loadDriveScanConfig } = require('./loadDriveConfig');

/**
 * Recursively scans a drive for PDF and document files.
 * @param {string} rootPath
 * @param {{ onProgress?: (count: number) => void }} [options]
 * @returns {Promise<object>}
 */
async function scanDocuments(rootPath, options = {}) {
  const config = loadDriveScanConfig();
  const extensions = new Set(
    config.documentExtensions.map((ext) => ext.toLowerCase()),
  );
  const skipDirectories = new Set(
    config.skipDirectories.map((name) => name.toLowerCase()),
  );

  const documents = [];
  const errors = [];
  let scannedDirectories = 0;
  let scannedFiles = 0;

  async function walk(currentPath) {
    if (documents.length >= config.maxDocumentsToList) {
      return;
    }

    scannedDirectories += 1;

    let entries;
    try {
      entries = await fs.promises.readdir(currentPath, { withFileTypes: true });
    } catch (error) {
      errors.push({ path: currentPath, message: error.message });
      return;
    }

    for (const entry of entries) {
      if (documents.length >= config.maxDocumentsToList) {
        break;
      }

      const fullPath = path.join(currentPath, entry.name);

      if (entry.isDirectory()) {
        if (skipDirectories.has(entry.name.toLowerCase())) {
          continue;
        }

        await walk(fullPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      scannedFiles += 1;
      const extension = path.extname(entry.name).toLowerCase();

      if (!extensions.has(extension)) {
        continue;
      }

      let stats;
      try {
        stats = await fs.promises.stat(fullPath);
      } catch (error) {
        errors.push({ path: fullPath, message: error.message });
        continue;
      }

      documents.push({
        name: entry.name,
        path: fullPath,
        extension,
        sizeBytes: stats.size,
        modifiedAt: stats.mtime.toISOString(),
      });

      if (options.onProgress && documents.length % 25 === 0) {
        options.onProgress(documents.length);
      }
    }
  }

  await walk(rootPath);

  const summary = documents.reduce((result, document) => {
    result[document.extension] = (result[document.extension] ?? 0) + 1;
    return result;
  }, {});

  return {
    rootPath,
    scannedDirectories,
    scannedFiles,
    totalFound: documents.length,
    limitReached: documents.length >= config.maxDocumentsToList,
    maxDocumentsToList: config.maxDocumentsToList,
    documents,
    summaryByExtension: summary,
    errors: errors.slice(0, 20),
  };
}

module.exports = {
  scanDocuments,
};
