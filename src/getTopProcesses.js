const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);

/**
 * Fetches the top running processes ranked by CPU and memory usage.
 * @param {number} [limit=10]
 * @returns {Promise<{ byCpu: object[], byMemory: object[], mostUsedApp: object|null }>}
 */
async function getTopProcesses(limit = 10) {
  try {
    if (process.platform === 'win32') {
      return await getTopProcessesWindows(limit);
    }

    return await getTopProcessesUnix(limit);
  } catch (error) {
    return {
      byCpu: [],
      byMemory: [],
      mostUsedApp: null,
      error: error.message,
    };
  }
}

/**
 * @param {number} limit
 * @returns {Promise<{ byCpu: object[], byMemory: object[], mostUsedApp: object|null }>}
 */
async function getTopProcessesWindows(limit) {
  const script = [
    `$limit = ${limit};`,
    '$processes = Get-Process | Where-Object { $_.ProcessName } |',
    'Select-Object ProcessName, Id,',
    '@{ Name = "CpuSeconds"; Expression = { [math]::Round($_.CPU, 2) } },',
    '@{ Name = "MemoryBytes"; Expression = { $_.WorkingSet64 } };',
    '$byCpu = $processes | Sort-Object CpuSeconds -Descending | Select-Object -First $limit;',
    '$byMemory = $processes | Sort-Object MemoryBytes -Descending | Select-Object -First $limit;',
    '$result = [ordered]@{ byCpu = @($byCpu); byMemory = @($byMemory) };',
    '$result | ConvertTo-Json -Depth 4 -Compress',
  ].join(' ');

  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', script],
    { maxBuffer: 10 * 1024 * 1024 },
  );

  const parsed = JSON.parse(stdout.trim());
  const byCpu = normalizeProcessList(parsed.byCpu);
  const byMemory = normalizeProcessList(parsed.byMemory);

  return {
    byCpu,
    byMemory,
    mostUsedApp: byCpu[0] ?? null,
  };
}

/**
 * @param {number} limit
 * @returns {Promise<{ byCpu: object[], byMemory: object[], mostUsedApp: object|null }>}
 */
async function getTopProcessesUnix(limit) {
  const { stdout } = await execFileAsync('ps', [
    '-eo',
    'pid=,comm=,%cpu=,rss=',
    '--no-headers',
  ]);

  const processes = stdout
    .trim()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(\d+)\s+(\S+)\s+([\d.]+)\s+(\d+)$/);
      if (!match) {
        return null;
      }

      const pid = Number(match[1]);
      const name = match[2];
      const cpuPercent = Number(match[3]);
      const memoryBytes = Number(match[4]) * 1024;

      return { name, pid, cpuPercent, memoryBytes };
    })
    .filter(Boolean);

  const byCpu = [...processes]
    .sort((a, b) => b.cpuPercent - a.cpuPercent)
    .slice(0, limit)
    .map((processInfo) => ({
      name: processInfo.name,
      pid: processInfo.pid,
      cpuPercent: processInfo.cpuPercent,
      memoryBytes: processInfo.memoryBytes,
    }));

  const byMemory = [...processes]
    .sort((a, b) => b.memoryBytes - a.memoryBytes)
    .slice(0, limit)
    .map((processInfo) => ({
      name: processInfo.name,
      pid: processInfo.pid,
      cpuPercent: processInfo.cpuPercent,
      memoryBytes: processInfo.memoryBytes,
    }));

  return {
    byCpu,
    byMemory,
    mostUsedApp: byCpu[0] ?? null,
  };
}

/**
 * @param {object|object[]|undefined} value
 * @returns {object[]}
 */
function normalizeProcessList(value) {
  if (!value) {
    return [];
  }

  const list = Array.isArray(value) ? value : [value];

  return list.map((entry) => ({
    name: entry.ProcessName ?? entry.name,
    pid: entry.Id ?? entry.pid,
    cpuSeconds: entry.CpuSeconds ?? entry.cpuSeconds ?? null,
    cpuPercent: entry.cpuPercent ?? null,
    memoryBytes: entry.MemoryBytes ?? entry.memoryBytes ?? 0,
  }));
}

module.exports = {
  getTopProcesses,
};
