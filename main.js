import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const $ = (id) => document.getElementById(id);
const validConfig = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE_") && SUPABASE_PUBLISHABLE_KEY &&
  !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");
const projectUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, "");
const supabase = validConfig ? createClient(projectUrl, SUPABASE_PUBLISHABLE_KEY) : null;

function status(kind, label) {
  $("statusDot").className = kind;
  $("statusText").textContent = label;
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  window.clearTimeout(toast.timer); toast.timer = window.setTimeout(() => el.classList.remove("show"), 3000);
}
function showDialog(id) { $(id).classList.add("open"); $(id).setAttribute("aria-hidden", "false"); }
function closeDialog(id) { $(id).classList.remove("open"); $(id).setAttribute("aria-hidden", "true"); }
document.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => closeDialog(btn.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(el => el.addEventListener("click", e => { if (e.target === el) closeDialog(el.id); }));
window.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach(el => closeDialog(el.id)); });


/* ---------- Three.js Christmas scene ---------- */
const host = $("scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071426);
scene.fog = new THREE.FogExp2(0x071426, 0.023);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 13.4);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.42;
host.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.055;
controls.enablePan = false; controls.minDistance = 8.5; controls.maxDistance = 17;
controls.minPolarAngle = 0.65; controls.maxPolarAngle = 1.72;
controls.target.set(0, 3.15, 0); controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
renderer.domElement.addEventListener("pointerdown", () => { controls.autoRotate = false; });
renderer.domElement.addEventListener("pointerup", () => { window.setTimeout(() => { controls.autoRotate = true; }, 6500); });

scene.add(new THREE.HemisphereLight(0xdceaff, 0x24392d, 2.15));
const key = new THREE.DirectionalLight(0xffedc8, 4.1); key.position.set(-5, 10, 7); key.castShadow = true; scene.add(key);
const fill = new THREE.PointLight(0x75baff, 17, 22); fill.position.set(5, 4, -4); scene.add(fill);
const warm = new THREE.PointLight(0xffc96e, 23, 16); warm.position.set(0, 5, 3); scene.add(warm);

const tree = new THREE.Group(); scene.add(tree);
const trunkMat = new THREE.MeshStandardMaterial({color:0x50351f,roughness:1});
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.19,.29,1.55,12),trunkMat);
trunk.position.y=.78; trunk.castShadow=true; tree.add(trunk);

// Natural fir silhouette: layered boughs, fine secondary twigs and short individual needles.
// Instanced meshes keep the botanical detail performant on phones and desktops.
const needleGeometry = new THREE.ConeGeometry(.0085,.235,5,1);
needleGeometry.translate(0,.1175,0);
const needleMaterial = new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.84,metalness:.01});
const needlePalette=[0x082f25,0x0b4934,0x10583b,0x176344,0x1d7049,0x0b3b2c,0x286c46].map(c=>new THREE.Color(c));
const layerCount=11, branchCount=25, needlesPerBranch=105;
const maxNeedles=layerCount*branchCount*needlesPerBranch*2;
const needles=new THREE.InstancedMesh(needleGeometry,needleMaterial,maxNeedles);
needles.castShadow=true;needles.receiveShadow=true;
const dummy=new THREE.Object3D(); let needleIndex=0;
const woodMat=new THREE.MeshStandardMaterial({color:0x49331f,roughness:.98});
const twigMat=new THREE.MeshStandardMaterial({color:0x60442a,roughness:1});
function addStick(group,a,b,r,mat){
  const v=b.clone().sub(a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.55,r,v.length(),5),mat);
  mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());mesh.castShadow=true;group.add(mesh);
}
for(let layer=0;layer<layerCount;layer++){
  const y=.98+layer*.515;
  const tier=1-layer/(layerCount+1);
  const radius=2.52*Math.pow(tier,.88)+.12;
  for(let j=0;j<branchCount;j++){
    const angle=(j/branchCount)*Math.PI*2+layer*.19+(Math.random()-.5)*.07;
    const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const side=new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle));
    const root=new THREE.Vector3(radial.x*.12,y,radial.z*.12);
    const length=radius*(.82+Math.random()*.16);
    const tip=root.clone().addScaledVector(radial,length);tip.y-=.24+Math.random()*.20;
    addStick(tree,root,tip,.025,woodMat);
    // Several tapered side twigs create overlapping, irregular fir sprays.
    for(let twig=0;twig<5;twig++){
      const along=.23+twig*.135+(Math.random()-.5)*.035;
      const origin=root.clone().lerp(tip,along);
      const twigDir=radial.clone().multiplyScalar(.62).add(side.clone().multiplyScalar((twig%2?1:-1)*(.34+Math.random()*.15))).add(new THREE.Vector3(0,-.24,0)).normalize();
      const twigLen=.34+radius*.16+Math.random()*.18;
      const twigEnd=origin.clone().addScaledVector(twigDir,twigLen);
      addStick(tree,origin,twigEnd,.012,twigMat);
      // Paired sprays of short needles along each twig.
      for(let k=0;k<needlesPerBranch/5;k++){
        const u=.12+Math.random()*.9;
        const center=origin.clone().lerp(twigEnd,u);
        for(let sideSign of [-1,1]){
          const direction=twigDir.clone().multiplyScalar(.38)
            .add(radial.clone().multiplyScalar(.52+Math.random()*.25))
            .add(side.clone().multiplyScalar(sideSign*(.35+Math.random()*.3)))
            .add(new THREE.Vector3(0,-.12-Math.random()*.35,0)).normalize();
          const len=.72+Math.random()*.48;
          dummy.position.copy(center).addScaledVector(side,(Math.random()-.5)*.09);
          dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
          dummy.rotateY(Math.random()*Math.PI*2);
          dummy.scale.set(.72+Math.random()*.42,len,.72+Math.random()*.42);
          dummy.updateMatrix();needles.setMatrixAt(needleIndex,dummy.matrix);
          needles.setColorAt(needleIndex,needlePalette[Math.floor(Math.random()*needlePalette.length)]);needleIndex++;
        }
      }
    }
  }
}
needles.count=needleIndex;needles.instanceMatrix.needsUpdate=true;if(needles.instanceColor)needles.instanceColor.needsUpdate=true;tree.add(needles);

