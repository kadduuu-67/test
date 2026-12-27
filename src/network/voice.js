export class VoiceChat {
  constructor(room, onStatus=()=>{}) { this.room=room; this.onStatus=onStatus; this.stream=null; this.muted=false; this.audio=[]; this.volume=0.8; this.closed=false; room.onPeerStream((stream, context)=>this.attach(stream,context.peerId),{replay:true}); }
  async enable() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access is unavailable. Use HTTPS or localhost and a supported browser.');
    this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
    await this.room.addStream(this.stream); this.onStatus('Microphone on'); return true;
  }
  attach(stream, peerId) { if(this.closed) return; const audio=document.createElement('audio'); audio.autoplay=true; audio.playsInline=true; audio.srcObject=stream; audio.volume=this.volume; audio.dataset.peer=peerId; document.body.appendChild(audio); this.audio.push(audio); audio.play().catch(()=>this.onStatus('Click the page to allow voice playback')); }
  setMuted(value) { this.muted=Boolean(value); this.stream?.getAudioTracks().forEach(t=>t.enabled=!this.muted); this.onStatus(this.muted?'Microphone muted':'Microphone on'); }
  setVolume(value) { this.volume=value; this.audio.forEach(a=>a.volume=value); }
  close() { this.closed=true; if(this.stream){this.room.removeStream(this.stream);this.stream.getTracks().forEach(t=>t.stop());} this.audio.forEach(a=>{a.pause();a.srcObject=null;a.remove();}); this.audio=[]; }
}
