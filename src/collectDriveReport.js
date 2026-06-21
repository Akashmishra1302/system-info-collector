const { getDriveInfo } = require('./getDriveInfo');
const { scanDocuments } = require('./scanDocuments');
const { readDocuments } = require('./readDocumentContent');
const { normalizeDriveInput, loadDriveScanConfig } = require('./loadDriveConfig');
const { getUserLocation } = require('./getUserLocation');

/**
 * Collects drive details, document listings, and optional document content.
 * @param {string} driveInput
 * @param {{ readDocuments?: boolean, onScanProgress?: (count: number) => void }} [options]
 * @returns {Promise<object>}
 */
async function collectDriveReport(driveInput, options = {}) {
  const { driveLetter, rootPath } = normalizeDriveInput(driveInput);

  console.log(`\nCollecting drive information for ${driveLetter}: ...`);
  console.log('Looking up system location...');
  const [drive, location] = await Promise.all([
    getDriveInfo(driveInput),
    getUserLocation(),
  ]);

  console.log(`Scanning ${rootPath} for PDF and document files...`);
  const documentScan = await scanDocuments(rootPath, {
    onProgress: options.onScanProgress,
  });

  let documentContents = [];

  if (options.readDocuments && documentScan.documents.length > 0) {
    const { maxDocumentsToRead } = loadDriveScanConfig();
    console.log(`Reading content from up to ${maxDocumentsToRead} document(s)...`);
    documentContents = await readDocuments(documentScan.documents);
  }

  return {
    collectedAt: new Date().toISOString(),
    location,
    drive,
    documentScan,
    documentContents,
  };
}

module.exports = {
  collectDriveReport,
};
