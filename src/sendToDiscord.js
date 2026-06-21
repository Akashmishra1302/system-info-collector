const { formatBytes } = require('./displayInfo');
const { formatLocationSummary } = require('./formatLocation');

/**
 * Builds a short Discord message with key report highlights.
 * @param {'system' | 'drive'} reportType
 * @param {object} report
 * @param {string} [channelName]
 * @returns {string}
 */
function buildDiscordSummary(reportType, report, channelName) {
  const channelLine = channelName ? `\nChannel: **${channelName}**` : '';
  const collectedAt = report.collectedAt ?? new Date().toISOString();
  const locationLine = formatLocationSummary(report.location);

  if (reportType === 'drive') {
    const drive = report.drive;
    return [
      '**Drive Information Report**',
      channelLine,
      `Collected: ${collectedAt}`,
      locationLine,
      `Drive: **${drive.driveLetter}** (${drive.label || 'No label'})`,
      `Space: ${formatBytes(drive.usedBytes)} used / ${formatBytes(drive.totalBytes)} total (${drive.usagePercent}%)`,
      `Documents found: ${report.documentScan.totalFound}`,
      '',
      'Full report is attached below.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    '**System Information Report**',
    channelLine,
    `Collected: ${collectedAt}`,
    locationLine,
    `Hostname: **${report.hostname}**`,
    `OS: ${report.operatingSystem.type} ${report.operatingSystem.release} (${report.operatingSystem.arch})`,
    `CPU: ${report.cpu.model} — ${report.cpu.averageUsagePercent}% avg usage`,
    `Memory: ${formatBytes(report.memory.usedMemoryBytes)} / ${formatBytes(report.memory.totalMemoryBytes)} (${report.memory.usagePercent}%)`,
    `Top app: ${report.topProcesses.mostUsedApp?.name ?? 'Unavailable'}`,
    '',
    'Full report is attached below.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Sends a report to Discord using a webhook with a text file attachment.
 * @param {object} options
 * @param {string} options.webhookUrl
 * @param {string} [options.username]
 * @param {string} [options.channelName]
 * @param {'system' | 'drive'} options.reportType
 * @param {object} options.report
 * @param {string} options.reportText
 * @param {string} options.fileName
 * @returns {Promise<{ sent: boolean }>}
 */
async function sendReportToDiscord(options) {
  const {
    webhookUrl,
    username,
    channelName,
    reportType,
    report,
    reportText,
    fileName,
  } = options;

  const summary = buildDiscordSummary(reportType, report, channelName);
  const response = await fetch(webhookUrl, {
    method: 'POST',
    body: createReportFormData({
      username,
      content: summary,
      reportText,
      fileName,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Discord webhook failed (${response.status}): ${errorText}`);
  }

  return { sent: true };
}

/**
 * Builds multipart form data for a Discord webhook message with a text attachment.
 * @param {{ username?: string, content: string, reportText: string, fileName: string }} payload
 * @returns {FormData}
 */
function createReportFormData(payload) {
  const form = new FormData();
  form.append(
    'payload_json',
    JSON.stringify({
      username: payload.username,
      content: payload.content,
    }),
  );
  form.append(
    'files[0]',
    new Blob([payload.reportText], { type: 'text/plain' }),
    payload.fileName,
  );
  return form;
}

module.exports = {
  buildDiscordSummary,
  sendReportToDiscord,
};
