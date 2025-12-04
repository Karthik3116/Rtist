const axios = require('axios');

async function reverseGeocode(lat, lon) {
  try {
    const r = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { format: 'json', lat, lon, addressdetails: 1 },
      headers: { 'User-Agent': 'rtist-app' }
    });
    const { address, display_name } = r.data;
    return {
      address: display_name,
      country: address.country,
      area: address.city || address.town || address.village || address.county || '',
      coords: { lat, lng: lon }
    };
  } catch (e) {
    return null;
  }
}

module.exports = { reverseGeocode };
