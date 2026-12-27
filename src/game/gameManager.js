import * as THREE from 'three';
import { buildLevel } from './level1.js';
import { makePlayerState, simulatePlayer, readInput } from './player.js';
import { createGameSync } from '../network/gameSync.js';
import { completeLevel } from './progression.js';

export class GameManager {
 constructor({mount,session,config,settings,onStatus,onComplete}){this.mount=mount;this.session=session;this.config=config;this.settings=settings;this.onStatus=onStatus;this.onComplete=onComplete;this.isHost=session.isHost;this.role=this.isHost?'host':'guest';this.blind=config.blindPeerId===this.role;this.keys={w:false,a:false,s:false,d:false,shift:false,jump:false};this.yaw=0;this.pitch=0;this.running=true;this.last=performance.now();this.lastNet=0;this.obstacles=[];this.players={host:makePlayerState(-1,6),guest:makePlayerState(1,6)};this.inputFromGuest={};this.init();}
 init(){
  this.scene=new THREE.Scene();this.level=buildLevel(this.scene);this.obstacles=this.level.obstacles;
  this.camera=new THREE.PerspectiveCamera(this.blind?43:76,1,.1,180);this.camera.position.set(this.players[this.role].x,1.65,this.players[this.role].z);this.camera.rotation.order='YXZ';
  this.renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));this.renderer.setSize(this.mount.clientWidth,this.mount.clientHeight);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.mount.appendChild(this.renderer.domElement);
  this.addPlayerMarker('host',0xdbc79c);this.addPlayerMarker('guest',0x9db7a0);
  this.sync=createGameSync(this.session,this.isHost,{onInput:(input)=>{this.inputFromGuest=input;},onState:(state)=>this.applyState(state),onEvent:e=>{if(e.type==='complete')this.finish(false);}});
  this.bind();this.resize=()=>{const w=this.mount.clientWidth,h=this.mount.clientHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);};window.addEventListener('resize',this.resize);this.animate();
 }
 worldInput(input){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);const x=input.right*c-input.forward*s;const z=-input.right*s-input.forward*c;return {...input,right:x,forward:-z};}
 addPlayerMarker(role,color){const geo=new THREE.CapsuleGeometry(.32,.8,3,5),mat=new THREE.MeshStandardMaterial({color,roughness:1});const mesh=new THREE.Mesh(geo,mat);mesh.position.y=.85;this.scene.add(mesh);this[role+'Mesh']=mesh;}
 bind(){this.keyDown=e=>{if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'].includes(e.code)){e.preventDefault();this.keys[{KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'jump'}[e.code]]=true;}};this.keyUp=e=>{const k={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'jump'}[e.code];if(k)this.keys[k]=false;};this.mouse=e=>{if(document.pointerLockElement!==this.renderer.domElement)return;this.yaw-=e.movementX*this.settings.sensitivity;this.pitch-=e.movementY*this.settings.sensitivity*(this.settings.invertY?-1:1);this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch));};this.renderer.domElement.addEventListener('click',()=>this.renderer.domElement.requestPointerLock?.());window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);window.addEventListener('mousemove',this.mouse);}
 applyState(s){if(this.isHost||!s?.players)return;this.players=s.players;this.updateMeshes();if(s.complete)this.finish(false);}
 updateMeshes(){for(const r of ['host','guest']){const p=this.players[r],m=this[r+'Mesh'];m.position.set(p.x,p.y+.85,p.z);}}
 animate(){if(!this.running)return;requestAnimationFrame(()=>this.animate());const now=performance.now(),dt=Math.min(.04,(now-this.last)/1000);this.last=now;
  if(this.isHost){const hostInput=this.worldInput(readInput(this.keys));simulatePlayer(this.players.host,hostInput,dt,this.obstacles);simulatePlayer(this.players.guest,this.inputFromGuest,dt,this.obstacles);if(now-this.lastNet>50){this.sync.broadcastState({players:this.players,complete:this.complete});this.lastNet=now;}}
  else {this.sync.sendInput(this.worldInput(readInput(this.keys)));}
  this.updateMeshes();const p=this.players[this.role];this.camera.position.set(p.x,p.y+1.62,p.z);this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
  const other=this.players[this.role==='host'?'guest':'host'];const dist=Math.hypot(p.x-other.x,p.z-other.z);this.onStatus?.({distance:dist,z:p.z,blind:this.blind});
  if(this.isHost&&!this.complete&&this.players.host.z<-108&&this.players.guest.z<-108&&Math.abs(this.players.host.x)<4&&Math.abs(this.players.guest.x)<4){this.complete=true;this.sync.event({type:'complete'});this.finish(true);}
  this.renderer.render(this.scene,this.camera);
 }
 finish(hostTriggered){if(this.finished)return;this.finished=true;if(hostTriggered){const unlocked=completeLevel(1);this.onComplete?.({unlocked});}else if(!this.isHost){completeLevel(1);this.onComplete?.({unlocked:2});}}
 dispose(){this.running=false;window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);window.removeEventListener('mousemove',this.mouse);if(document.pointerLockElement)document.exitPointerLock?.();this.renderer?.dispose();this.mount.innerHTML='';}
}
