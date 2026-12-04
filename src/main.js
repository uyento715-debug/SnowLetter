import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const $ = (id) => document.getElementById(id);
const validConfig = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE_") && SUPABASE_PUBLISHABLE_KEY &&
  !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");
const supabase = validConfig ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;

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
$("writeBtn").addEventListener("click", () => showDialog("writeDialog"));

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
renderer.toneMappingExposure = 1.22;
host.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.055;
controls.enablePan = false; controls.minDistance = 8.5; controls.maxDistance = 17;
controls.minPolarAngle = 0.65; controls.maxPolarAngle = 1.72;
controls.target.set(0, 3.15, 0); controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
renderer.domElement.addEventListener("pointerdown", () => { controls.autoRotate = false; });
renderer.domElement.addEventListener("pointerup", () => { window.setTimeout(() => { controls.autoRotate = true; }, 6500); });

scene.add(new THREE.HemisphereLight(0xdceaff, 0x24392d, 1.9));
const key = new THREE.DirectionalLight(0xffedc8, 3.35); key.position.set(-5, 10, 7); key.castShadow = true; scene.add(key);
const fill = new THREE.PointLight(0x75baff, 17, 22); fill.position.set(5, 4, -4); scene.add(fill);
const warm = new THREE.PointLight(0xffc96e, 23, 16); warm.position.set(0, 5, 3); scene.add(warm);

const tree = new THREE.Group(); scene.add(tree);
const greens = [0x0c5038,0x126743,0x19774d,0x0b4632].map(c => new THREE.MeshStandardMaterial({color:c,roughness:.88}));
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.2,.31,1.5,12), new THREE.MeshStandardMaterial({color:0x62401f,roughness:1}));
trunk.position.y=.75; trunk.castShadow=true; tree.add(trunk);

// Realistic fir silhouette: layered boughs with thousands of individual needle meshes.
// InstancedMesh keeps the detailed foliage lightweight enough for desktop and mobile.
const needleGeometry = new THREE.ConeGeometry(.018, .34, 5, 1);
needleGeometry.translate(0, .17, 0);
const needleMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff, vertexColors: true, roughness: .72, metalness: .02
});
const needleCount = 8 * 18 * 58;
const needles = new THREE.InstancedMesh(needleGeometry, needleMaterial, needleCount);
needles.castShadow = true;
needles.receiveShadow = true;
const dummy = new THREE.Object3D();
const needlePalette = [new THREE.Color(0x0b4b35), new THREE.Color(0x126b48), new THREE.Color(0x1b8053), new THREE.Color(0x27764d), new THREE.Color(0x0a3d2d)];
let needleIndex = 0;
for (let layer = 0; layer < 8; layer++) {
  const y = 1.18 + layer * .61;
  const radius = 2.55 - layer * .285;
  const branchCount = 18;
  for (let j = 0; j < branchCount; j++) {
    const angle = j / branchCount * Math.PI * 2 + layer * .17;
    const outward = new THREE.Vector3(Math.cos(angle), -.12, Math.sin(angle)).normalize();
    const startPoint = new THREE.Vector3(Math.cos(angle) * .12, y, Math.sin(angle) * .12);
    const branchLength = radius * (.91 + Math.random() * .06);
    const endPoint = startPoint.clone().add(outward.clone().multiplyScalar(branchLength));
    // A fine woody branch under each spray of needles.
    const branchVector = endPoint.clone().sub(startPoint);
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(.025, .055, branchVector.length(), 6),
      new THREE.MeshStandardMaterial({ color: 0x49351f, roughness: .95 })
    );
    branch.position.copy(startPoint).add(endPoint).multiplyScalar(.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), branchVector.clone().normalize());
    branch.castShadow = true;
    tree.add(branch);

    // Needle sprays are arranged along each bough, pointing outward and slightly downward.
    for (let k = 0; k < 58; k++) {
      const along = .12 + Math.random() * .86;
      const center = startPoint.clone().lerp(endPoint, along);
      const side = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
      center.addScaledVector(side, (Math.random() - .5) * .19);
      center.y += (Math.random() - .5) * .16;
      const direction = outward.clone()
        .add(new THREE.Vector3((Math.random() - .5) * .72, -.25 - Math.random() * .55, (Math.random() - .5) * .72))
        .normalize();
      const needleLength = .72 + Math.random() * .62;
      dummy.position.copy(center);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      dummy.rotateY(Math.random() * Math.PI * 2);
      dummy.scale.setScalar(needleLength);
      dummy.updateMatrix();
      needles.setMatrixAt(needleIndex, dummy.matrix);
      needles.setColorAt(needleIndex, needlePalette[Math.floor(Math.random() * needlePalette.length)]);
      needleIndex++;
    }
  }
}
needles.count = needleIndex;
needles.instanceMatrix.needsUpdate = true;
if (needles.instanceColor) needles.instanceColor.needsUpdate = true;
tree.add(needles);

