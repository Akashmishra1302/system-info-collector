const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_DISCORD_CONFIG = {
  enabled: true,
  channelName: '',
  webhookUrl: '',
  username: 'System Info Collector',
};

/**
 * Loads Discord settings from config/discord.json and optional config/discord.local.json.
 * DISCORD_WEBHOOK_URL env var overrides webhookUrl when set.
 * @returns {typeof DEFAULT_DISCORD_CONFIG}
 */
function loadDiscordConfig() {
  const configDir = path.join(__dirname, '..', 'config');
  let config = { ...DEFAULT_DISCORD_CONFIG };

  for (const fileName of ['discord.json', 'discord.local.json']) {
    const configPath = path.join(configDir, fileName);

    try {
      const raw = fs.readFileSync(configPath, 'utf8');
      config = { ...config, ...JSON.parse(raw) };
    } catch {
      // Optional file; keep existing values.
    }
  }

  if (process.env.DISCORD_WEBHOOK_URL) {
    config.webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  }

  return config;
}

/**
 * Returns true when Discord delivery is configured and enabled.
 * @param {typeof DEFAULT_DISCORD_CONFIG} config
 * @returns {boolean}
 */
function isDiscordConfigured(config) {
  return Boolean(config.enabled && config.webhookUrl);
}

module.exports = {
  DEFAULT_DISCORD_CONFIG,
  loadDiscordConfig,
  isDiscordConfigured,
};
