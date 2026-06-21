const { formatBytes } = require('./displayInfo');
const { buildLocationSectionLines } = require('./formatLocation');

/**
 * Builds lines for a titled section.
 * @param {string} title
 * @param {Record<string, unknown>} entries
 * @returns {string[]}
 */
function buildSectionLines(title, entries) {
  const lines = [`\n${title}`, '-'.repeat(title.length)];

  for (const [label, value] of Object.entries(entries)) {
    lines.push(`  ${String(label).padEnd(24)} : ${value}`);
  }

  return lines;
}

/**
 * Formats a drive report as readable text.
 * @param {object} report
 * @returns {string}
 */
function formatDriveReport(report) {
  const lines = [
    '='.repeat(70),
    ' DRIVE INFORMATION REPORT',
    '='.repeat(70),
    `  Collected At              : ${report.collectedAt}`,
  ];

  lines.push(...buildLocationSectionLines(report.location));

  lines.push(
    ...buildSectionLines('Drive Details', {
      'Drive Letter': report.drive.driveLetter,
      'Root Path': report.drive.rootPath,
      Label: report.drive.label,
      'File System': report.drive.fileSystem,
      'Drive Type': report.drive.driveType,
      'Health Status': report.drive.healthStatus,
      'Total Size': formatBytes(report.drive.totalBytes),
      'Used Space': formatBytes(report.drive.usedBytes),
      'Free Space': formatBytes(report.drive.freeBytes),
      'Usage Percent': `${report.drive.usagePercent}%`,
      'Boot Volume': report.drive.isBootVolume ? 'Yes' : 'No',
      'System Volume': report.drive.isSystemVolume ? 'Yes' : 'No',
      'Serial Number': report.drive.serialNumber ?? 'N/A',
    }),
  );

  lines.push(
    ...buildSectionLines('Document Scan Summary', {
      'Scan Root': report.documentScan.rootPath,
      'Directories Scanned': report.documentScan.scannedDirectories,
      'Files Scanned': report.documentScan.scannedFiles,
      'Documents Found': report.documentScan.totalFound,
      'Listing Limit': report.documentScan.maxDocumentsToList,
      'Limit Reached': report.documentScan.limitReached ? 'Yes' : 'No',
    }),
  );

  if (Object.keys(report.documentScan.summaryByExtension).length > 0) {
    lines.push('\nDocuments By Type');
    lines.push('-'.repeat(17));

    for (const [extension, count] of Object.entries(report.documentScan.summaryByExtension)) {
      lines.push(`  ${extension.padEnd(24)} : ${count}`);
    }
  }

  if (report.documentScan.documents.length > 0) {
    lines.push('\nFound Documents');
    lines.push('-'.repeat(15));

    report.documentScan.documents.forEach((document, index) => {
      lines.push(
        `  ${index + 1}. ${document.name}`,
      );
      lines.push(`     Path     : ${document.path}`);
      lines.push(`     Size     : ${formatBytes(document.sizeBytes)}`);
      lines.push(`     Modified : ${document.modifiedAt}`);
    });
  } else {
    lines.push('\nFound Documents');
    lines.push('-'.repeat(15));
    lines.push('  No PDF or document files were found within the scan limits.');
  }

  if (report.documentContents.length > 0) {
    lines.push('\nDocument Content Preview');
    lines.push('-'.repeat(24));

    report.documentContents.forEach((document, index) => {
      lines.push(`\n  [${index + 1}] ${document.fileName}`);
      lines.push(`      Path : ${document.filePath}`);

      if (document.error) {
        lines.push(`      Error: ${document.error}`);
        return;
      }

      lines.push(`      Preview:`);
      lines.push(`      ${document.preview || '(empty document)'}`);

      if (document.truncated) {
        lines.push('      (preview truncated)');
      }
    });
  }

  if (report.documentScan.errors.length > 0) {
    lines.push('\nScan Warnings');
    lines.push('-'.repeat(14));

    report.documentScan.errors.forEach((entry) => {
      lines.push(`  ${entry.path}`);
      lines.push(`    ${entry.message}`);
    });
  }

  lines.push(`\n${'='.repeat(70)}`);

  return `${lines.join('\n')}\n`;
}

/**
 * @param {object} report
 */
function displayDriveReport(report) {
  console.log(formatDriveReport(report));
}

/**
 * @param {object} report
 * @returns {string}
 */
function displayDriveReportAsJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

module.exports = {
  displayDriveReport,
  displayDriveReportAsJson,
  formatDriveReport,
};
