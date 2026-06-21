const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_APP_CONFIG = {
  uiPort: 3847,
  autoOpenBrowser: true,
  twitterRedirectUrl: 'https://x.com',
};

/**
 * Loads web UI settings from config/app.json.
 * @returns {typeof DEFAULT_APP_CONFIG}
 */
function loadAppConfig() {
  const configPath = path.join(__dirname, '..', 'config', 'app.json');

  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    return { ...DEFAULT_APP_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_APP_CONFIG };
  }
}

module.exports = {
  DEFAULT_APP_CONFIG,
  loadAppConfig,
};
