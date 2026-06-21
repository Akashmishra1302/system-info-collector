const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { collectSystemInfo } = require('./src/collectSystemInfo');
const { collectDriveReport } = require('./src/collectDriveReport');
const {
  displaySystemInfo,
  displaySystemInfoAsJson,
} = require('./src/displayInfo');
const {
  displayDriveReport,
  displayDriveReportAsJson,
  formatDriveReport,
} = require('./src/displayDriveInfo');
const { saveReport, saveDriveReport } = require('./src/saveReport');
const { loadDiscordConfig, isDiscordConfigured } = require('./src/loadDiscordConfig');
const { sendReportToDiscord } = require('./src/sendToDiscord');
const { formatSystemInfoReport } = require('./src/displayInfo');
const { startUiServer } = require('./server');
const { loadAppConfig } = require('./src/loadAppConfig');
const { openBrowser } = require('./src/openBrowser');

/**
 * Parses CLI flags for system and drive modes.
 * @returns {object}
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    json: false,
    save: false,
    topCount: 10,
    drive: null,
    drivePrompt: false,
    readDocuments: false,
    discord: true,
    ui: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === '--json') {
      options.json = true;
      continue;
    }

    if (arg === '--save') {
      options.save = true;
      continue;
    }

    if (arg === '--read-docs' || arg === '--read-documents') {
      options.readDocuments = true;
      continue;
    }

    if (arg === '--drive-prompt' || arg === '--interactive-drive') {
      options.drivePrompt = true;
      continue;
    }

    if (arg === '--no-discord') {
      options.discord = false;
      continue;
    }

    if (arg === '--ui' || arg === '--web') {
      options.ui = true;
      continue;
    }

    if (arg === '--output' || arg === '-o') {
      options.save = true;
      options.textPath = path.resolve(args[index + 1]);
      index += 1;
      continue;
    }

    if (arg === '--top') {
      options.topCount = Number(args[index + 1]) || 10;
      index += 1;
      continue;
    }

    if (arg === '--drive' || arg === '-d') {
      options.drive = args[index + 1];
      index += 1;
      continue;
    }

    if (/^[a-zA-Z]:?$/.test(arg) && !options.drive) {
      options.drive = arg;
    }
  }

  return options;
}

/**
 * Prompts the user to enter a drive letter.
 * @returns {Promise<string>}
 */
function promptForDrive() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question('\nEnter drive letter (example: C or D): ', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Prints usage help when no valid mode is selected.
 */
function printHelp() {
  console.log(`
System Info Collector

Web UI (collect info, send Discord, open Twitter):
  node index.js --ui
  npm run ui

System report:
  node index.js --save

Drive report:
  node index.js --drive C
  node index.js --drive D --read-docs --save
  node index.js --drive-prompt

Useful flags:
  --drive, -d         Drive letter to inspect (example: C or D)
  --drive-prompt      Type the drive name when prompted
  --read-docs         Read PDF and document text content
  --save              Save report to output/ folder
  --json              Print JSON output
  --output, -o        Custom output file path
  --no-discord        Skip sending the report to Discord
  --ui, --web         Open the web UI in your browser
`);
}

/**
 * Starts the browser UI server.
 */
async function runWebUi() {
  const appConfig = loadAppConfig();
  const { url } = await startUiServer(appConfig.uiPort);

  console.log(`\nWeb UI running at ${url}`);
  console.log('The page will collect system info, send it to Discord, then open Twitter.\n');

  if (appConfig.autoOpenBrowser) {
    openBrowser(url);
  } else {
    console.log(`Open this link in your browser: ${url}`);
  }
}

/**
 * Sends a collected report to the configured Discord channel.
 * @param {'system' | 'drive'} reportType
 * @param {object} report
 * @param {string} reportText
 * @param {string} fileName
 */
async function deliverReportToDiscord(reportType, report, reportText, fileName) {
  const discordConfig = loadDiscordConfig();

  if (!isDiscordConfigured(discordConfig)) {
    console.log('\nDiscord: skipped (set config/discord.json webhookUrl to enable).');
    return;
  }

  try {
    await sendReportToDiscord({
      webhookUrl: discordConfig.webhookUrl,
      username: discordConfig.username,
      channelName: discordConfig.channelName,
      reportType,
      report,
      reportText,
      fileName,
    });

    const channelLabel = discordConfig.channelName
      ? `#${discordConfig.channelName}`
      : 'configured Discord channel';
    console.log(`\nDiscord: report sent to ${channelLabel}.`);
  } catch (error) {
    console.error('\nDiscord: failed to send report.');
    console.error(error.message);
  }
}

async function runSystemReport(options) {
  const info = await collectSystemInfo({ topCount: options.topCount });

  if (options.json) {
    console.log(displaySystemInfoAsJson(info));
  } else {
    displaySystemInfo(info);
  }

  if (options.save) {
    const savedFiles = saveReport(info, {
      textPath: options.textPath,
      jsonPath: options.textPath
        ? `${options.textPath.replace(/\.(txt|json)$/i, '')}.json`
        : undefined,
    });

    console.log('\nSaved report files:');
    if (savedFiles.textPath) {
      console.log(`  Text : ${savedFiles.textPath}`);
    }
    if (savedFiles.jsonPath) {
      console.log(`  JSON : ${savedFiles.jsonPath}`);
    }
  }

  if (options.discord) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await deliverReportToDiscord(
      'system',
      info,
      formatSystemInfoReport(info),
      `system-info-${timestamp}.txt`,
    );
  }
}

async function runDriveReport(options) {
  let driveInput = options.drive;

  if (options.drivePrompt || !driveInput) {
    driveInput = await promptForDrive();
  }

  if (!driveInput) {
    throw new Error('No drive letter was provided.');
  }

  const report = await collectDriveReport(driveInput, {
    readDocuments: options.readDocuments,
    onScanProgress: (count) => {
      process.stdout.write(`\rDocuments found so far: ${count}`);
    },
  });

  process.stdout.write('\n');

  if (options.json) {
    console.log(displayDriveReportAsJson(report));
  } else {
    displayDriveReport(report);
  }

  if (options.save) {
    const driveName = report.drive.driveLetter.replace(':', '');
    const savedFiles = saveDriveReport(report, {
      textPath: options.textPath,
      driveName,
    });

    console.log('\nSaved drive report files:');
    if (savedFiles.textPath) {
      console.log(`  Text : ${savedFiles.textPath}`);
    }
    if (savedFiles.jsonPath) {
      console.log(`  JSON : ${savedFiles.jsonPath}`);
    }
  }

  if (options.discord) {
    const driveName = report.drive.driveLetter.replace(':', '');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await deliverReportToDiscord(
      'drive',
      report,
      formatDriveReport(report),
      `drive-${driveName}-info-${timestamp}.txt`,
    );
  }
}

async function main() {
  const options = parseArgs();

  if (options.ui) {
    return runWebUi();
  }

  const isDriveMode = Boolean(options.drive || options.drivePrompt);

  if (process.argv.slice(2).length === 0) {
    printHelp();
    return runSystemReport(options);
  }

  if (isDriveMode) {
    return runDriveReport(options);
  }

  return runSystemReport(options);
}

main().catch((error) => {
  console.error('\nFailed to run system info collector.');
  console.error(error.message);
  process.exitCode = 1;
});
