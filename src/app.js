import { renderMenu } from './ui/menu.js';
import { renderSettings } from './ui/settings.js';
import { showLobby } from './ui/lobby.js';
import { showGame } from './ui/gameUI.js';
import { DEFAULT_SETTINGS, randomName } from './config.js';
import { toast } from './ui/common.js';

export const app = {
  screen: document.querySelector('#screen'),
  name: localStorage.getItem('wayfarer-name') || randomName(),
  settings: { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('wayfarer-settings') || '{}') },
  room: null,
  session: null,
  currentView: 'menu',
  navigate(view) { this.currentView = view; if (view === 'menu') renderMenu(); if (view === 'settings') renderSettings(); },
  setName(name) { this.name = name.trim().slice(0, 18) || randomName(); localStorage.setItem('wayfarer-name', this.name); },
  setSettings(settings) { this.settings = { ...this.settings, ...settings }; localStorage.setItem('wayfarer-settings', JSON.stringify(this.settings)); },
  async enterLobby(room) { this.room = room; await showLobby(room); },
  async startGame(config) { await showGame(config); },
  leaveRoom() { this.session?.close(); this.session = null; this.room = null; this.navigate('menu'); toast('You left the room.'); }
};
