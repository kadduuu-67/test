export function createGameSync(room, isHost, callbacks) {
  const input = room.makeAction('game-input-v1');
  const state = room.makeAction('game-state-v1');
  const event = room.makeAction('game-event-v1');
  input.onMessage((data, context)=>{ if(isHost && data && callbacks.onInput) callbacks.onInput(data,context.peerId); });
  state.onMessage((data)=>{ if(!isHost && data && callbacks.onState) callbacks.onState(data); });
  event.onMessage((data)=>callbacks.onEvent?.(data));
  return {
    sendInput(data){ if(!isHost) input.send(data); },
    broadcastState(data){ if(isHost) state.send(data); },
    event(data){ event.send(data); }
  };
}