const starShape=new THREE.Shape();
for(let i=0;i<10;i++){const r=i%2===0?.55:.25,a=Math.PI/2+i*Math.PI/5,x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?starShape.moveTo(x,y):starShape.lineTo(x,y);}
starShape.closePath();
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.12,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035}),new THREE.MeshStandardMaterial({color:0xffdf87,emissive:0xffb936,emissiveIntensity:1.6,metalness:.65,roughness:.25}));
star.position.y=6.25; tree.add(star);
const starLight=new THREE.PointLight(0xffd477,28,5); starLight.position.set(0,6.35,0); tree.add(starLight);

// Golden spiral and tiny warm bulbs.
const spiralPoints=[];
for(let i=0;i<240;i++){const t=i/239,a=t*Math.PI*2*5,r=2.48*(1-t)+.18;spiralPoints.push(new THREE.Vector3(Math.cos(a)*r,1.2+t*4.9,Math.sin(a)*r));}
tree.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPoints),480,.016,5,false),new THREE.MeshStandardMaterial({color:0xd5ad60,metalness:.8,roughness:.3,emissive:0x5c3a0d,emissiveIntensity:.35})));
const bulbs=[];
const bulbMaterials = [
  new THREE.MeshStandardMaterial({color:0xfff7df, emissive:0xfff0c7, emissiveIntensity:2.5, roughness:.18}),
  new THREE.MeshStandardMaterial({color:0xffd477, emissive:0xffbd4b, emissiveIntensity:2.25, roughness:.2})
];
const bulbGeometry = new THREE.SphereGeometry(.045, 12, 10);
const bulbGlowLights=[];
for(let i=0;i<240;i++){
  const p=spiralPoints[Math.round(i/239*239)];
  const b=new THREE.Mesh(bulbGeometry,bulbMaterials[i%2]);
  b.position.copy(p); b.userData.phase=Math.random()*Math.PI*2; tree.add(b); bulbs.push(b);
  if(i%14===0){const glow=new THREE.PointLight(i%2?0xffc96a:0xfff1d4,2.1,1.65);glow.position.copy(p);tree.add(glow);bulbGlowLights.push(glow);}
}

// Ornaments.
const ornamentMats=[0xb91f32,0xd8b66e,0x0c684d,0xf1eadc,0x986a28].map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.72,roughness:.2}));
for(let i=0;i<52;i++){
  const t=.1+Math.random()*.84,a=Math.random()*Math.PI*2,r=2.43*(1-t)+.25;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.105+Math.random()*.065,18,14),ornamentMats[i%ornamentMats.length]);
  ball.position.set(Math.cos(a)*r,1.3+t*4.65,Math.sin(a)*r);ball.castShadow=true;tree.add(ball);
}

