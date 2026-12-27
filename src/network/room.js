import { openSignalingRoom } from './signaling.js';
import { setupChat } from './chat.js';
import { VoiceChat } from './voice.js';
import { publishRoom, removePublicRoom } from './directory.js';
import { MAX_PLAYERS } from '../config.js';

export class RoomSession {
  constructor({roomCode,isHost,name,isPublic=false}) {
    this.roomCode=roomCode; this.isHost=isHost; this.name=name; this.isPublic=isPublic; this.room=null; this.peerId=null;
    this.players=[]; this.listeners=new Set(); this.ready=false; this.level=1; this.blindPeerId=null; this.status='connecting'; this.chat=null; this.voice=null; this.directoryUpdate=null; this.directoryHeartbeat=null; this.closed=false;
  }
  onChange(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
  emit(){for(const fn of this.listeners) fn(this.snapshot());}
  snapshot(){return {roomCode:this.roomCode,isHost:this.isHost,name:this.name,players:this.players.map(p=>({...p})),ready:this.ready,level:this.level,blindPeerId:this.blindPeerId,status:this.status,peerId:this.peerId};}
  async connect(){
    this.room=openSignalingRoom(this.roomCode);
    this.players=[{peerId:this.isHost?'self':'host',name:this.isHost?this.name:'Connecting…',ready:this.ready,connected:true,host:this.isHost}];
    const lobby=this.room.makeAction('lobby-v1');
    const hello=this.room.makeAction('hello-v1');
    const kick=this.room.makeAction('kick-v1');
    this.sendLobby=(data,peerId)=>lobby.send(data,peerId?{target:peerId}:undefined);
    this.sendHello=data=>hello.send(data);
    this.room.onPeerJoin(({peerId})=>{
      this.status='connected'; this.emit();
      if(this.isHost && this.players.length>=MAX_PLAYERS){kick.send({reason:'This room is full.'},{target:peerId});return;}
      if(this.isHost) this.sendLobby({type:'snapshot',snapshot:this.snapshot()},peerId);
      this.sendHello({name:this.name,ready:this.ready});
    },{replay:true});
    this.room.onPeerLeave(({peerId})=>{
      const leaving=this.players.find(p=>p.peerId===peerId);
      this.players=this.players.filter(p=>p.peerId!==peerId);
      if(leaving?.host && !this.isHost){this.status='host-disconnected';this.onHostLeave?.();}
      else this.status=this.players.length?'connected':'waiting';
      if(this.blindPeerId==='guest' && this.players.length<2) this.blindPeerId=null;
      this.emit(); this.updateDirectory();
    });
    hello.onMessage((data,context)=>{
      if(this.isHost){
        const peerId=context.peerId;
        if(!this.players.some(p=>p.peerId===peerId) && this.players.length>=MAX_PLAYERS){kick.send({reason:'This room is full.'},{target:peerId});return;}
        const existing=this.players.find(p=>p.peerId===peerId);
        if(existing) Object.assign(existing,{name:String(data.name||'Wayfarer').slice(0,18),ready:Boolean(data.ready),connected:true});
        else this.players.push({peerId,name:String(data.name||'Wayfarer').slice(0,18),ready:Boolean(data.ready),connected:true,host:false});
        this.sendSnapshot();
      }
    });
    lobby.onMessage(msg=>{
      if(msg?.type==='snapshot' && !this.isHost){ const s=msg.snapshot; this.players=s.players||[]; this.level=s.level||1; this.blindPeerId=s.blindPeerId||null; this.status='connected'; this.emit(); }
      if(msg?.type==='start') this.onStart?.(msg.config);
      if(msg?.type==='update' && !this.isHost){ const s=msg.snapshot; this.players=s.players||this.players; this.level=s.level||1; this.blindPeerId=s.blindPeerId||null; this.emit(); }
    });
    kick.onMessage(data=>{ this.kicked=data?.reason||'You were removed from this room.'; this.close(); this.onKicked?.(this.kicked); });
    this.room.onError(error=>{console.warn('Trystero room error',error);this.onNetworkError?.(error);});
    this.chat=setupChat(this.room,msg=>this.onChat?.(msg));
    this.voice=new VoiceChat(this.room, status=>this.onVoiceStatus?.(status));
    await this.room.ready;
    this.peerId=(await this.room.getSelf()).peerId;
    if(this.isHost && this.players[0]) this.players[0].peerId=this.peerId;
    if(this.isPublic){
      try { this.directoryUpdate=await publishRoom({code:this.roomCode,hostName:this.name,playerCount:1}); this.directoryStatus='lobby'; this.directoryHeartbeat=setInterval(()=>this.updateDirectory(),45000); }
      catch(e){console.warn(e);this.directoryError=e.message;}
    }
    this.status=this.isHost?'waiting':'connecting'; this.emit();
    if(!this.isHost) this.sendHello({name:this.name,ready:this.ready});
    return this;
  }
  sendSnapshot(){if(this.isHost)this.sendLobby({type:'update',snapshot:this.snapshot()});this.emit();this.updateDirectory();}
  updateDirectory(patch={}){if(patch.status)this.directoryStatus=patch.status;if(this.directoryUpdate)this.directoryUpdate({playerCount:this.players.length,status:this.directoryStatus||'lobby',...patch});}
  setName(name){this.name=name.trim().slice(0,18); if(this.isHost){this.players[0].name=this.name;this.sendSnapshot();}else this.sendHello({name:this.name,ready:this.ready});}
  setReady(value){this.ready=Boolean(value); if(this.isHost){this.players[0].ready=this.ready;this.sendSnapshot();}else this.sendHello({name:this.name,ready:this.ready});}
  setLevel(level){if(!this.isHost)return;this.level=level;this.sendSnapshot();}
  setBlind(peerId){if(!this.isHost)return;this.blindPeerId=peerId;this.sendSnapshot();}
  start(){if(!this.isHost)return; if(this.players.length!==2||!this.players.every(p=>p.ready&&p.connected))return;const config={level:this.level,blindPeerId:this.blindPeerId,hostPeerId:this.players[0].peerId==='self'?'self':this.players[0].peerId,players:this.players};this.updateDirectory({status:'playing'});this.sendLobby({type:'start',config});this.onStart?.(config);}
  async close(){if(this.closed)return;this.closed=true;clearInterval(this.directoryHeartbeat);this.voice?.close();if(this.isHost&&this.isPublic)await removePublicRoom(this.roomCode);try{await this.room?.leave();}catch{}this.status='closed';this.listeners.clear();}
}
