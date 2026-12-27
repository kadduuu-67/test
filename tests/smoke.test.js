import test from 'node:test';
import assert from 'node:assert/strict';
import { randomRoomCode, ROOM_ALPHABET } from '../src/config.js';
import { makePlayerState, simulatePlayer } from '../src/game/player.js';

test('room codes are six characters from the safe alphabet', () => {
  const code = randomRoomCode();
  assert.equal(code.length, 6);
  for (const char of code) assert.ok(ROOM_ALPHABET.includes(char));
});

test('player movement advances down the road and stays within bounds', () => {
  const player = makePlayerState(0, 0);
  simulatePlayer(player, { forward: 1, right: 0, sprint: false, jump: false }, 0.04, []);
  assert.ok(player.z < 0);
  player.x = 100;
  simulatePlayer(player, {}, 0.04, []);
  assert.ok(player.x <= 4.2);
});

test('player collision keeps the player outside a boulder radius', () => {
  const player = makePlayerState(0, 0);
  simulatePlayer(player, {}, 0.016, [{ x: 0, z: 0, r: 1 }]);
  assert.ok(Math.hypot(player.x, player.z) >= 1.47 - 0.001);
});
