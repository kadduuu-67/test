import { app } from '../app.js';
import { LEVELS } from '../config.js';
import { setScreen, toast, esc } from './common.js';

export async function showLobby(session) {
  session.updateDirectory({status:'lobby'});
  setScreen(`<section class="page-wrap lobby-wrap"><div class="lobby-heading"><div><p class="eyebrow">WAYFARER / PARTY</p><h1>Before the road.</h1><p class="muted">Find your footing. Make sure you're both ready.</p></div><button class="btn btn-quiet" id="leave">Leave room ×</button></div><div class="lobby-grid"><div class="panel party-panel"><div class="panel-head"><span>YOUR PARTY <i id="party-count">1 / 2</i></span><div class="room-code">ROOM <b id="room-code">${session.roomCode}</b><button id="copy-code" class="copy-btn">COPY</button></div></div><div id="players" class="players-list"></div><div class="name-edit"><label for="player-name">PLAYER NAME</label><input id="player-name" maxlength="18" value="${esc(session.name)}"><button id="save-name" class="text-button">Update name</button></div><div class="ready-row"><button id="ready" class="btn btn-primary">Ready up</button><span id="ready-hint" class="muted">Waiting for the other wayfarer…</span></div><div class="voice-row"><div><b>Voice chat</b><small id="voice-status">Microphone off</small></div><button id="voice-toggle" class="btn btn-secondary btn-small">Enable mic</button><button id="mute" class="btn btn-quiet btn-small" disabled>Mute</button></div></div><div class="panel config-panel"><div class="panel-head"><span>EXPEDITION SETUP</span><span class="host-label" id="host-label">HOST CONTROLS</span></div><label class="field-label">SELECT A LEVEL<select id="level" ${session.isHost?'':'disabled'}>${LEVELS.map(l=>`<option value="${l.id}" ${l.id===1?'selected':''} ${l.status==='locked'?'disabled':''}>${String(l.id).padStart(2,'0')} — ${l.name}${l.status==='locked'?' (LOCKED)':''}</option>`).join('')}</select></label><div class="level-preview"><div class="level-thumb"><span>01</span><div class="mini-road"></div></div><div><b id="level-title">The Long Road</b><small>A forest trail. Two sets of footsteps.</small></div></div><label class="field-label">WHO WALKS BLIND?<select id="blind" ${session.isHost?'':'disabled'}><option value="none">No one (explore freely)</option><option value="host">Host</option><option value="guest">Guest</option></select></label><p class="blind-note">The blind wayfarer sees only a narrow, misted view. Their partner must guide them to the finish.</p><button id="start" class="btn btn-primary btn-wide" disabled>Waiting for both players</button><p id="start-note" class="fine-print">Two connected players must be ready before the journey begins.</p></div><div class="panel chat-panel"><div class="panel-head"><span>FIELD NOTES <i>TEXT CHAT</i></span><span class="online-mark">● LIVE</span></div><div id="messages" class="messages"><div class="chat-system">Your journey begins with a hello.</div></div><form id="chat-form" class="chat-form"><input id="chat-input" maxlength="240" placeholder="Send a message…" autocomplete="off"><button aria-label="Send message">↗</button></form></div></div></section>`);
  const playersEl=document.querySelector('#players'), readyBtn=document.querySelector('#ready'), startBtn=document.querySelector('#start');
  function render(s) {
    playersEl.innerHTML=s.players.map((p,i)=>`<div class="player-card"><div class="avatar">${esc((p.name||'?').slice(0,1).toUpperCase())}</div><div class="player-info"><b>${esc(p.name||'Wayfarer')} ${p.host?'':' '}</b><small>${p.host?'ROOM HOST':'WAYFARER'} · ${p.connected?'CONNECTED':'RECONNECTING'}</small></div><span class="ready-pill ${p.ready?'is-ready':''}">${p.ready?'READY':'NOT READY'}</span></div>`).join('')+(s.players.length<2?'<div class="waiting-slot"><span class="pulse-dot"></span> Waiting for a second wayfarer…</div>':'');
    document.querySelector('#party-count').textContent=`${s.players.length} / 2`;
    readyBtn.textContent=s.ready?'Not ready':'Ready up'; readyBtn.classList.toggle('is-ready',s.ready);
    const all=s.players.length===2&&s.players.every(p=>p.ready&&p.connected); startBtn.disabled=!s.isHost||!all; startBtn.textContent=all?'Begin the journey':'Waiting for both players';
    document.querySelector('#ready-hint').textContent=all?'Both wayfarers are ready.':s.players.length<2?'Waiting for the other wayfarer…':'Your partner is getting ready…';
    document.querySelector('#level').value=String(s.level||1); document.querySelector('#blind').value=s.blindPeerId||'none';
  }
  session.onChange(render); render(session.snapshot());
  session.onChat=msg=>{const box=document.querySelector('#messages');if(!box)return;const row=document.createElement('div');row.className='chat-message';row.innerHTML=`<b>${esc(msg.name||'Wayfarer')}</b><span>${esc(msg.text)}</span>`;box.appendChild(row);box.scrollTop=box.scrollHeight;};
  session.onVoiceStatus=status=>{const el=document.querySelector('#voice-status');if(el)el.textContent=status;};
  session.onKicked=reason=>{toast(reason);app.leaveRoom();};
  session.onHostLeave=()=>toast('The host disconnected. This room has ended.');
  session.onNetworkError=error=>toast(`Network: ${error.message||error.code||'connection issue'}`);
  session.voice.setVolume(app.settings.voiceVolume);
  session.onStart=config=>app.startGame(config);
  document.querySelector('#leave').onclick=()=>app.leaveRoom();
  document.querySelector('#copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(session.roomCode);toast('Room code copied.');}catch{toast(`Room code: ${session.roomCode}`);}};
  readyBtn.onclick=()=>session.setReady(!session.ready);
  document.querySelector('#save-name').onclick=()=>{const name=document.querySelector('#player-name').value;app.setName(name);session.setName(app.name);toast('Name updated.');};
  document.querySelector('#level').onchange=e=>{session.setLevel(Number(e.target.value));document.querySelector('#level-title').textContent=LEVELS[Number(e.target.value)-1].name;};
  document.querySelector('#blind').onchange=e=>session.setBlind(e.target.value==='none'?null:e.target.value);
  startBtn.onclick=()=>session.start();
  document.querySelector('#chat-form').onsubmit=e=>{e.preventDefault();const input=document.querySelector('#chat-input');if(input.value.trim()){session.chat.send(input.value,session.name);session.onChat?.({name:session.name,text:input.value});input.value='';}};
  document.querySelector('#voice-toggle').onclick=async()=>{try{await session.voice.enable();document.querySelector('#voice-toggle').disabled=true;document.querySelector('#mute').disabled=false;toast('Microphone enabled.');}catch(e){toast(e.message);}};
  document.querySelector('#mute').onclick=()=>{const muted=!session.voice.muted;session.voice.setMuted(muted);document.querySelector('#mute').textContent=muted?'Unmute':'Mute';};
}