// Snow caught on selected upper boughs for a soft winter edge, not a solid white coating.
const snowMat=new THREE.MeshStandardMaterial({color:0xe8f1f4,roughness:.95});
for(let i=0;i<115;i++){
  const y=.9+Math.random()*5.1,t=(y-.9)/5.1,r=(2.45*(1-t)+.1)*(.72+Math.random()*.23),a=Math.random()*Math.PI*2;
  const clump=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.035,7,6),snowMat);
  clump.position.set(Math.cos(a)*r,y,Math.sin(a)*r);clump.scale.set(1.5,.45,1);tree.add(clump);
}

// A faceted, bevelled gold star with a strong halo and a second warm point light.
const starShape=new THREE.Shape();
for(let i=0;i<10;i++){const r=i%2===0?.58:.255,a=Math.PI/2+i*Math.PI/5,x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?starShape.moveTo(x,y):starShape.lineTo(x,y);}starShape.closePath();
const starMat=new THREE.MeshStandardMaterial({color:0xffe5a0,emissive:0xffbd45,emissiveIntensity:3.8,metalness:.45,roughness:.2});
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.14,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.045,bevelThickness:.04}),starMat);
star.position.y=6.45;tree.add(star);
const starLight=new THREE.PointLight(0xffd477,52,9);starLight.position.set(0,6.55,.1);tree.add(starLight);
const starHalo=new THREE.PointLight(0xffe8ad,22,5);starHalo.position.set(0,6.35,1.0);tree.add(starHalo);

// Multiple winding strands of tiny warm-white and champagne bulbs.
const spiralPoints=[];
for(let i=0;i<520;i++){const t=i/519,a=t*Math.PI*2*6.4,r=2.47*(1-t)+.16;spiralPoints.push(new THREE.Vector3(Math.cos(a)*r,1.03+t*5.18,Math.sin(a)*r));}
const garlandMat=new THREE.MeshStandardMaterial({color:0xd9b66f,metalness:.82,roughness:.24,emissive:0x6b4814,emissiveIntensity:.55});
tree.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPoints),780,.012,5,false),garlandMat));
const bulbs=[],bulbGlowLights=[];
const bulbGeometry=new THREE.SphereGeometry(.032,10,8);
const bulbMaterials=[
 new THREE.MeshStandardMaterial({color:0xfff8e8,emissive:0xfff0d1,emissiveIntensity:4.4,roughness:.12}),
 new THREE.MeshStandardMaterial({color:0xffd477,emissive:0xffc15a,emissiveIntensity:3.8,roughness:.16})
];
for(let i=0;i<520;i++){
 const p=spiralPoints[Math.round(i/519*519)],b=new THREE.Mesh(bulbGeometry,bulbMaterials[i%2]);
 b.position.copy(p);b.userData.phase=Math.random()*Math.PI*2;tree.add(b);bulbs.push(b);
 if(i%26===0){const glow=new THREE.PointLight(i%2?0xffc96a:0xfff1d4,2.8,2.0);glow.position.copy(p);tree.add(glow);bulbGlowLights.push(glow);}
}

