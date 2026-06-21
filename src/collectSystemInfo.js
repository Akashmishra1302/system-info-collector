const os = require('node:os');
const { loadEnvVarConfig } = require('./loadConfig');
const { getTopProcesses } = require('./getTopProcesses');
const { getUserLocation } = require('./getUserLocation');

/**
 * Builds detailed CPU statistics from os.cpus().
 * @returns {object}
 */
function collectCpuDetails() {
  const cpus = os.cpus();

  const cores = cpus.map((cpu, index) => {
    const total = Object.values(cpu.times).reduce((sum, value) => sum + value, 0);
    const idle = cpu.times.idle;
    const usagePercent = total > 0 ? Number((((total - idle) / total) * 100).toFixed(2)) : 0;

    return {
      core: index + 1,
      model: cpu.model,
      speedMHz: cpu.speed,
      usagePercent,
      times: cpu.times,
    };
  });

  const averageUsage =
    cores.length > 0
      ? Number((cores.reduce((sum, core) => sum + core.usagePercent, 0) / cores.length).toFixed(2))
      : 0;

  return {
    architecture: os.arch(),
    model: cpus[0]?.model ?? 'Unknown',
    cores: cpus.length,
    speedMHz: cpus[0]?.speed ?? null,
    averageUsagePercent: averageUsage,
    loadAverage: os.loadavg(),
    perCore: cores,
  };
}

/**
 * Builds detailed memory statistics.
 * @returns {object}
 */
function collectMemoryDetails() {
  const totalMemoryBytes = os.totalmem();
  const freeMemoryBytes = os.freemem();
  const usedMemoryBytes = totalMemoryBytes - freeMemoryBytes;
  const usagePercent =
    totalMemoryBytes > 0
      ? Number(((usedMemoryBytes / totalMemoryBytes) * 100).toFixed(2))
      : 0;

  return {
    totalMemoryBytes,
    freeMemoryBytes,
    usedMemoryBytes,
    usagePercent,
  };
}

/**
 * Reads configured environment variables from process.env.
 * @param {string[]} envVarNames
 * @returns {Record<string, string|null>}
 */
function collectSelectedEnvVars(envVarNames) {
  return envVarNames.reduce((result, key) => {
    result[key] = process.env[key] ?? null;
    return result;
  }, {});
}

/**
 * Collects system and runtime information from Node.js built-in APIs.
 * @param {{ topCount?: number }} [options]
 * @returns {Promise<object>}
 */
async function collectSystemInfo(options = {}) {
  const topCount = options.topCount ?? 10;
  const envVarNames = loadEnvVarConfig();
  const memory = collectMemoryDetails();

  console.log('Looking up system location...');
  const [processes, location] = await Promise.all([
    getTopProcesses(topCount),
    getUserLocation(),
  ]);

  return {
    collectedAt: new Date().toISOString(),
    location,
    operatingSystem: {
      type: os.type(),
      platform: os.platform(),
      release: os.release(),
      version: os.version(),
      arch: os.arch(),
      uptimeSeconds: os.uptime(),
      ...memory,
    },
    cpu: collectCpuDetails(),
    memory,
    hostname: os.hostname(),
    nodeJs: {
      version: process.version,
      executablePath: process.execPath,
      pid: process.pid,
      cwd: process.cwd(),
      memoryUsage: process.memoryUsage(),
    },
    platform: {
      platform: process.platform,
      arch: process.arch,
      endianness: os.endianness(),
    },
    userHomeDirectory: os.homedir(),
    environmentVariables: {
      configuredVariables: envVarNames,
      values: collectSelectedEnvVars(envVarNames),
    },
    topProcesses: processes,
  };
}

module.exports = {
  collectSystemInfo,
  collectCpuDetails,
  collectMemoryDetails,
  collectSelectedEnvVars,
};
