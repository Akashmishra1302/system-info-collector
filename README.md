# System Info Collector

A Node.js tool that collects detailed system and drive information from a computer, saves reports to files, sends them to a Discord channel, and can open a simple web UI that redirects users to Twitter after the report is sent.

Use it to inspect a machine's hardware, running apps, drive contents, location, and environment — then share everything in one place.

---

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Quick Start (New Users)](#quick-start-new-users)
- [Web UI Mode](#web-ui-mode)
- [System Information Report](#system-information-report)
- [Drive Scan & Document Reading](#drive-scan--document-reading)
- [Discord Channel Delivery](#discord-channel-delivery)
- [User Location](#user-location)
- [Save Reports to Files](#save-reports-to-files)
- [All Commands & Flags](#all-commands--flags)
- [Configuration Files](#configuration-files)
- [Project Structure](#project-structure)
- [Example Output](#example-output)
- [Important Notes](#important-notes)
- [License](#license)

---

## Features

| Feature | Description |
|---------|-------------|
| **Web UI** | Open a browser page that collects info, sends it to Discord, then redirects to Twitter/X |
| **System report** | OS, CPU, memory, hostname, Node.js details, and platform info |
| **Top applications** | Shows the most-used app and top processes by CPU and memory |
| **Drive scanning** | Inspect any drive (C:, D:, etc.) for size, free space, and file system details |
| **Document reading** | Find and read text from PDF, DOCX, TXT, MD, and CSV files on a drive |
| **User location** | Approximate latitude/longitude, city, country, and Google Maps link |
| **Discord delivery** | Automatically posts a summary + full `.txt` report to your Discord channel |
| **Save to files** | Export readable `.txt` and structured `.json` reports to the `output/` folder |
| **Configurable** | Control env vars, drive scan limits, Discord settings, and Twitter redirect URL |

---

## Requirements

- [Node.js](https://nodejs.org/) **18 or newer**
- Internet connection (for location lookup and Discord delivery)
- Windows, Linux, or macOS

### Install

1. Download or clone this project folder.
2. Open a terminal in the project folder.
3. Run:

```bash
npm install
```

---

## Quick Start (New Users)

### Option 1 — Web UI (easiest)

This opens a page in your browser. The tool collects system info, sends it to Discord, then redirects you to Twitter.

```bash
npm start
```

Or:

```bash
node index.js --ui
```

### Option 2 — System report in the terminal

```bash
node index.js --save
```

This prints the report, saves files to `output/`, and sends to Discord (if configured).

### Option 3 — Scan a drive and read documents

```bash
npm run drive
```

You will be asked for a drive letter (example: `C`). The tool scans the drive, reads documents, saves the report, and sends it to Discord.

---

## Web UI Mode

The web UI is the recommended way for new users to run the tool.

### How to start

```bash
npm start
npm run ui
node index.js --ui
node index.js --web
```

### What happens

1. A local web server starts (default: `http://localhost:3847`)
2. Your browser opens automatically
3. The page collects system information
4. The report is sent to your configured Discord channel
5. After a short delay, you are redirected to Twitter/X

### Configure the web UI

Edit `config/app.json`:

```json
{
  "uiPort": 3847,
  "autoOpenBrowser": true,
  "twitterRedirectUrl": "https://x.com/yourusername"
}
```

| Setting | What it does |
|---------|--------------|
| `uiPort` | Port number for the local web server |
| `autoOpenBrowser` | Opens the browser automatically when the UI starts |
| `twitterRedirectUrl` | Where users go after the report is sent (Twitter profile, X home, etc.) |

If `autoOpenBrowser` is `false`, open the link shown in the terminal manually.

---

## System Information Report

Collects a full snapshot of the computer the tool is running on.

### What it collects

| Category | Details |
|----------|---------|
| **Operating System** | Type, platform, release, version, architecture, uptime |
| **Memory** | Total, used, free memory and usage percentage |
| **CPU** | Model, cores, speed, average usage, load average, per-core usage |
| **Top Applications** | Most-used app, top processes by CPU, top processes by memory |
| **Hostname** | Machine hostname |
| **Node.js** | Version, executable path, PID, memory usage |
| **Platform** | Platform identifier, architecture, endianness |
| **User Home** | Home directory path |
| **Environment Variables** | Configurable list from `config/env-vars.json` |
| **User Location** | Latitude, longitude, city, country, run folder path |

### Commands

```bash
# Print report in the terminal
node index.js

# Print as JSON
node index.js --json

# Save to output/ folder
node index.js --save

# Save and show only top 5 apps
node index.js --top 5 --save

# Save to a custom file path
node index.js --save --output reports/my-report.txt

# Run without sending to Discord
node index.js --save --no-discord
```

---

## Drive Scan & Document Reading

Scan an entire drive to see storage details and find document files.

### Commands

```bash
# Scan drive C
node index.js --drive C

# Scan drive D, read documents, and save report
node index.js --drive D --read-docs --save

# Prompt for drive letter interactively
node index.js --drive-prompt

# Shorthand: npm script (prompt + read docs + save)
npm run drive
```

You can also pass just the drive letter:

```bash
node index.js C --read-docs --save
```

### What the drive report includes

- Drive letter, label, file system, health status
- Total, used, and free space
- Boot/system volume flags
- List of PDF and document files found on the drive
- Text preview from documents (when `--read-docs` is used)

### Supported document types

| Type | Extensions | Read support |
|------|------------|--------------|
| PDF | `.pdf` | Yes |
| Word | `.docx` | Yes |
| Text | `.txt`, `.md`, `.csv` | Yes |
| Legacy Word | `.doc` | Listed only |
| Other | `.rtf`, `.odt` | Listed only |

### Configure drive scanning

Edit `config/drive-scan.json`:

```json
{
  "maxDocumentsToList": 200,
  "maxDocumentsToRead": 10,
  "maxPreviewCharacters": 1000,
  "skipDirectories": ["Windows", "Program Files", "node_modules"]
}
```

Scanning an entire drive can take time. The tool stops after finding the configured number of documents.

---

## Discord Channel Delivery

Every run can post the report to a Discord channel automatically. Team members can open the channel anytime to review collected system or drive info.

### One-time setup

1. Open Discord and go to the channel where you want reports.
2. Click **Edit Channel → Integrations → Webhooks → New Webhook**.
3. Copy the webhook URL.
4. Add your settings to `config/discord.json`:

```json
{
  "enabled": true,
  "channelName": "your-channel-name",
  "webhookUrl": "https://discord.com/api/webhooks/...",
  "username": "System Info Collector"
}
```

`channelName` is stored for your records only. Discord needs the **webhook URL** to deliver messages.

### Keep the webhook URL private

For better security, put the webhook URL in `config/discord.local.json` instead (this file is gitignored):

1. Copy `config/discord.local.json.example` to `config/discord.local.json`
2. Paste your webhook URL there

Or set an environment variable:

```bash
# Windows (Command Prompt)
set DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...

# Windows (PowerShell)
$env:DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

### What gets sent to Discord

- A short summary message (hostname, CPU, memory, drive space, location, etc.)
- The full `.txt` report attached to the message

### Usage

```bash
node index.js --save
node index.js --drive C --read-docs
node index.js --ui
```

Skip Discord for a local-only run:

```bash
node index.js --save --no-discord
```

---

## User Location

When the tool runs, it looks up approximate geographic coordinates from the system's public IP address and records the folder path where the command was executed.

Each report includes:

- Latitude and longitude
- City, region, and country
- Google Maps link
- Run location (current working directory)

Location appears in the console output, saved `.txt` files, JSON reports, and Discord messages.

**Note:** Coordinates are approximate (based on IP geolocation), not exact GPS. An internet connection is required for the lookup.

---

## Save Reports to Files

When you use `--save`, the tool creates files in the `output/` folder.

### System report files

- `output/system-info-<timestamp>.txt` — readable report
- `output/system-info-<timestamp>.json` — structured JSON data

### Drive report files

- `output/drive-<letter>-info-<timestamp>.txt`
- `output/drive-<letter>-info-<timestamp>.json`

Example:

```text
output/
├── system-info-2026-06-21T12-30-00-000Z.txt
├── system-info-2026-06-21T12-30-00-000Z.json
├── drive-C-info-2026-06-21T07-51-49-743Z.txt
└── drive-C-info-2026-06-21T07-51-49-743Z.json
```

---

## All Commands & Flags

### npm scripts

| Command | What it does |
|---------|--------------|
| `npm start` | Open the web UI (collect → Discord → Twitter) |
| `npm run ui` | Same as `npm start` |
| `npm run save` | Run system report and save to `output/` |
| `npm run drive` | Prompt for drive, read docs, save report |

### CLI flags

| Flag | Description |
|------|-------------|
| `--ui`, `--web` | Start the web UI in your browser |
| `--save` | Save report to the `output/` folder |
| `--json` | Print report as JSON in the terminal |
| `--top N` | Number of top processes to list (default: 10) |
| `--output`, `-o` | Custom output file path for saved reports |
| `--drive C`, `-d C` | Scan a specific drive letter |
| `--drive-prompt` | Prompt for drive letter interactively |
| `--read-docs` | Read text from PDF and document files during drive scan |
| `--no-discord` | Skip sending the report to Discord |

---

## Configuration Files

| File | Purpose |
|------|---------|
| `config/app.json` | Web UI port, browser auto-open, Twitter redirect URL |
| `config/discord.json` | Discord channel name and delivery settings |
| `config/discord.local.json` | Private webhook URL (not committed to git) |
| `config/env-vars.json` | Which environment variables to include in reports |
| `config/drive-scan.json` | Drive scan limits, file types, and folders to skip |

### Environment variables in reports

Edit `config/env-vars.json`:

```json
{
  "variables": [
    "PATH",
    "USERPROFILE",
    "USERNAME",
    "NODE_ENV"
  ]
}
```

Only the variables listed here are included. Missing values appear as `null`.

---

## Project Structure

```text
system-info-collector/
├── index.js                 # Main CLI entry point
├── server.js                # Web UI server
├── package.json
├── README.md
├── config/
│   ├── app.json             # Web UI settings
│   ├── discord.json         # Discord settings
│   ├── discord.local.json   # Private webhook (gitignored)
│   ├── env-vars.json        # Env vars to collect
│   └── drive-scan.json      # Drive scan settings
├── public/                  # Web UI files
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── output/                  # Saved reports
└── src/
    ├── collectSystemInfo.js
    ├── collectDriveReport.js
    ├── getDriveInfo.js
    ├── getUserLocation.js
    ├── sendToDiscord.js
    ├── displayInfo.js
    └── ...
```

---

## Example Output

```text
======================================================================
 SYSTEM INFORMATION REPORT
======================================================================

User Location
-------------
  Latitude                 : 28.6139
  Longitude                : 77.2090
  Coordinates              : 28.6139, 77.2090
  City                     : New Delhi
  Country                  : India
  Run Location             : C:\Users\You\Projects\system-info-collector

Memory Details
--------------
  Total Memory             : 16.00 GB
  Used Memory              : 7.75 GB
  Free Memory              : 8.25 GB
  Usage Percent            : 48.44%

CPU Details
-----------
  Logical Cores            : 12
  Average Usage            : 23.50%

Most Used Application
---------------------
  Name                     : chrome
  PID                      : 8420
  CPU Time (seconds)       : 152.45
  Memory                   : 512.00 MB
```

---

## Important Notes

- **Most used application** is based on the highest CPU usage snapshot when the script runs.
- **CPU usage on Windows** is measured in accumulated CPU seconds; on Linux/macOS it uses `%CPU`.
- **Environment variables** may contain sensitive paths. Avoid sharing saved reports publicly if needed.
- **On Windows**, `HOME` is often unset; `USERPROFILE` is the usual equivalent.
- **Discord webhook URLs are secret.** Do not share them or commit them to public repositories.
- **Drive scanning** can take a long time on large drives. Adjust limits in `config/drive-scan.json` if needed.
- **Document reading** requires `pdf-parse` and `mammoth` (installed automatically with `npm install`).

---

## License

MIT
