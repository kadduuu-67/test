import * as THREE from 'three';
export function buildLevel(scene){
  scene.background=new THREE.Color(0x9aa99b);scene.fog=new THREE.FogExp2(0x9aa99b,0.0125);
  const hemi=new THREE.HemisphereLight(0xdce8d9,0x34402f,2.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe8c7,2.0);sun.position.set(-18,35,10);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,180),new THREE.MeshStandardMaterial({color:0x53664a,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-0.12,-54);scene.add(ground);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(9,140),new THREE.MeshStandardMaterial({color:0x77766b,roughness:1}));road.rotation.x=-Math.PI/2;road.position.set(0,-0.04,-55);scene.add(road);
  const shoulderMat=new THREE.MeshStandardMaterial({color:0x9b987e,roughness:1});
  for(const x of [-4.7,4.7]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.55,.13,140),shoulderMat);edge.position.set(x,-.01,-55);scene.add(edge);}
  const treeMat=[0x405a43,0x536b4c,0x344b3a,0x657553].map(c=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:1}));
  const trunkMat=new THREE.MeshStandardMaterial({color:0x594b39,flatShading:true});
  let seed=416;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};const obstacles=[];
  for(let i=0;i<110;i++){
    const side=rand()<.5?-1:1;const x=side*(6+rand()*23);const z=8-rand()*132;const h=3.5+rand()*4.5;const radius=.45+rand()*.35;
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,h*.42,5),trunkMat);trunk.position.set(x,h*.21,z);scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25+rand()*.7,h*.72,5),treeMat[Math.floor(rand()*treeMat.length)]);crown.position.set(x,h*.67,z);scene.add(crown);
    if(Math.abs(x)<9)obstacles.push({x,z,r:radius+.35});
  }
  const rockMat=new THREE.MeshStandardMaterial({color:0x77796c,flatShading:true});
  for(let i=0;i<38;i++){const x=(rand()<.5?-1:1)*(4.8+rand()*4),z=5-rand()*125;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+rand()*.6,0),rockMat);rock.position.set(x,.2,z);rock.rotation.set(rand(),rand(),rand());scene.add(rock);if(Math.abs(x)<5.4)obstacles.push({x,z,r:.65});}
  // A few low boulders on the trail create gentle, readable collision obstacles.
  for(let i=0;i<9;i++){const x=(rand()<.5?-1:1)*(1.2+rand()*1.7),z=-10-rand()*88;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.48+rand()*.28,0),rockMat);rock.position.set(x,.32,z);rock.rotation.set(rand(),rand(),rand());scene.add(rock);obstacles.push({x,z,r:.8});}
  const finish=new THREE.Group();const archMat=new THREE.MeshStandardMaterial({color:0xc3b58c,roughness:.8});
  for(const x of [-3.2,3.2]){const post=new THREE.Mesh(new THREE.BoxGeometry(.28,4,.28),archMat);post.position.set(x,2,-112);finish.add(post);}const beam=new THREE.Mesh(new THREE.BoxGeometry(6.7,.3,.3),archMat);beam.position.set(0,4,-112);finish.add(beam);scene.add(finish);
  const marker=new THREE.Mesh(new THREE.CircleGeometry(3.2,32),new THREE.MeshBasicMaterial({color:0xc6d0a4,transparent:true,opacity:.12,side:THREE.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.set(0,.02,-112);scene.add(marker);
  return {obstacles,finishZ:-110,startZ:7};
}
