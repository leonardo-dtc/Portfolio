// The saved places. Each one is a finished scene; any other year and spot opens on ground worked out from latitude and year.
export const PLACES = [
  { name: 'Wadi Rum', where: 'A red desert, now in Jordan', year: 1705, lat: 29.6, lon: 35.4, world: 'desert' },
  { name: 'Pompeii', where: 'Italy, the evening it began', year: 79, lat: 40.7, lon: 14.5, world: 'pompeii' },
  { name: 'New York', where: 'A roof in the rain', year: 1977, lat: 40.7, lon: -74, world: 'roof' },
  { name: 'Ross Ice Shelf', where: 'Antarctica', year: 1911, lat: -80.5, lon: -175, world: 'ice' },
  { name: 'Mount Fuji', where: 'Japan, the last eruption', year: 1707, lat: 35.4, lon: 138.7, world: 'fuji' },
  { name: 'Fastnet Rock', where: 'Ireland', year: 1904, lat: 51.4, lon: -9.6, world: 'sea' },
  { name: 'The Burgess sea', where: 'Now part of Canada', year: -508000000, lat: 51.4, lon: -116.5, world: 'deep' },
  { name: 'The end of time', where: 'After the last year', year: 999999999, lat: 0, lon: 0, world: 'end' }
];
const far = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }, END = PLACES[PLACES.length - 1];
export const match = (year, lat, lon) => year === END.year ? END : PLACES.find(p => p.year === year && Math.abs(p.lat - lat) < 3 && far(p.lon, lon) < 4) || null;
export const near = (lat, lon, r = 2) => PLACES.find(p => Math.abs(p.lat - lat) < r && far(p.lon, lon) < r * 1.3) || null;
export const yearText = y => y === END.year ? 'the last year' : `${Math.abs(y).toLocaleString('en-US', { useGrouping: Math.abs(y) > 9999 })}${y < 0 ? ' BC' : y < 1000 ? ' AD' : ''}`;
export const line = p => p === END ? p.where : `${p.where}, ${yearText(p.year)}`;
export const coord = (lat, lon) => `${Math.abs(lat).toFixed(1)}°\u00a0${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(1)}°\u00a0${lon < 0 ? 'W' : 'E'}`;
