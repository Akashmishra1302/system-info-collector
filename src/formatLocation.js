/**
 * Builds report lines for the user location section.
 * @param {object | undefined} location
 * @returns {string[]}
 */
function buildLocationSectionLines(location) {
  const buildSectionLines = (title, entries) => {
    const lines = [`\n${title}`, '-'.repeat(title.length)];

    for (const [label, value] of Object.entries(entries)) {
      lines.push(`  ${String(label).padEnd(24)} : ${value}`);
    }

    return lines;
  };

  if (!location) {
    return buildSectionLines('User Location', {
      Status: 'Not collected',
    });
  }

  if (!location.available) {
    return buildSectionLines('User Location', {
      'Run Location': location.runLocation ?? process.cwd(),
      Status: 'Unavailable',
      Reason: location.error ?? 'Unknown error',
    });
  }

  return buildSectionLines('User Location', {
    Latitude: location.latitude,
    Longitude: location.longitude,
    Coordinates: `${location.latitude}, ${location.longitude}`,
    City: location.city ?? 'N/A',
    Region: location.region ?? 'N/A',
    Country: location.country ?? 'N/A',
    Timezone: location.timezone ?? 'N/A',
    'Public IP': location.ipAddress ?? 'N/A',
    'Run Location': location.runLocation,
    'Maps Link': location.mapsUrl,
    Source: `${location.source} (approximate)`,
  });
}

/**
 * Builds a one-line location summary for Discord messages.
 * @param {object | undefined} location
 * @returns {string | null}
 */
function formatLocationSummary(location) {
  if (!location?.available) {
    return null;
  }

  const place = [location.city, location.region, location.country].filter(Boolean).join(', ');
  return `Location: ${location.latitude}, ${location.longitude}${place ? ` (${place})` : ''}`;
}

module.exports = {
  buildLocationSectionLines,
  formatLocationSummary,
};
