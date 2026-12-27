// Trystero's default strategy is Nostr. Relays only carry encrypted signalling;
// gameplay/chat actions and media use the resulting peer-to-peer WebRTC links.
import { joinRoom } from 'https://esm.run/trystero@0.27.0';
import { APP_ID, MAX_PLAYERS } from '../config.js';
export function openSignalingRoom(roomCode) {
  return joinRoom({ appId: APP_ID, maxUsers: MAX_PLAYERS }, `wayfarer-${roomCode.toLowerCase()}`);
}
