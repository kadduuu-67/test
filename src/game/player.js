export const PLAYER_RADIUS=0.48;
export function makePlayerState(x,z){return {x,y:0,z,vx:0,vy:0,vz:0,onGround:true};}
export function readInput(keys){return {forward:Number(keys.w)-Number(keys.s),right:Number(keys.d)-Number(keys.a),sprint:keys.shift,jump:keys.jump};}
export function simulatePlayer(p,input,dt,obstacles){
  const speed=input.sprint?8.2:5.2; let fx=input.forward||0, rx=input.right||0; const len=Math.hypot(fx,rx)||1; fx/=len;rx/=len;
  // World-forward is negative Z; side movement is X.
  const targetX=rx*speed, targetZ=-fx*speed; const accel=p.onGround?18:7;
  p.vx+=(targetX-p.vx)*Math.min(1,accel*dt);p.vz+=(targetZ-p.vz)*Math.min(1,accel*dt);
  if(input.jump&&p.onGround){p.vy=7.2;p.onGround=false;}
  p.vy-=18*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;
  if(p.y<0){p.y=0;p.vy=0;p.onGround=true;}
  p.x=Math.max(-4.2,Math.min(4.2,p.x));p.z=Math.max(-116,Math.min(9,p.z));
  for(const o of obstacles){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),min=PLAYER_RADIUS+o.r;if(d<min){const nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0;p.x=o.x+nx*min;p.z=o.z+nz*min;}}
}
