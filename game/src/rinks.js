// 12 rinks. Ice is not ice: speed, curl grain, temperature and pebble all
// change how a remembered stone behaves. The season walks this ladder and
// the ledger has to re-learn every sheet.

export const RINKS = [
  { name: 'Harbourmouth Shed', city: 'Harbourmouth', temp: -5.5, speed: 1.0, grain: 0.4, pebble: 'fine pebble', memoryPull: 0.42, ice: '#dceefb', accent: '#1d6fb8' },
  { name: 'Kestrel Arena', city: 'Kestrel', temp: -4.8, speed: 1.06, grain: -0.3, pebble: 'fresh pebble', memoryPull: -0.3, ice: '#e3f2fd', accent: '#c0392b' },
  { name: 'Old Mill Ice', city: 'Millbrook', temp: -6.4, speed: 0.94, grain: 0.65, pebble: 'worn pebble', memoryPull: 0.55, ice: '#d6eaf8', accent: '#117a65' },
  { name: 'Northgate Dome', city: 'Northgate', temp: -5.0, speed: 1.12, grain: 0.1, pebble: 'championship pebble', memoryPull: 0.05, ice: '#eaf4fc', accent: '#6c3483' },
  { name: 'Ferry Landing Rink', city: 'Ferry Landing', temp: -4.2, speed: 0.9, grain: -0.7, pebble: 'soft pebble', memoryPull: -0.6, ice: '#d9ecf7', accent: '#b9770e' },
  { name: 'Granite Works Hall', city: 'Quarrytown', temp: -7.1, speed: 1.03, grain: 0.85, pebble: 'hard pebble', memoryPull: 0.7, ice: '#d4e6f1', accent: '#7d3c0a' },
  { name: 'Lighthouse Sheets', city: 'Port Sable', temp: -5.9, speed: 1.08, grain: -0.15, pebble: 'sea-air pebble', memoryPull: -0.12, ice: '#e1f0fa', accent: '#0e6655' },
  { name: 'University Ice', city: 'Aldergate', temp: -4.6, speed: 1.15, grain: 0.25, pebble: 'fast pebble', memoryPull: 0.2, ice: '#ecf5fb', accent: '#922b21' },
  { name: 'Winter Fair Pavilion', city: 'Fairhaven', temp: -3.8, speed: 0.87, grain: 0.5, pebble: 'fairground pebble', memoryPull: 0.45, ice: '#dbeef9', accent: '#a04000' },
  { name: 'Cathedral Close Rink', city: 'Bishopford', temp: -6.0, speed: 0.98, grain: -0.5, pebble: 'quiet pebble', memoryPull: -0.45, ice: '#d8eaf6', accent: '#4a235a' },
  { name: 'Railway Arches Ice', city: 'Junction City', temp: -5.2, speed: 1.01, grain: 0.05, pebble: 'rattling pebble', memoryPull: 0.0, ice: '#e0effa', accent: '#1a5276' },
  { name: 'The Ledger Final', city: 'Championship', temp: -5.5, speed: 1.1, grain: 0.35, pebble: 'finals pebble', memoryPull: 0.3, ice: '#e8f3fc', accent: '#7b241c' },
];

export function rinkForMatch(matchIndex) {
  return RINKS[((matchIndex % RINKS.length) + RINKS.length) % RINKS.length];
}
