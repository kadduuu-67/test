export const APP_ID = 'wayfarer-coop-fieldtest-v1';
export const MAX_PLAYERS = 2;
export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LEVELS = [
  { id: 1, name: 'The Long Road', subtitle: 'A forest remembers every turn.', status: 'playable' },
  ...Array.from({ length: 9 }, (_, i) => ({ id: i + 2, name: ['The Hollow','Stillwater','The Watchtower','Moss & Memory','The Quiet Pass','Northbound','The Last Signal','After the Rain','Homeward'][i], subtitle: 'A new path lies beyond the horizon.', status: 'locked' }))
];
export const DEFAULT_SETTINGS = { sensitivity: 0.0022, invertY: false, volume: 0.7, voiceVolume: 0.8 };
export function randomName() {
  const a = ['Mossy','Wandering','Amber','Quiet','Fern','Little','Silver','Sleepy','Brave','Distant'];
  const b = ['Fox','Comet','Pine','Robin','Otter','Lantern','Badger','Cloud','Finch','Cedar'];
  return `${a[Math.floor(Math.random()*a.length)]} ${b[Math.floor(Math.random()*b.length)]}`;
}
export function randomRoomCode() {
  return Array.from({length:6}, () => ROOM_ALPHABET[Math.floor(Math.random()*ROOM_ALPHABET.length)]).join('');
}