// Glossy heirloom ornaments, miniature pinecones and burgundy velvet bows.
const ornamentMats=[0xb51e32,0xd6ae63,0x0d674b,0xf0e8d8,0x8d612d].map(c=>new THREE.MeshPhysicalMaterial({color:c,metalness:.72,roughness:.13,clearcoat:1,clearcoatRoughness:.08}));
for(let i=0;i<72;i++){
 const t=.08+Math.random()*.86,a=Math.random()*Math.PI*2,r=2.4*(1-t)+.19;
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.075+Math.random()*.075,20,16),ornamentMats[i%ornamentMats.length]);
 ball.position.set(Math.cos(a)*r,1.12+t*4.9,Math.sin(a)*r);ball.castShadow=true;tree.add(ball);
}
const pineconeMat=new THREE.MeshStandardMaterial({color:0x76502b,roughness:.9});
for(let i=0;i<18;i++){
 const t=.12+Math.random()*.78,a=i*2.399,r=2.38*(1-t)+.2;
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.075,.24,8),pineconeMat);cone.position.set(Math.cos(a)*r,1.15+t*4.85,Math.sin(a)*r);cone.rotation.z=Math.PI;cone.castShadow=true;tree.add(cone);
}
const bows=[];
for(let i=0;i<9;i++){
 const t=.13+i*.085,a=i*2.17,r=2.38*(1-t)+.2,g=new THREE.Group();g.position.set(Math.cos(a)*r,1.22+t*4.8,Math.sin(a)*r);
 const red=new THREE.MeshStandardMaterial({color:0x741326,roughness:.78});
 const loop1=new THREE.Mesh(new THREE.TorusGeometry(.14,.045,10,22),red);loop1.position.x=-.12;loop1.rotation.z=.48;
 const loop2=loop1.clone();loop2.position.x=.12;loop2.rotation.z=2.65;
 const knot=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),red);
 const tail1=new THREE.Mesh(new THREE.ConeGeometry(.055,.28,5),red);tail1.position.set(-.09,-.22,.01);tail1.rotation.z=.28;
 const tail2=tail1.clone();tail2.position.x=.09;tail2.rotation.z=-.28;
 g.add(loop1,loop2,knot,tail1,tail2);tree.add(g);bows.push(g);
}

// A soft sparkle field around the tree; animated separately from the falling seasonal particles.
const sparkleCount=170,sparklePos=new Float32Array(sparkleCount*3),sparklePhase=[];
for(let i=0;i<sparkleCount;i++){const a=Math.random()*Math.PI*2,r=2.9+Math.random()*1.1;sparklePos[i*3]=Math.cos(a)*r;sparklePos[i*3+1]=.4+Math.random()*6.7;sparklePos[i*3+2]=Math.sin(a)*r;sparklePhase.push(Math.random()*6.28);}
const sparkleGeo=new THREE.BufferGeometry();sparkleGeo.setAttribute('position',new THREE.BufferAttribute(sparklePos,3));
const sparkleMat=new THREE.PointsMaterial({color:0xffe4a2,size:.055,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
const sparkleField=new THREE.Points(sparkleGeo,sparkleMat);scene.add(sparkleField);

// European village silhouettes on both sides of the tree, with warm windows and a distant steeple.
const village=new THREE.Group();scene.add(village);
function house(x,z,w,h,depth,wallColor,roofColor){
 const g=new THREE.Group();g.position.set(x,0,z);const wall=new THREE.Mesh(new THREE.BoxGeometry(w,h,depth),new THREE.MeshStandardMaterial({color:wallColor,roughness:.92}));wall.position.y=h/2;wall.castShadow=true;g.add(wall);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.78,w*.48,4),new THREE.MeshStandardMaterial({color:roofColor,roughness:.9}));roof.position.y=h+w*.2;roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);
 const windowMat=new THREE.MeshStandardMaterial({color:0xffc96c,emissive:0xff9f32,emissiveIntensity:2.2});
 for(let k=0;k<2;k++){const win=new THREE.Mesh(new THREE.PlaneGeometry(w*.18,h*.23),windowMat);win.position.set((k?1:-1)*w*.22,h*.55,depth/2+.012);g.add(win);}
 village.add(g);
}
house(-5.1,-3.8,2.0,3.1,1.3,0x263747,0x182534);house(-7.0,-4.4,1.6,2.4,1.2,0x35414b,0x1a2835);house(5.2,-3.7,2.1,3.4,1.4,0x34404b,0x172535);house(7.0,-4.6,1.5,2.3,1.1,0x293a48,0x1a2a39);
const church=new THREE.Group();church.position.set(0,-4.7,-8);const churchBody=new THREE.Mesh(new THREE.BoxGeometry(1.15,3.4,1.1),new THREE.MeshStandardMaterial({color:0x45515b,roughness:1}));churchBody.position.y=1.7;church.add(churchBody);const steeple=new THREE.Mesh(new THREE.ConeGeometry(.78,2.2,4),new THREE.MeshStandardMaterial({color:0x202f3d,roughness:.9}));steeple.position.y=4.5;steeple.rotation.y=Math.PI/4;church.add(steeple);village.add(church);

