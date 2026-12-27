import { firebaseConfig } from '../../firebase-config.js';
let dbPromise;
function configured() { return Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL && firebaseConfig.projectId && firebaseConfig.appId); }
async function db() {
  if (!configured()) throw new Error('Public rooms need Firebase setup. Add your web config to firebase-config.js.');
  if (!dbPromise) dbPromise = Promise.all([import('https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js'), import('https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js'), import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js')]).then(async ([appMod, dbMod, authMod]) => {
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    if (!auth.currentUser) await authMod.signInAnonymously(auth);
    return { db: dbMod.getDatabase(app), auth, ...dbMod };
  });
  return dbPromise;
}
export async function publishRoom(room) {
  const m = await db(); const ref = m.ref(m.db, `publicRooms/${room.code}`);
  await m.set(ref, { code: room.code, hostName: room.hostName, playerCount: room.playerCount || 1, status: 'lobby', updatedAt: Date.now(), ownerId: m.auth.currentUser.uid });
  await m.onDisconnect(ref).remove();
  return async (patch={}) => { try { await m.update(ref, { ...patch, updatedAt: Date.now() }); } catch(e) { console.warn('Directory update failed', e); } };
}
export async function removePublicRoom(code) { try { const m=await db(); await m.remove(m.ref(m.db,`publicRooms/${code}`)); } catch(e) { console.warn('Room directory cleanup failed',e); } }
export async function listPublicRooms() {
  const m=await db(); const snap=await m.get(m.ref(m.db,'publicRooms')); const now=Date.now(); const rooms=[]; const stale=[];
  snap.forEach(child => { const r=child.val(); if (!r || !r.updatedAt || now-r.updatedAt>120000) stale.push(child.key); else if (r.code===child.key) rooms.push(r); });
  await Promise.all(stale.map(code=>m.remove(m.ref(m.db,`publicRooms/${code}`)).catch(()=>{})));
  return rooms.sort((a,b)=>(a.status==='lobby'?0:1)-(b.status==='lobby'?0:1));
}
