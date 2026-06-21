const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_ENV_VARS = [
  'PATH',
  'HOME',
  'USERPROFILE',
  'USERNAME',
  'USER',
  'SHELL',
  'LANG',
  'NODE_ENV',
  'TEMP',
  'TMP',
];

/**
 * Loads environment variable names from config/env-vars.json.
 * Falls back to defaults if the file is missing or invalid.
 * @returns {string[]}
 */
function loadEnvVarConfig() {
  const configPath = path.join(__dirname, '..', 'config', 'env-vars.json');

  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(raw);

    if (!Array.isArray(config.variables) || config.variables.length === 0) {
      return DEFAULT_ENV_VARS;
    }

    return config.variables.filter((name) => typeof name === 'string' && name.length > 0);
  } catch {
    return DEFAULT_ENV_VARS;
  }
}

module.exports = {
  DEFAULT_ENV_VARS,
  loadEnvVarConfig,
};
