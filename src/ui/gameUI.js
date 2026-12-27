import { app } from '../app.js';
import { GameManager } from '../game/gameManager.js';
import { getUnlocked } from '../game/progression.js';
import { LEVELS } from '../config.js';
import { setScreen, esc, toast } from './common.js';
let manager=null;
export async function showGame(config){
  manager?.dispose();
  if(config.level>getUnlocked()){toast('That path is still locked.');return;}
  setScreen(`<section class="game-screen"><div class="game-top"><div><p class="eyebrow">WAYFARER / EXPEDITION 01</p><b>THE LONG ROAD</b></div><div class="game-coordinates"><span id="progress-label">THE FOREST ROAD</span><span class="game-dot"></span><span id="partner-distance">PARTNER NEARBY</span></div><button id="game-exit" class="btn btn-quiet btn-small">Leave expedition ×</button></div><div id="game-mount" class="game-mount"><div class="game-crosshair">+</div><div id="blind-vignette" class="blind-vignette"></div><div id="game-hint" class="game-hint">Click the world to capture your mouse · WASD to walk · Shift to sprint · Space to jump</div><div class="game-bottom"><span>WASD <i>MOVE</i></span><span>MOUSE <i>LOOK</i></span><span>SHIFT <i>SPRINT</i></span><span>SPACE <i>JUMP</i></span><span>ESC <i>RELEASE MOUSE</i></span></div></div><div id="complete-overlay" class="game-overlay hidden"><div class="completion-card"><p class="eyebrow">WAYFARERS, TOGETHER</p><div class="completion-symbol">✳</div><h2>You found<br><em>the way.</em></h2><p>The long road is behind you. The next path is now open.</p><div id="progress-levels" class="progress-levels"></div><button id="finish-menu" class="btn btn-primary btn-wide">Return to lobby</button><button id="finish-menu-leave" class="text-button">Leave room</button></div></div><div id="pause-overlay" class="pause-overlay hidden"><div><p class="eyebrow">TAKE A BREATH</p><h2>Journey paused</h2><p>Press Escape to return to the road.</p><button id="resume" class="btn btn-primary">Continue</button></div></div></section>`);
  const mount=document.querySelector('#game-mount');const blind=config.blindPeerId===(app.session.isHost?'host':'guest');
  if(blind)document.querySelector('#blind-vignette').classList.add('active');
  document.querySelector('#game-hint').textContent=blind?'Your sight is limited. Listen to your partner and follow their guidance.':'You can see the path. Guide your partner to the stone arch at the end of the road.';
  const updateStatus=({z,blind})=>{const pct=Math.max(0,Math.min(100,Math.round((7-z)/117*100)));document.querySelector('#progress-label').textContent=`ROAD ${pct}%`;document.querySelector('#partner-distance').textContent='STAY TOGETHER';};
  manager=new GameManager({mount,session:app.session,config,settings:app.settings,onStatus:updateStatus,onComplete:showComplete});
  document.querySelector('#game-exit').onclick=()=>{manager?.dispose();manager=null;app.leaveRoom();};
  const pause=document.querySelector('#pause-overlay');document.addEventListener('pointerlockchange',()=>{if(!manager)return;pause.classList.toggle('hidden',document.pointerLockElement===manager.renderer.domElement);});
  document.querySelector('#resume').onclick=()=>manager?.renderer.domElement.requestPointerLock?.();
  function showComplete({unlocked}){manager?.dispose();manager=null;document.exitPointerLock?.();const overlay=document.querySelector('#complete-overlay');overlay.classList.remove('hidden');document.querySelector('#progress-levels').innerHTML=LEVELS.slice(0,Math.min(10,unlocked)).map(l=>`<span class="unlocked-level">${String(l.id).padStart(2,'0')} ${esc(l.name)}</span>`).join('')+LEVELS.slice(Math.min(10,unlocked)).map(l=>`<span class="locked-level">${String(l.id).padStart(2,'0')} ${esc(l.name)} · LOCKED</span>`).join('');document.querySelector('#finish-menu').onclick=()=>app.enterLobby(app.session);document.querySelector('#finish-menu-leave').onclick=()=>app.leaveRoom();}
}
