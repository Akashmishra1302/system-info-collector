const { exec } = require('node:child_process');

/**
 * Opens a URL in the user's default browser.
 * @param {string} url
 */
function openBrowser(url) {
  const command =
    process.platform === 'win32'
      ? `start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;

  exec(command, (error) => {
    if (error) {
      console.log(`Open this link in your browser: ${url}`);
    }
  });
}

module.exports = {
  openBrowser,
};
