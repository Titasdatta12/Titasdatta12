import { CENTER_LOCATIONS } from '../config/center-locations.js';

const MAP_PIN_SVG = `<svg class="btn-center-maps-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`;

export function renderBranchCardsHtml() {
  return CENTER_LOCATIONS.map(
    (loc) => `
    <article class="center-card glass-card">
      <div class="center-card-header">
        <svg class="center-pin-icon" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
        <h3>${loc.title}</h3>
      </div>
      <p class="center-address">${loc.address}</p>
      <a href="${loc.mapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-center-maps">${MAP_PIN_SVG} View on Google Maps</a>
    </article>
  `
  ).join('');
}