// Velvet-red bows.
const bows=[];
for(let i=0;i<6;i++){
  const t=.2+i*.12,a=i*2.2,r=2.4*(1-t)+.28,g=new THREE.Group();
  g.position.set(Math.cos(a)*r,1.35+t*4.65,Math.sin(a)*r);
  const red=new THREE.MeshStandardMaterial({color:0x941629,roughness:.78});
  const left=new THREE.Mesh(new THREE.TorusGeometry(.16,.055,8,18,Math.PI*1.65),red);left.position.x=-.13;left.rotation.z=.5;
  const right=left.clone();right.position.x=.13;right.rotation.z=2.7;
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),red);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.07,.32,4),red);tail.position.set(-.1,-.23,0);tail.rotation.z=.25;
  const tail2=tail.clone();tail2.position.x=.1;tail2.rotation.z=-.25;
  g.add(left,right,knot,tail,tail2);tree.add(g);bows.push(g);
}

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

// Ambient stars and snow particles.
const skyPos=[];for(let i=0;i<430;i++)skyPos.push((Math.random()-.5)*27,Math.random()*16-1,(Math.random()-.5)*18-5);
const skyGeo=new THREE.BufferGeometry();skyGeo.setAttribute("position",new THREE.Float32BufferAttribute(skyPos,3));
scene.add(new THREE.Points(skyGeo,new THREE.PointsMaterial({color:0xdce8ff,size:.03,transparent:true,opacity:.72})));
const snowCount=520,snowPos=new Float32Array(snowCount*3),snowSpeed=[];
for(let i=0;i<snowCount;i++){snowPos[i*3]=(Math.random()-.5)*13;snowPos[i*3+1]=Math.random()*12;snowPos[i*3+2]=(Math.random()-.5)*9;snowSpeed.push(.008+Math.random()*.016);}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute("position",new THREE.BufferAttribute(snowPos,3));
scene.add(new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xffffff,size:.035,transparent:true,opacity:.8})));

// Clickable letter tags.
const letterGroup=new THREE.Group();tree.add(letterGroup);
const cards=[];
const cardColors=[0x174a3a,0x701e2b,0xe9dfc9,0x173b59,0x245b46];
function addCard(wish,index){
  const g=new THREE.Group(),t=.16+(index%8)*.09,a=index*2.399,r=2.42*(1-t)+.27;
  g.position.set(Math.cos(a)*r,1.45+t*4.55,Math.sin(a)*r);g.lookAt(0,g.position.y,0);g.rotateY(Math.PI);
  const backing=new THREE.Mesh(new THREE.BoxGeometry(.48,.67,.045),new THREE.MeshStandardMaterial({color:0xd2b46f,metalness:.55,roughness:.35}));
  const face=new THREE.Mesh(new THREE.BoxGeometry(.43,.62,.04),new THREE.MeshStandardMaterial({color:cardColors[index%cardColors.length],roughness:.75}));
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

$("wishForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!supabase){toast("Website chưa được kết nối Supabase.");return;}
  const sender=$("sender").value.trim(),message=$("message").value.trim();
  if(!sender||!message)return;
  const btn=$("sendBtn");btn.disabled=true;btn.textContent="Đang gửi...";
  const {error}=await supabase.from("wishes").insert({sender,message});
  btn.disabled=false;btn.textContent="Treo thư lên cây ✧";
  if(error){console.error(error);toast("Chưa gửi được thư. Hãy kiểm tra quyền bảng wishes.");return;}
  $("wishForm").reset();closeDialog("writeDialog");toast("Lá thư đã được treo lên cây. Cảm ơn bạn!");await loadWishes();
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
  const p=snowGeo.attributes.position.array;
  for(let i=0;i<snowCount;i++){p[i*3+1]-=snowSpeed[i];p[i*3]+=.0018*Math.sin(t+i);if(p[i*3+1]<-.4){p[i*3+1]=11.5;p[i*3]=(Math.random()-.5)*13;}}
  snowGeo.attributes.position.needsUpdate=true;star.rotation.y=Math.sin(t*.5)*.12;starLight.intensity=34+Math.sin(t*2.2)*8;
  decorationGroup.children.forEach((g,i)=>{if(g.userData.sparkle)g.rotation.y=Math.sin(t*1.2+i)*.035;});
  renderer.render(scene,camera);
}
animate();
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
