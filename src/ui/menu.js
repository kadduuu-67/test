import { app } from '../app.js';
import { RoomSession } from '../network/room.js';
import { listPublicRooms } from '../network/directory.js';
import { shell, setScreen, bindActions, toast, esc } from './common.js';
import { randomRoomCode } from '../config.js';

export function renderMenu() {
  const body = `<div class="menu-grid"><div class="menu-main"><div class="hero-tag"><span class="line"></span> TWO PLAYERS. ONE WAY FORWARD.</div><h2>Some paths<br><em>need two.</em></h2><p class="hero-copy">One sees the road. One learns to trust it. Find your way through the quiet together.</p><div class="menu-actions"><button class="btn btn-primary" data-action="create">Create room <span>↗</span></button><button class="btn btn-secondary" data-action="join">Join room <span>→</span></button><button class="btn btn-quiet" data-action="public">Public rooms <span>⌁</span></button><button class="btn btn-quiet" data-action="settings">Settings <span>⚙</span></button></div><div class="micro-note"><span class="status-dot"></span> BUILT FOR TWO / FIELD TEST 01</div></div><aside class="feature-card"><div class="card-top"><span>01 — THE LONG ROAD</span><span>✳</span></div><div class="forest-art"><div class="sun"></div><div class="ridge ridge-back"></div><div class="ridge ridge-front"></div><div class="road-shape"></div><div class="tree t1"></div><div class="tree t2"></div><div class="tree t3"></div><div class="tree t4"></div></div><div class="card-bottom"><div><p class="eyebrow">A COOPERATIVE JOURNEY</p><h3>Trust is your compass.</h3></div><span class="arrow-circle">↗</span></div></aside></div>`;
  setScreen(shell('WELCOME, WAYFARER', 'The world is quieter together.', 'A small cooperative experiment in seeing, listening, and finding the way.', body));
  bindActions(app.screen, { create: createRoom, join: joinPrompt, public: publicRooms, settings: () => app.navigate('settings') });
}
async function createRoom() {
  const code = randomRoomCode();
  const name = prompt('Your player name:', app.name); if (name === null) return; app.setName(name);
  const visibility = confirm('Make this room public?\n\nOK = Public room\nCancel = Private room');
  try { const session = new RoomSession({ roomCode: code, isHost: true, name: app.name, isPublic: visibility }); app.session = session; await session.connect(); await app.enterLobby(session); }
  catch (e) { toast(e.message || 'Could not create room.'); app.session?.close(); app.session = null; }
}
async function joinPrompt(prefill='') {
  const code = prompt('Enter the six-character room code:', prefill); if (code === null) return;
  if (!/^[A-HJ-NP-Z2-9]{6}$/i.test(code.trim())) return toast('That room code should be six letters/numbers (no I, O, 0 or 1).');
  const name = prompt('Your player name:', app.name); if (name === null) return; app.setName(name);
  try { const session = new RoomSession({ roomCode: code.trim().toUpperCase(), isHost: false, name: app.name }); app.session = session; await session.connect(); await app.enterLobby(session); }
  catch (e) { toast(e.message || 'Could not join room.'); app.session?.close(); app.session = null; }
}
async function publicRooms() {
  setScreen(shell('ROOM DIRECTORY', 'Find your people.', 'Only public rooms appear here. Listings expire automatically.', `<div class="panel"><div class="panel-head"><span>AVAILABLE ROOMS</span><button class="text-button" data-action="refresh">↻ Refresh</button></div><div id="rooms-list" class="room-list"><div class="empty-state">Looking for open rooms…</div></div><div class="panel-foot"><button class="btn btn-secondary" data-action="back">Back</button></div></div>`));
  bindActions(app.screen, { back: renderMenu, refresh: load }); await load();
  async function load() { const box = document.querySelector('#rooms-list'); if (!box) return; try { const rooms = await listPublicRooms(); box.innerHTML = rooms.length ? rooms.map(r => `<div class="room-row"><div><strong>${esc(r.hostName || 'Unknown host')}</strong><small>${esc(r.code)} · ${r.playerCount || 1}/2 players · ${r.status === 'playing' ? 'In game' : 'In lobby'}</small></div><button class="btn btn-small" data-join="${esc(r.code)}" ${r.playerCount >= 2 || r.status === 'playing' ? 'disabled' : ''}>Join</button></div>`).join('') : '<div class="empty-state">No public rooms right now.<br><small>Create one and invite someone along.</small></div>'; box.querySelectorAll('[data-join]').forEach(b => b.onclick = () => joinPrompt(b.dataset.join)); } catch (e) { box.innerHTML = `<div class="empty-state">${esc(e.message)}<br><small>Private room codes still work without Firebase.</small></div>`; } }
}