// Snowy display base and gift boxes.
const plinth=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.28,.2,64),new THREE.MeshStandardMaterial({color:0x172b3b,metalness:.65,roughness:.3}));
plinth.position.y=-.12;scene.add(plinth);
const snowBase=new THREE.Mesh(new THREE.CylinderGeometry(3.12,3.15,.12,64),new THREE.MeshStandardMaterial({color:0xecebe4,roughness:1}));
snowBase.position.y=.01;scene.add(snowBase);
const rim=new THREE.Mesh(new THREE.TorusGeometry(3.2,.05,10,90),new THREE.MeshStandardMaterial({color:0xd5b66f,metalness:.85,roughness:.25}));
rim.rotation.x=Math.PI/2;rim.position.y=-.015;scene.add(rim);
function gift(x,z,color,size){
  const g=new THREE.Group(),box=new THREE.Mesh(new THREE.BoxGeometry(size,size*.75,size),new THREE.MeshStandardMaterial({color,roughness:.45}));
  box.position.y=size*.375;box.castShadow=true;g.add(box);
  const ribbonMat=new THREE.MeshStandardMaterial({color:0xe6c77f,metalness:.6,roughness:.3});
  const v=new THREE.Mesh(new THREE.BoxGeometry(size*.13,size*.78,size*1.01),ribbonMat);v.position.y=size*.375;g.add(v);
  const h=new THREE.Mesh(new THREE.BoxGeometry(size*1.01,size*.78,size*.13),ribbonMat);h.position.y=size*.375;g.add(h);
  g.position.set(x,.07,z);g.rotation.y=Math.random()*2;scene.add(g);
}
gift(-2.55,1.15,0x941d30,.72);gift(2.55,1.1,0x086448,.78);gift(-1.65,2.2,0xe9dfc9,.56);gift(1.7,2.25,0x183a63,.64);

