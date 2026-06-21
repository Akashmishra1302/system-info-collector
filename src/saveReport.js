const fs = require('node:fs');
const path = require('node:path');
const {
  displaySystemInfoAsJson,
  formatSystemInfoReport,
} = require('./displayInfo');
const {
  displayDriveReportAsJson,
  formatDriveReport,
} = require('./displayDriveInfo');

/**
 * Builds default output filenames with a timestamp.
 * @param {string} [prefix]
 * @returns {{ baseName: string, textPath: string, jsonPath: string }}
 */
function buildDefaultOutputPaths(prefix = 'system-info') {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outputDir = path.join(process.cwd(), 'output');
  const baseName = `${prefix}-${timestamp}`;

  return {
    baseName,
    textPath: path.join(outputDir, `${baseName}.txt`),
    jsonPath: path.join(outputDir, `${baseName}.json`),
  };
}

/**
 * Saves the report to text and/or JSON files.
 * @param {object} info
 * @param {{ textPath?: string, jsonPath?: string, saveText?: boolean, saveJson?: boolean }} [options]
 * @returns {{ textPath?: string, jsonPath?: string }}
 */
function saveReport(info, options = {}) {
  const defaults = buildDefaultOutputPaths();
  const saveText = options.saveText ?? true;
  const saveJson = options.saveJson ?? true;
  const savedFiles = {};

  const textPath = options.textPath ?? defaults.textPath;
  const jsonPath = options.jsonPath ?? defaults.jsonPath;

  if (saveText) {
    fs.mkdirSync(path.dirname(textPath), { recursive: true });
    fs.writeFileSync(textPath, formatSystemInfoReport(info), 'utf8');
    savedFiles.textPath = textPath;
  }

  if (saveJson) {
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, displaySystemInfoAsJson(info), 'utf8');
    savedFiles.jsonPath = jsonPath;
  }

  return savedFiles;
}

/**
 * Saves a drive report to text and/or JSON files.
 * @param {object} report
 * @param {{ textPath?: string, jsonPath?: string, driveName?: string, saveText?: boolean, saveJson?: boolean }} [options]
 * @returns {{ textPath?: string, jsonPath?: string }}
 */
function saveDriveReport(report, options = {}) {
  const prefix = options.driveName ? `drive-${options.driveName}-info` : 'drive-info';
  const defaults = buildDefaultOutputPaths(prefix);
  const saveText = options.saveText ?? true;
  const saveJson = options.saveJson ?? true;
  const savedFiles = {};

  const textPath = options.textPath ?? defaults.textPath;
  const jsonPath =
    options.jsonPath ??
    (options.textPath
      ? `${options.textPath.replace(/\.(txt|json)$/i, '')}.json`
      : defaults.jsonPath);

  if (saveText) {
    fs.mkdirSync(path.dirname(textPath), { recursive: true });
    fs.writeFileSync(textPath, formatDriveReport(report), 'utf8');
    savedFiles.textPath = textPath;
  }

  if (saveJson) {
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, displayDriveReportAsJson(report), 'utf8');
    savedFiles.jsonPath = jsonPath;
  }

  return savedFiles;
}

module.exports = {
  buildDefaultOutputPaths,
  saveReport,
  saveDriveReport,
};
