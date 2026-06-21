/**
 * Looks up approximate geographic coordinates from the system's public IP address.
 * Also records the folder path where the tool was run from.
 * @returns {Promise<object>}
 */
async function getUserLocation() {
  const baseLocation = {
    available: false,
    latitude: null,
    longitude: null,
    city: null,
    region: null,
    country: null,
    timezone: null,
    ipAddress: null,
    mapsUrl: null,
    runLocation: process.cwd(),
    source: 'ip-geolocation',
    error: null,
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch('https://ipwho.is/', {
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Location lookup failed with status ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.message || 'Location lookup returned no data');
    }

    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);

    return {
      available: true,
      latitude,
      longitude,
      city: data.city ?? null,
      region: data.region ?? null,
      country: data.country ?? null,
      timezone: data.timezone?.id ?? data.timezone ?? null,
      ipAddress: data.ip ?? null,
      mapsUrl: `https://www.google.com/maps?q=${latitude},${longitude}`,
      runLocation: process.cwd(),
      source: 'ip-geolocation',
      error: null,
    };
  } catch (error) {
    return {
      ...baseLocation,
      error: error.name === 'AbortError' ? 'Location lookup timed out' : error.message,
    };
  }
}

module.exports = {
  getUserLocation,
};