// Shared visitor-created decorations around the tree base.
const decorationGroup=new THREE.Group();scene.add(decorationGroup);
const spotPositions={"front-left":[-2.1,1.15],"front-center":[0,2.1],"front-right":[2.1,1.15],"back-left":[-1.15,-1.25],"back-right":[1.15,-1.25]};
function makeDecorLabel(text){
 const c=document.createElement("canvas");c.width=512;c.height=128;const x=c.getContext("2d");
 x.fillStyle="rgba(5,16,29,.86)";x.strokeStyle="#e6c77f";x.lineWidth=5;x.beginPath();x.roundRect(8,8,496,112,20);x.fill();x.stroke();
 x.font="bold 34px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#fff4dc";x.fillText(String(text).slice(0,24),256,64,460);
 const tex=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));sp.scale.set(1.15,.29,1);sp.position.y=1.12;return sp;
}
function addDecoration(row){
 const g=new THREE.Group(),color=new THREE.MeshStandardMaterial({color:row.color||"#b9233d",roughness:.48,metalness:.18}),gold=new THREE.MeshStandardMaterial({color:0xe6c77f,metalness:.72,roughness:.25}),white=new THREE.MeshStandardMaterial({color:0xf5f1e8}),dark=new THREE.MeshStandardMaterial({color:0x182333});
 const sphere=(r,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);g.add(o);};
 const cube=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);};
 switch(row.item_type){
  case "snowman": sphere(.32,white,0,.34,0);sphere(.23,white,0,.78,0);sphere(.035,dark,-.08,.82,.2);sphere(.035,dark,.08,.82,.2);sphere(.12,color,0,.58,0);cube(.12,.3,.12,color,0,1.05,0);break;
  case "cake": {const b=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,.34,28),color);b.position.y=.2;g.add(b);const i=new THREE.Mesh(new THREE.CylinderGeometry(.44,.45,.08,28),white);i.position.y=.41;g.add(i);for(let n=0;n<3;n++)sphere(.065,gold,Math.cos(n*2.1)*.2,.5,Math.sin(n*2.1)*.2);break;}
  case "doll": sphere(.2,color,0,.38,0);sphere(.17,white,0,.78,0);cube(.08,.38,.08,gold,0,.39,0);break;
  case "teddy": sphere(.3,color,0,.37,0);sphere(.21,color,0,.75,0);sphere(.085,color,-.18,.92,0);sphere(.085,color,.18,.92,0);sphere(.065,white,0,.72,.19);sphere(.03,dark,0,.78,.22);break;
  case "candy": {const st=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.72,14),white);st.position.y=.38;st.rotation.z=-.35;g.add(st);sphere(.09,color,.13,.78,0);sphere(.09,white,.13,.94,0);break;}
  case "star": {const o=new THREE.Mesh(new THREE.OctahedronGeometry(.4),gold);o.position.y=.48;g.add(o);break;}
  case "ornament": sphere(.32,color,0,.38,0);cube(.13,.12,.13,gold,0,.73,0);break;
  default: cube(.68,.55,.62,color,0,.28,0);cube(.11,.58,.65,gold,0,.28,0);cube(.7,.58,.11,gold,0,.28,0);const bow=new THREE.Mesh(new THREE.TorusGeometry(.15,.04,8,16),gold);bow.position.y=.62;g.add(bow);
 }
 if(row.accessory==="bow"){const r=new THREE.Mesh(new THREE.TorusGeometry(.15,.045,8,18),new THREE.MeshStandardMaterial({color:0x9b1830,roughness:.8}));r.position.set(0,.94,.02);g.add(r);sphere(.06,gold,0,.94,.08);}
 if(row.accessory==="hat"){const brim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.07,18),color);brim.position.y=1.0;g.add(brim);const cap=new THREE.Mesh(new THREE.ConeGeometry(.22,.42,18),color);cap.position.y=1.22;g.add(cap);sphere(.07,white,0,1.44,0);}
 if(row.accessory==="scarf"){const scarf=new THREE.Mesh(new THREE.TorusGeometry(.25,.065,8,20),new THREE.MeshStandardMaterial({color:0x941d30,roughness:.9}));scarf.position.y=.7;scarf.rotation.x=Math.PI/2;g.add(scarf);}
 if(row.accessory==="stars"){for(let k=0;k<4;k++){const st=new THREE.Mesh(new THREE.OctahedronGeometry(.07),gold);st.position.set(Math.cos(k*Math.PI/2)*.36,.48,Math.sin(k*Math.PI/2)*.3);g.add(st);}}
 g.add(makeDecorLabel(row.label||"A little gift"));const [x,z]=spotPositions[row.spot]||spotPositions["front-center"];g.position.set(x,.08,z);g.userData.sparkle=!!row.sparkle;
 if(row.sparkle){const a=[];for(let i=0;i<24;i++)a.push((Math.random()-.5)*1.1,.15+Math.random()*.95,(Math.random()-.5)*.85);const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(a,3));g.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xffe7a1,size:.05,transparent:true,opacity:.9})));}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});decorationGroup.add(g);
}
function renderDecorations(rows){decorationGroup.clear();rows.forEach(addDecoration);}

