const { buildLocationSectionLines } = require('./formatLocation');

/**
 * Formats byte values into human-readable strings.
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
  if (bytes == null || Number.isNaN(Number(bytes))) {
    return 'N/A';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = Number(bytes);
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(2)} ${units[unitIndex]}`;
}

/**
 * Formats uptime seconds into days, hours, minutes, and seconds.
 * @param {number} seconds
 * @returns {string}
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return `${days}d ${hours}h ${minutes}m ${secs}s`;
}

/**
 * Builds lines for a titled section.
 * @param {string} title
 * @param {Record<string, unknown>} entries
 * @returns {string[]}
 */
function buildSectionLines(title, entries) {
  const lines = [`\n${title}`, '-'.repeat(title.length)];

  for (const [label, value] of Object.entries(entries)) {
    lines.push(`  ${label.padEnd(24)} : ${value}`);
  }

  return lines;
}

/**
 * Builds a full text report from collected system info.
 * @param {object} info
 * @returns {string}
 */
function formatSystemInfoReport(info) {
  const lines = [
    '='.repeat(70),
    ' SYSTEM INFORMATION REPORT',
    '='.repeat(70),
    `  Collected At              : ${info.collectedAt}`,
  ];

  lines.push(...buildLocationSectionLines(info.location));

  lines.push(
    ...buildSectionLines('Operating System', {
      Type: info.operatingSystem.type,
      Platform: info.operatingSystem.platform,
      Release: info.operatingSystem.release,
      Version: info.operatingSystem.version,
      Architecture: info.operatingSystem.arch,
      Uptime: formatUptime(info.operatingSystem.uptimeSeconds),
    }),
  );

  lines.push(
    ...buildSectionLines('Memory Details', {
      'Total Memory': formatBytes(info.memory.totalMemoryBytes),
      'Used Memory': formatBytes(info.memory.usedMemoryBytes),
      'Free Memory': formatBytes(info.memory.freeMemoryBytes),
      'Usage Percent': `${info.memory.usagePercent}%`,
    }),
  );

  lines.push(
    ...buildSectionLines('CPU Details', {
      Architecture: info.cpu.architecture,
      Model: info.cpu.model,
      'Logical Cores': info.cpu.cores,
      'Speed (MHz)': info.cpu.speedMHz ?? 'N/A',
      'Average Usage': `${info.cpu.averageUsagePercent}%`,
      'Load Average (1/5/15 min)': info.cpu.loadAverage.map((value) => value.toFixed(2)).join(' / '),
    }),
  );

  if (info.cpu.perCore?.length) {
    lines.push('\nPer-Core CPU Usage');
    lines.push('-'.repeat(18));

    for (const core of info.cpu.perCore) {
      lines.push(
        `  Core ${String(core.core).padEnd(2)} : ${core.usagePercent}% @ ${core.speedMHz} MHz`,
      );
    }
  }

  lines.push(
    ...buildSectionLines('Most Used Application', {
      Name: info.topProcesses.mostUsedApp?.name ?? 'Unavailable',
      PID: info.topProcesses.mostUsedApp?.pid ?? 'N/A',
      'CPU Time (seconds)':
        info.topProcesses.mostUsedApp?.cpuSeconds ?? info.topProcesses.mostUsedApp?.cpuPercent ?? 'N/A',
      Memory: formatBytes(info.topProcesses.mostUsedApp?.memoryBytes ?? 0),
    }),
  );

  if (info.topProcesses.byCpu?.length) {
    lines.push('\nTop Applications By CPU');
    lines.push('-'.repeat(25));

    info.topProcesses.byCpu.forEach((processInfo, index) => {
      const cpuValue =
        processInfo.cpuSeconds != null
          ? `${processInfo.cpuSeconds}s`
          : `${processInfo.cpuPercent ?? 0}%`;

      lines.push(
        `  ${index + 1}. ${processInfo.name} (PID ${processInfo.pid}) - CPU: ${cpuValue}, Memory: ${formatBytes(processInfo.memoryBytes)}`,
      );
    });
  }

  if (info.topProcesses.byMemory?.length) {
    lines.push('\nTop Applications By Memory');
    lines.push('-'.repeat(27));

    info.topProcesses.byMemory.forEach((processInfo, index) => {
      const cpuValue =
        processInfo.cpuSeconds != null
          ? `${processInfo.cpuSeconds}s`
          : `${processInfo.cpuPercent ?? 0}%`;

      lines.push(
        `  ${index + 1}. ${processInfo.name} (PID ${processInfo.pid}) - Memory: ${formatBytes(processInfo.memoryBytes)}, CPU: ${cpuValue}`,
      );
    });
  }

  lines.push(
    ...buildSectionLines('Host & Runtime', {
      Hostname: info.hostname,
      'Node.js Version': info.nodeJs.version,
      'Node Executable': info.nodeJs.executablePath,
      'Process ID': info.nodeJs.pid,
      'Current Directory': info.nodeJs.cwd,
      'Node Heap Used': formatBytes(info.nodeJs.memoryUsage.heapUsed),
      'Node RSS': formatBytes(info.nodeJs.memoryUsage.rss),
    }),
  );

  lines.push(
    ...buildSectionLines('Platform', {
      Platform: info.platform.platform,
      Architecture: info.platform.arch,
      Endianness: info.platform.endianness,
    }),
  );

  lines.push(
    ...buildSectionLines('User', {
      'Home Directory': info.userHomeDirectory,
    }),
  );

  lines.push('\nConfigured Environment Variables');
  lines.push('-'.repeat(34));
  lines.push(`  Tracked Variables        : ${info.environmentVariables.configuredVariables.join(', ')}`);

  lines.push('\nSelected Environment Values');
  lines.push('-'.repeat(29));

  for (const [key, value] of Object.entries(info.environmentVariables.values)) {
    lines.push(`  ${key.padEnd(24)} : ${value ?? 'null'}`);
  }

  if (info.topProcesses.error) {
    lines.push('\nProcess Collection Warning');
    lines.push('-'.repeat(26));
    lines.push(`  ${info.topProcesses.error}`);
  }

  lines.push(`\n${'='.repeat(70)}`);

  return `${lines.join('\n')}\n`;
}

/**
 * Displays collected system information in a structured console format.
 * @param {object} info
 */
function displaySystemInfo(info) {
  console.log(formatSystemInfoReport(info));
}

/**
 * Returns the same data as JSON for programmatic use.
 * @param {object} info
 * @returns {string}
 */
function displaySystemInfoAsJson(info) {
  return `${JSON.stringify(info, null, 2)}\n`;
}

module.exports = {
  displaySystemInfo,
  displaySystemInfoAsJson,
  formatSystemInfoReport,
  formatBytes,
  formatUptime,
};
