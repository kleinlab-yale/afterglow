const paths = {
  wok: '<path d="M3 12h15c0 4-3 7-7.5 7S3 16 3 12Zm15 0 3-3M7 8c-1-1 1-2 0-3m4 3c-1-1 1-2 0-3m4 3c-1-1 1-2 0-3"/>',
  bicycle: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="M5 17l4-8 4 8H5m8 0 4-10h3M8 9h4m5-2 2 10"/>',
  puzzle: '<path d="M19.4 13.1c.3-.5.6-1 .6-1.6 0-1.4-1.1-2.5-2.5-2.5-.6 0-1.1.2-1.5.5V5h-4.5c.3-.4.5-.9.5-1.5a2.5 2.5 0 1 0-5 0c0 .6.2 1.1.5 1.5H3v4.5c.4-.3.9-.5 1.5-.5a2.5 2.5 0 1 1 0 5c-.6 0-1.1-.2-1.5-.5V18h4.5c-.3.4-.5.9-.5 1.5a2.5 2.5 0 1 0 5 0c0-.6-.2-1.1-.5-1.5H16v-4.5c.4.3.9.5 1.5.5.7 0 1.4-.3 1.9-.9Z"/>',
  hanger: '<path d="M9 7a3 3 0 1 1 4.67 2.49A3.7 3.7 0 0 0 12 12v.6l8.8 4.4a1.5 1.5 0 0 1-.67 2.84H3.87A1.5 1.5 0 0 1 3.2 17l8.8-4.4"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/>',
  sound: '<path d="m11 4-5 4H3v8h3l5 4V4zm4 5a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="m11 4-5 4H3v8h3l5 4V4zm5 5 5 6m0-6-5 6"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  bulb: '<path d="M9 18h6m-5 3h4M9 15.5a6 6 0 1 1 6 0"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.1 2c-1 .7-1.6 1.2-1.6 2.5m0 3.5h.01"/>',
  restart: '<path d="M3 11a9 9 0 1 1 2 6m-2-6V5m0 6h6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;
}