// Night sky stars and seasonal atmosphere particles.
const skyPos=[];for(let i=0;i<520;i++)skyPos.push((Math.random()-.5)*28,Math.random()*17-1,(Math.random()-.5)*19-5);
const skyGeo=new THREE.BufferGeometry();skyGeo.setAttribute("position",new THREE.Float32BufferAttribute(skyPos,3));
const skyStars=new THREE.Points(skyGeo,new THREE.PointsMaterial({color:0xdce8ff,size:.026,transparent:true,opacity:.7}));scene.add(skyStars);
const seasonConfig={winter:{bg:0x071426,fog:0x071426,particle:0xf4f8ff,ambient:1.8,accent:0xdcecff,label:"Mùa đông"},spring:{bg:0x182337,fog:0x182337,particle:0xf6b8c9,ambient:2.0,accent:0xf1c2d0,label:"Mùa xuân"},summer:{bg:0x102b38,fog:0x102b38,particle:0xffe49a,ambient:2.25,accent:0x9bdcaa,label:"Mùa hè"},autumn:{bg:0x211b27,fog:0x211b27,particle:0xd98a43,ambient:1.9,accent:0xe4a15f,label:"Mùa thu"}};
let activeSeason="winter";
const particleCount=520,seasonPos=new Float32Array(particleCount*3),seasonSpeed=[];
for(let i=0;i<particleCount;i++){seasonPos[i*3]=(Math.random()-.5)*14;seasonPos[i*3+1]=Math.random()*12;seasonPos[i*3+2]=(Math.random()-.5)*10;seasonSpeed.push(.006+Math.random()*.018);}
const seasonGeo=new THREE.BufferGeometry();seasonGeo.setAttribute("position",new THREE.BufferAttribute(seasonPos,3));
const seasonParticles=new THREE.Points(seasonGeo,new THREE.PointsMaterial({color:seasonConfig.winter.particle,size:.045,transparent:true,opacity:.82,depthWrite:false}));scene.add(seasonParticles);
function setSeason(name){const cfg=seasonConfig[name]||seasonConfig.winter;activeSeason=name;scene.background.setHex(cfg.bg);scene.fog.color.setHex(cfg.fog);seasonParticles.material.color.setHex(cfg.particle);seasonParticles.material.size=name==="summer"?.035:.05;seasonParticles.material.opacity=name==="summer"?.55:.82;scene.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=cfg.ambient;});document.querySelectorAll("[data-season]").forEach(b=>b.classList.toggle("selected",b.dataset.season===name));const label=document.getElementById("seasonLabel");if(label)label.textContent=cfg.label;}
document.querySelectorAll("[data-season]").forEach(btn=>btn.addEventListener("click",()=>setSeason(btn.dataset.season)));
setSeason("winter");

// Clickable letter tags.
const letterGroup=new THREE.Group();tree.add(letterGroup);
const cards=[];
const cardColors=[0x174a3a,0x701e2b,0xe9dfc9,0x173b59,0x245b46];
const themeCardColors={champagne:0xe9dfc9,emerald:0x174a3a,midnight:0x17284d,berry:0x701e2b,snow:0xf2f1e9,rose:0xdcb9b8};
function addCard(wish,index){
  const g=new THREE.Group(),t=.16+(index%8)*.09,a=index*2.399,r=2.42*(1-t)+.27;
  g.position.set(Math.cos(a)*r,1.45+t*4.55,Math.sin(a)*r);g.lookAt(0,g.position.y,0);g.rotateY(Math.PI);
  const backing=new THREE.Mesh(new THREE.BoxGeometry(.48,.67,.045),new THREE.MeshStandardMaterial({color:0xd2b46f,metalness:.55,roughness:.35}));
  const face=new THREE.Mesh(new THREE.BoxGeometry(.43,.62,.04),new THREE.MeshStandardMaterial({color:themeCardColors[wish.theme]||cardColors[index%cardColors.length],roughness:.75}));
  face.position.z=.028;g.add(backing,face);
  const loop=new THREE.Mesh(new THREE.TorusGeometry(.055,.012,6,12),new THREE.MeshStandardMaterial({color:0xe7d49e,metalness:.7}));
  loop.position.set(0,.35,.035);g.add(loop);
  const ornament=new THREE.Mesh(new THREE.OctahedronGeometry(.065),new THREE.MeshStandardMaterial({color:0xf0d58f,metalness:.55}));
  ornament.position.set(0,.07,.06);g.add(ornament);
  g.userData.wish=wish;g.userData.phase=Math.random()*6.28;letterGroup.add(g);cards.push(g);
}
function renderCards(rows){
  for(const card of cards)letterGroup.remove(card);cards.length=0;
  rows.forEach((wish,i)=>addCard(wish,i));
  $("wishCount").textContent=String(rows.length);
}
function openWish(wish){
  $("readMessage").textContent=wish.message;
  $("readFrom").textContent="GỬI BỞI "+(wish.sender||"MỘT NGƯỜI BẠN");
  showDialog("readDialog");
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let down=null;
renderer.domElement.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener("pointerup",e=>{
  if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;
  pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(cards,true);
  if(hits.length){let o=hits[0].object;while(o&&!o.userData.wish)o=o.parent;if(o?.userData.wish)openWish(o.userData.wish);}
});

let currentWishes=[];
async function loadWishes(){
  if(!supabase){status("error","Chưa cấu hình Supabase");return;}
  const {data,error}=await supabase.from("wishes").select("id,sender,message,created_at").order("created_at",{ascending:false}).limit(80);
  if(error){console.error(error);status("error","Lỗi tải thư");return;}
  currentWishes=data||[];renderCards(currentWishes);status("online","Trực tuyến");
}
if(supabase){
  status("","Đang kết nối");
  await loadWishes();
  supabase.channel("snowletter-wishes")
    .on("postgres_changes",{event:"*",schema:"public",table:"wishes"},()=>loadWishes())
    .subscribe(s=>{if(s==="SUBSCRIBED")status("online","Trực tuyến");});
  window.setInterval(loadWishes,12000); // backup refresh if a realtime event is missed
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadWishes();});
}else{
  status("error","Chưa cấu hình Supabase");
  toast("Hãy điền URL và publishable key trong src/config.js");
}

