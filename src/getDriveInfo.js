const { execFile } = require('node:child_process');
const fs = require('node:fs');
const { promisify } = require('node:util');
const { normalizeDriveInput } = require('./loadDriveConfig');

const execFileAsync = promisify(execFile);

/**
 * Collects detailed information about a drive.
 * @param {string} driveInput
 * @returns {Promise<object>}
 */
async function getDriveInfo(driveInput) {
  const { driveLetter, rootPath } = normalizeDriveInput(driveInput);

  if (!fs.existsSync(rootPath)) {
    throw new Error(`Drive ${driveLetter}: was not found on this system.`);
  }

  if (process.platform === 'win32') {
    return getDriveInfoWindows(driveLetter, rootPath);
  }

  return getDriveInfoUnix(driveLetter, rootPath);
}

/**
 * @param {string} driveLetter
 * @param {string} rootPath
 * @returns {Promise<object>}
 */
async function getDriveInfoWindows(driveLetter, rootPath) {
  const deviceId = `${driveLetter}:`;
  const script = `
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='${deviceId}'"
if (-not $disk) { throw "Drive not found" }
$total = [int64]$disk.Size
$free = [int64]$disk.FreeSpace
$used = $total - $free
$usage = if ($total -gt 0) { [math]::Round(($used / $total) * 100, 2) } else { 0 }
[ordered]@{
  driveLetter = '${deviceId}'
  rootPath = '${rootPath.replace(/\\/g, '\\\\')}'
  label = $disk.VolumeName
  fileSystem = $disk.FileSystem
  driveType = $disk.DriveType
  totalBytes = $total
  freeBytes = $free
  usedBytes = $used
  usagePercent = $usage
  serialNumber = $disk.VolumeSerialNumber
} | ConvertTo-Json -Compress
`.trim();

  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', script],
    { maxBuffer: 2 * 1024 * 1024 },
  );

  const parsed = JSON.parse(stdout.trim());
  const totalBytes = Number(parsed.totalBytes ?? 0);
  const freeBytes = Number(parsed.freeBytes ?? 0);
  const usedBytes = Number(parsed.usedBytes ?? 0);

  return {
    driveLetter: parsed.driveLetter ?? deviceId,
    rootPath: parsed.rootPath ?? rootPath,
    label: parsed.label || 'Local Disk',
    fileSystem: parsed.fileSystem ?? 'Unknown',
    driveType: mapWindowsDriveType(parsed.driveType),
    healthStatus: 'Unknown',
    totalBytes,
    freeBytes,
    usedBytes,
    usagePercent:
      parsed.usagePercent != null
        ? Number(parsed.usagePercent)
        : totalBytes > 0
          ? Number(((usedBytes / totalBytes) * 100).toFixed(2))
          : 0,
    partitionStyle: null,
    isBootVolume: driveLetter.toUpperCase() === 'C',
    isSystemVolume: driveLetter.toUpperCase() === 'C',
    serialNumber: parsed.serialNumber ?? null,
  };
}

/**
 * @param {string} driveLetter
 * @param {string} rootPath
 * @returns {Promise<object>}
 */
async function getDriveInfoUnix(driveLetter, rootPath) {
  const stats = fs.statfsSync(rootPath);
  const totalBytes = stats.bsize * stats.blocks;
  const freeBytes = stats.bsize * stats.bfree;
  const usedBytes = totalBytes - freeBytes;

  return {
    driveLetter,
    rootPath,
    label: driveLetter,
    fileSystem: 'Unknown',
    driveType: 'Fixed',
    healthStatus: 'Unknown',
    totalBytes,
    freeBytes,
    usedBytes,
    usagePercent: totalBytes > 0 ? Number(((usedBytes / totalBytes) * 100).toFixed(2)) : 0,
    partitionStyle: null,
    isBootVolume: false,
    isSystemVolume: false,
    serialNumber: null,
  };
}

/**
 * @param {number|string} driveType
 * @returns {string}
 */
function mapWindowsDriveType(driveType) {
  const types = {
    0: 'Unknown',
    1: 'No Root Directory',
    2: 'Removable',
    3: 'Fixed',
    4: 'Network',
    5: 'CD/DVD',
    6: 'RAM Disk',
  };

  return types[Number(driveType)] ?? String(driveType);
}

module.exports = {
  getDriveInfo,
};
