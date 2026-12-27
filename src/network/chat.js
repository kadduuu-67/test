export function setupChat(room, onMessage) {
  const action = room.makeAction('chat-v1');
  action.onMessage((data, context) => { if (data && typeof data.text === 'string') onMessage({ ...data, peerId: context.peerId }); });
  return { send(text, name) { const clean=String(text).trim().slice(0,240); if(clean) action.send({ text:clean, name, at:Date.now() }); } };
}