$("decorBtn").addEventListener("click",()=>showDialog("decorDialog"));
$("decorColor").addEventListener("input",e=>{$("colorValue").textContent=e.target.value.toUpperCase();});
async function loadDecorations(){
 if(!supabase)return;const {data,error}=await supabase.from("decorations").select("id,item_type,label,color,accessory,spot,sparkle,created_at").order("created_at",{ascending:true}).limit(60);
 if(error){console.warn("Decorations table is not ready",error);return;}renderDecorations(data||[]);
}
if(supabase){loadDecorations();supabase.channel("snowletter-decorations").on("postgres_changes",{event:"*",schema:"public",table:"decorations"},loadDecorations).subscribe();window.setInterval(loadDecorations,15000);}
$("decorForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!supabase){toast("Hãy kết nối Supabase trước khi trang trí.");return;}
 const row={item_type:$("decorType").value,label:$("decorName").value.trim(),color:$("decorColor").value,accessory:$("decorAccessory").value,spot:$("decorSpot").value,sparkle:$("decorSparkle").checked};
 if(!row.label)return;const btn=$("placeDecorBtn");btn.disabled=true;btn.textContent="Đang đặt...";
 const {error}=await supabase.from("decorations").insert(row);btn.disabled=false;btn.textContent="Đặt món đồ ✧";
 if(error){console.error(error);toast("Chưa đặt được đồ. Hãy chạy lại setup.sql trong Supabase.");return;}
 $("decorForm").reset();$("decorColor").value="#b9233d";$("colorValue").textContent="#B9233D";closeDialog("decorDialog");toast("Món đồ đã được đặt dưới gốc cây! ✨");await loadDecorations();
});

let selectedTheme="champagne";
const themeLabels={champagne:"Vàng Champagne",emerald:"Ngọc Lục Bảo",midnight:"Đêm Sao",berry:"Sáp Niệm Đỏ",snow:"Sứ Tuyết",rose:"Hồng Thạch Anh"};
function updateWishPreview(){const msg=$("message").value.trim();const to=$("recipient").value.trim();const anonymous=$("anonymous").checked;$("senderField").hidden=anonymous;$("previewMessage").textContent=msg||"Chúc bạn một mùa Giáng Sinh an lành, ấm áp và rực rỡ như ánh sao đêm nay.";$("previewTo").textContent=to?"GỬI ĐẾN "+to.toLocaleUpperCase("vi-VN"):"GỬI NHỮNG TÂM HỒN ĐỒNG ĐIỆU";$("previewFrom").textContent=anonymous?"— Người gửi ẩn danh":"— "+($("sender")?.value.trim()||"Người gửi");$("messageCount").textContent=String($("message").value.length);$("wishPreview").dataset.theme=selectedTheme;}
document.querySelectorAll(".theme-choice").forEach(btn=>btn.addEventListener("click",()=>{selectedTheme=btn.dataset.theme;document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("active",x===btn));updateWishPreview();}));
["message","recipient","anonymous","sender"].forEach(id=>{const el=$(id);if(el)el.addEventListener("input",updateWishPreview);});
$("anonymous").addEventListener("change",updateWishPreview);
$("writeBtn").addEventListener("click",()=>{updateWishPreview();showDialog("writeDialog");});
$("wishForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!supabase){toast("Website chưa được kết nối Supabase.");return;}
 const anonymous=$("anonymous").checked;const sender=anonymous?"Người gửi ẩn danh":($("sender")?.value.trim()||"Người gửi");
 const message=$("message").value.trim(),recipient=$("recipient").value.trim();if(!message)return;
 const btn=$("sendBtn");btn.disabled=true;btn.textContent="Đang treo thiệp...";
 const row={sender,message,recipient,theme:selectedTheme,anonymous};
 const {error}=await supabase.from("wishes").insert(row);
 btn.disabled=false;btn.textContent="✧ Treo Thiệp Lên Cây Thông";
 if(error){console.error(error);toast("Chưa gửi được thiệp. Hãy chạy phần SQL cập nhật trong setup.sql.");return;}
 $("wishForm").reset();selectedTheme="champagne";document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("active",x.dataset.theme==="champagne"));updateWishPreview();closeDialog("writeDialog");toast("Thiệp đã được treo lên cây thông. Cảm ơn bạn!");await loadWishes();
});

