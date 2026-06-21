const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_DRIVE_SCAN_CONFIG = {
  documentExtensions: ['.pdf', '.doc', '.docx', '.txt', '.md', '.rtf', '.odt', '.csv'],
  maxDocumentsToList: 200,
  maxDocumentsToRead: 10,
  maxPreviewCharacters: 1000,
  skipDirectories: [
    '$RECYCLE.BIN',
    'System Volume Information',
    'Windows',
    'Program Files',
    'Program Files (x86)',
    'node_modules',
    '.git',
    'AppData',
  ],
};

/**
 * Loads drive scan settings from config/drive-scan.json.
 * @returns {typeof DEFAULT_DRIVE_SCAN_CONFIG}
 */
function loadDriveScanConfig() {
  const configPath = path.join(__dirname, '..', 'config', 'drive-scan.json');

  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    return { ...DEFAULT_DRIVE_SCAN_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DRIVE_SCAN_CONFIG;
  }
}

/**
 * Normalizes user input like "c", "C", or "C:" into a Windows drive root.
 * @param {string} input
 * @returns {{ driveLetter: string, rootPath: string }}
 */
function normalizeDriveInput(input) {
  const trimmed = input.trim();

  if (process.platform === 'win32') {
    const match = trimmed.toUpperCase().match(/^([A-Z]):?$/);
    if (!match) {
      throw new Error('Invalid drive name. Use a letter like C or D.');
    }

    const driveLetter = match[1];
    return {
      driveLetter,
      rootPath: `${driveLetter}:\\`,
    };
  }

  const rootPath = path.resolve(trimmed);
  return {
    driveLetter: path.basename(rootPath) || rootPath,
    rootPath,
  };
}

module.exports = {
  DEFAULT_DRIVE_SCAN_CONFIG,
  loadDriveScanConfig,
  normalizeDriveInput,
};
