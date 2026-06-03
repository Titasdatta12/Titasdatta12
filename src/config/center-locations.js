/** Branch addresses & Google Maps links */

/**
 * Google Maps URL API — search query (single listing when query is unique).
 * @see https://developers.google.com/maps/documentation/urls/get-started
 */
function googleMapsUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const CENTER_LOCATIONS = [
  {
    id: 'barasat',
    title: 'Barasat Branch',
    address: 'Beside Lichutala Lane, Pukur, Barasat, West Bengal 700124',
    mapsUrl: googleMapsUrl(
      'Tanmoy Sir Physics, Beside Lichutala Lane, Pukur, Barasat, West Bengal 700124, India'
    ),
  },
  {
    id: 'dum-dum',
    title: 'Dum Dum Branch',
    address: '136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Dum Dum, Kolkata 700028',
    // Exact Google Business name — opens one listing (not nearby TD Physics branches).
    mapsUrl: googleMapsUrl(
      'TD PHYSICS CLASSES _TANMOY SIR_PHYSICS FOR NEET_JEE_BOARDS'
    ),
  },
  {
    id: 'madhyamgram',
    title: 'Madhyamgram Branch',
    address: 'Shri Nagar, Netaji Nagar, Madhyamgram, Kolkata 700129',
    mapsUrl: googleMapsUrl('T.D. Classes Madhyamgram Kolkata'),
  },
];