/* Original Christmas-inspired instrumental: sleigh-bell-like chimes and warm harmony.
   It is an original synthesized tune, not a recording or copy of a commercial song. */
let audioContext=null,musicEnabled=false,masterGain=null,musicTimer=null;
const melody=[659.25,659.25,659.25,0,659.25,659.25,659.25,0,659.25,783.99,523.25,587.33,659.25,0,0,0,698.46,698.46,698.46,698.46,698.46,659.25,659.25,659.25,659.25,587.33,587.33,659.25,587.33,0,783.99,0];
const bass=[130.81,0,164.81,0,196,0,164.81,0];
function chime(freq,when,duration=.42,volume=.045){if(!freq)return;const o=audioContext.createOscillator(),g=audioContext.createGain(),overtone=audioContext.createOscillator(),og=audioContext.createGain();o.type="sine";o.frequency.value=freq;overtone.type="triangle";overtone.frequency.value=freq*2.01;g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(volume,when+.018);g.gain.exponentialRampToValueAtTime(.0001,when+duration);og.gain.setValueAtTime(.0001,when);og.gain.exponentialRampToValueAtTime(volume*.22,when+.02);og.gain.exponentialRampToValueAtTime(.0001,when+duration*.72);o.connect(g);overtone.connect(og);g.connect(masterGain);og.connect(masterGain);o.start(when);overtone.start(when);o.stop(when+duration+.03);overtone.stop(when+duration+.03);}
function startMusic(){audioContext=new (window.AudioContext||window.webkitAudioContext)();masterGain=audioContext.createGain();masterGain.gain.value=.55;masterGain.connect(audioContext.destination);let step=0;musicTimer=window.setInterval(()=>{if(!musicEnabled)return;const now=audioContext.currentTime;chime(melody[step%melody.length],now,.48,.052);if(step%4===0){chime(melody[step%melody.length]*.5,now,.8,.018);chime(bass[(step/4|0)%bass.length],now,.7,.025);}if(step%2===1)chime(melody[step%melody.length]*2,now+.12,.28,.018);step++;},360);}
$("musicBtn").addEventListener("click",async()=>{if(!audioContext){musicEnabled=true;startMusic();}else musicEnabled=!musicEnabled;if(audioContext.state==="suspended")await audioContext.resume();masterGain.gain.setTargetAtTime(musicEnabled ? 0.55 : 0,audioContext.currentTime,.12);$("musicBtn").classList.toggle("active",musicEnabled);toast(musicEnabled?"Đã bật nhạc Giáng sinh Snowletter ♫":"Đã tắt nhạc");});

const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);const t=clock.getElapsedTime();controls.update();
  bulbs.forEach((b,i)=>{const pulse=.78+.34*(.5+.5*Math.sin(t*2.8+b.userData.phase));b.scale.setScalar(pulse);});
  bulbGlowLights.forEach((light,i)=>{light.intensity=1.25+1.5*(.5+.5*Math.sin(t*2.6+i*1.7));});
  bows.forEach((b,i)=>b.rotation.z=Math.sin(t*.8+i)*.025);
  cards.forEach(c=>c.rotation.z=Math.sin(t*1.1+c.userData.phase)*.025);
  const p=seasonGeo.attributes.position.array;
  for(let i=0;i<particleCount;i++){p[i*3+1]-=seasonSpeed[i]*(activeSeason==="summer"?.35:1);p[i*3]+=.0022*Math.sin(t+i*.7);if(p[i*3+1]<-.4){p[i*3+1]=11.5;p[i*3]=(Math.random()-.5)*14;}}
  seasonGeo.attributes.position.needsUpdate=true;
  const sp=sparkleGeo.attributes.position.array;for(let i=0;i<sparkleCount;i++)sp[i*3+1]+=.002*Math.sin(t*2+sparklePhase[i]);sparkleGeo.attributes.position.needsUpdate=true;
  star.rotation.y=Math.sin(t*.5)*.12;starLight.intensity=48+Math.sin(t*2.2)*15;starHalo.intensity=18+Math.sin(t*1.7)*7;
  decorationGroup.children.forEach((g,i)=>{if(g.userData.sparkle)g.rotation.y=Math.sin(t*1.2+i)*.035;});
  renderer.render(scene,camera);
}
animate();
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
