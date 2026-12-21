// The rack uses centimeters. Its drive faces sit on z = 0 and slide along +z.
// All meshes and material maps are built here, including the gripper assembly.
function makeRack(T, scene) {
  const { PI, cos, sin } = Math;
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const mat = (color, metalness = .25, roughness = .48, opts = {}) =>
    new T.MeshStandardMaterial({color, metalness, roughness, ...opts});
  const enamel = mat(0xd7dce1,.19,.32);
  const graphite = mat(0x222933,.68,.32);
  const gunmetal = mat(0x444d59,.78,.34);
  const rubber = mat(0x13161c,.08,.66);
  const black = mat(0x050709,.12,.72);
  const steel = mat(0xa1aeb8,.78,.28);
  const alu = mat(0xc0c7cc,.62,.38);
  const copper = mat(0xdeb163,.76,.34);
  const fiber = mat(0xffb908,.05,.29);
  const blue = mat(0x1265bd,.08,.37);
  const darkBlue = mat(0x103267,.15,.45);
  const luminous = color => new T.MeshBasicMaterial({color, toneMapped:false});
  const red = luminous(0xff2924), green = luminous(0x81ffb1), white = luminous(0xd7f4ff);
  const chassis = new T.Group();
  scene.add(chassis);

  function mesh(group, geo, material, x=0,y=0,z=0) {
    const ob = new T.Mesh(geo,material);
    ob.position.set(x,y,z);
    ob.receiveShadow = ob.castShadow = !material.isMeshBasicMaterial;
    group.add(ob);
    return ob;
  }
  const cache = new Map();
  function box(group, material, x,y,z, w,h,d, r=0) {
    const key = [w,h,d,r].join();
    if (!cache.has(key)) cache.set(key,r ? new T.RoundedBoxGeometry(w,h,d,r>.5?4:1,r) : new T.BoxGeometry(w,h,d));
    return mesh(group,cache.get(key),material,x,y,z);
  }
  function cylinder(group, material, x,y,z, r,h, axis='z', n=32) {
    const ob = mesh(group,new T.CylinderGeometry(r,r,h,n),material,x,y,z);
    if (axis==='z') ob.rotation.x = PI/2;
    if (axis==='x') ob.rotation.z = PI/2;
    return ob;
  }
  function screw(group,x,y,z,r=.16,axis='z') {
    cylinder(group,steel,x,y,z,r,.09,axis,14);
    cylinder(group,rubber,x-(axis==='x'?.055:0),y,z+(axis==='z'?.055:0),r*.58,.02,axis,6);
  }
  function texture(w,h,paint) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  // A small repeating grille texture avoids thousands of individual cutouts.
  const meshMap = texture(64,112,c => {
    c.fillStyle = '#29323e'; c.fillRect(0,0,64,112);
    for(const [x,y] of [[32,28],[0,84],[64,84]]) {
      c.beginPath();
      for(let i=0;i<6;i++) c.lineTo(x+30*sin(PI*i/3),y+30*cos(PI*i/3));
      c.closePath();
      c.strokeStyle='#556577'; c.lineWidth=3; c.stroke();
      c.fillStyle='#04060a'; c.fill();
    }
  });
  function grille(group,x,y,z,w,h) {
    const map=meshMap.clone();
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(w/.48,h/.84);
    mesh(group,new T.PlaneGeometry(w,h),mat(0xffffff,.38,.48,{map}),x,y,z);
  }
  function print(group,str,x,y,z,w,h,color='#c4d2d8') {
    const map=texture(512,128,c=>{
      c.font='bold 88px monospace'; c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle=color; c.fillText(str,256,64,506);
    });
    return mesh(group,new T.PlaneGeometry(w,h),mat(0xffffff,.1,.6,{map,alphaTest:.35}),x,y,z);
  }
  const halo = texture(128,128,c=>{
    const light=c.createRadialGradient(64,64,0,64,64,64);
    light.addColorStop(0,'white'); light.addColorStop(.2,'#ffffff70');
    light.addColorStop(.55,'#ffffff17'); light.addColorStop(1,'#ffffff00');
    c.fillStyle=light;c.fillRect(0,0,128,128);
  });
  function glow(group,x,y,z,color,size) {
    const ob = new T.Sprite(new T.SpriteMaterial({map:halo, color, transparent:true,
      depthWrite:false,blending:T.AdditiveBlending, toneMapped:false}));
    ob.position.set(x,y,z);
    ob.scale.setScalar(size);
    group.add(ob);
    return ob;
  }

  // More racks recede down the aisle. Keep the fine pattern of the
  // distant doors out of focus while the foreground moves past them.
  const aisle=texture(512,1536,(c,w,h)=>{
    c.fillStyle='#060b12';c.fillRect(0,0,w,h);
    c.filter='blur(4px)';
    for(let i=0;i<24;i++){
      const y=i*64;
      const steel=c.createLinearGradient(0,y,0,y+60);
      steel.addColorStop(0,'#405069');steel.addColorStop(.1,'#1a2838');
      steel.addColorStop(.85,'#0c1521');steel.addColorStop(1,'#24344a');
      c.fillStyle=steel;c.fillRect(8,y+4,w-16,56);
      c.fillStyle='#0a121c';c.fillRect(95,y+13,345,36);
      for(let j=0;j<3;j++) {
        if((i*3+j*7)%5<2)continue;
        c.fillStyle=(i+j)%9===1?'#ffa34d':j===1?'#75ffa6':'#71d0ff';
        c.shadowColor=c.fillStyle;c.shadowBlur=18;
        c.fillRect(33+17*j,y+23,7,10);
        if(i%3===1)c.fillRect(465,y+19,8,24);
        c.shadowBlur=0;
      }
    }
  });
  const door=new T.MeshBasicMaterial({map:aisle,color:0x8bafcd,toneMapped:false});
  const distant=new T.Group();
  scene.add(distant);
  for(const x of [-131,-69,68,130,192,254]) {
    box(distant,black,x,0,-39,61,183,42);
    mesh(distant,new T.PlaneGeometry(54,178),door,x,0,-17.95);
    for(const d of [-1,1]) {
      box(distant,graphite,x+d*28,0,-17.9,2.3,181,1.2,.33);
      box(distant,darkBlue,x+d*27,0,-17.15,.17,179,.3);
    }
  }
  for(let i=0;i<8;i++){
    const color=i%3===2 ? 0x32c991:0x42a5ff;
    glow(distant,43+60*(i%2),12*i-32,-16,color,2.7).material.opacity=.47;
  }

  // Cabinet rails, slotted equipment and the open backplane of the failed bay.
  box(chassis,black,0,0,-26,65,160,12);
  for (const sign of [-1,1]) {
    const x=sign*27;
    box(chassis,graphite,x,0,-8,4,126,17,.25);
    box(chassis,gunmetal,x,0,.7,3.9,125,.55,.12);
    box(chassis,graphite,sign*30.5,0,-9,3,130,24,.18);
    box(chassis,steel,sign*29.4,0,3.03,.14,129,.05);
    for(let i=-10;i<=10;i++) {
      box(chassis,black,x,i*4.4,1.01,1.04,1.2,.1);
      screw(chassis,x,i*4.4+2.1,1.08,.57);
    }
    box(chassis,graphite,0,sign*9,-10,50,13.15,19,.25);
    for(let k=0;k<3;k++) {
      const y=sign*(4.55+4.34*k);
      box(chassis,gunmetal,0,y,-.55,49.8,4.22,.61,.1);
      box(chassis,rubber,0,y,-.17,49.2,3.92,.21,.08);
      grille(chassis,0,y,-.055,42,3.22);
      for(const side of [-1,1]) {
        for(let j=-1;j<=1;j++) {
          const X=side*22.6+j*.69;
          box(chassis,black,X,y,.01,.48,.93,.17,.07);
          if ((k+j+2)%3) {
            box(chassis,(k+j)%2 ? green : white,X,y,.13,.22,.46,.1,.04);
            glow(chassis,X,y,.21,0x36eeba,1.8);
          }
        }
      }
    }
    for (let k=0;k<5;k++) {
      const y = sign*(23.6+k*5.2);
      box(chassis,graphite,0,y,-9.7,50,5.06,21,.25);
      grille(chassis,0,y,.82,40,3.85);
      box(chassis,gunmetal,-22,y,1.1,3.1,3.9,.9,.26);
      box(chassis,green,22,y,.95,1.8,.23,.4);
      glow(chassis,22,y,1.3,0x57ffa8,3.4);
    }
    box(chassis,gunmetal,0,2.03*sign,-8,49.9,.7,16.7,.12);
    box(chassis,steel,0,1.71*sign,.25,44.4,.13,.19,.03);
    for(const x of [-23.6,23.6]) {
      box(chassis,gunmetal,x,0,-7,2.7,3.32,14.5,.06);
      screw(chassis,x,0,.28,.4);
    }
  }
  for(let j=0;j<=4;j++) box(chassis,gunmetal,j*11-22,0,-8,.39,3.35,16.4,.055);
  box(chassis,black,-5.5,0,-16.4,10.6,3.3,.34);
  box(chassis,copper,-5.5,0,-16.18,5,.55,.12);
  for (const x of [-5.5-5,-5.5+5]) box(chassis,steel,x,-1.4,-8,.24,.25,15.8);

  const disk = new T.Group();
  disk.name='Failed drive and carrier';
  const bay=-5.5;
  scene.add(disk);
  disk.position.x=bay;
  for (let i=0;i<4;i++) {
    const x=i*11-16.5;
    const group=i===1 ? disk : new T.Group();
    if(i!==1){group.position.x=x;chassis.add(group);}
    box(group,graphite,0,0,-.42,10.2,2.8,1.4,.16);
    box(group,gunmetal,0,0,.27,10.05,2.65,.25,.11);
    for (const s of [-1,1]) {
      box(group,black,s*3.25,0,.407,3.21,2.28,.12,.06);
      for(let j=0;j<5;j++) box(group,graphite,s*3.25,-.92+j*.37,.54,3.17,.13,.25,.04);
    }
    box(group,rubber,0,0,.5,3.15,2.28,.36,.17);
    box(group,alu,0,0,1.55,3,1.2,2.42,.14);
    for(let j=-2;j<=2;j++) box(group,graphite,j*.43,0,2.764,.16,.78,.06,.024);
    box(group,i===1?red:green,-4.04,.83,.54,.89,.22,.2,.07);
    glow(group,-4,.85,.69,i===1?0xff2804:0x39ff8a,2.1);
    print(chassis,'0'+(i+1),x+3.9,2.04,.37,2.9,.84);
  }
  box(disk,steel,0,0,-8.4,10.14,2.58,14.9,.16);
  box(disk,alu,0,1.32,-8.46,9.66,.14,14.32,.07);
  for(const sign of [-1,1]) {
    box(disk,graphite,sign*5.06,0,-8.42,.15,2.5,14.7,.055);
    for (const z of [-2,-6,-11,-15]) {
      cylinder(disk,steel,5.14*sign,0,z,.35,.09,'x',20);
      cylinder(disk,black,5.21*sign,0,z,.17,.07,'x',6);
      cylinder(disk,gunmetal,4.4*sign,1.4,z,.19,.045,'y',10);
    }
  }
  const label = texture(512,664,(c,w,h) => {
    c.fillStyle='#e8e9e5';c.fillRect(0,0,w,h);
    c.fillStyle='#18232c';c.fillRect(25,25,w-50,92);
    c.fillStyle='white';c.font='bold 46px Arial';c.fillText('RoboCaution',42,87);
    c.fillStyle='#212630';c.font='bold 39px monospace';c.fillText('RC-03    HDD',25,182);
    c.font='25px monospace';c.fillText('SERIAL   RC4H-32016',25,232);
    for (let k=0;k<105;k++) c.fillRect(25+4.3*k,262,1+(k*17)%3,84);
    for(let k=0;k<12;k++) c.fillRect(25,386+15*k,284+(k*77)%156,6);
    c.font='bold 31px monospace';c.fillText('SAS   /   12 Gb/s',25,625);
  });
  const sticker=mesh(disk,new T.PlaneGeometry(7.2,9.34), mat(0xffffff,.02,.6,{map:label}),0,1.404,-8.7);
  sticker.rotation.x=-PI/2;
  box(chassis,rubber,bay,2.02,.49,6.6,.8,.54,.12);
  box(chassis,red,bay,2.05,.79,5.95,.45,.19,.07);
  box(chassis,luminous(0xffada5),bay,2.05,.9,5.67,.108,.05);
  const faultGlow=glow(scene,bay,2.1,1,0xff1900,9);
  faultGlow.scale.x=13;
  const fault=new T.PointLight(0xff1c09,25,9,2);
  fault.position.set(bay,2.1,1.7);
  scene.add(fault);

  // The central cord has 16 straight spans and a constant rest length.
  // Rotate its bow around the chord to trade forward slack for lateral travel.
  const cordXs=[-22.8,-15.25,-8.5,1.45,13.5];
  const target=cordXs[2];
  for(const s of [-1,1]) {
    const y=s*18.32;
    box(chassis,graphite,0,y,-5,55.5,5.1,16,.18);
    box(chassis,gunmetal,0,y,3.06,55,4.78,.4,.14);
    box(chassis,black,0,y,3.25,52.75,3.9,.17,.07);
    for(const x of [...cordXs,...Array.from({length:20},(_,i)=>i*2.6-24.7).filter(x=>cordXs.every(a=>Math.abs(x-a)>2.18))]) {
      box(chassis,steel,x,y,3.36,2.03,1.8,.21,.06);
      box(chassis,black,x,y,3.48,1.75,1.49,.1);
      for (let k=0;k<6;k++) box(chassis,copper,x-.5+k*.2,y+.34,3.54,.09,.32,.02);
      if (!cordXs.includes(x)) continue;
      box(chassis,darkBlue,x,y,3.89,1.63,1.43,.92,.13);
      box(chassis,blue,x,y-s*.33,4.54,1.44,1.86,1.72,.14);
      box(chassis,darkBlue,x,y-s*.33,5.36,.62,1.24,.22,.08);
      box(chassis,blue,x,y-s*.33,5.5,.37,1,.1,.035);
      cylinder(chassis,blue,x,s*16.49,4.62,.51,1.33,'y');
      for(let k=0;k<4;k++) cylinder(chassis,darkBlue,x,s*(16+k*.21),4.62,.54,.082,'y');
    }
  }
  const cablePoints=Array.from({length:17},()=>vec(0,0,0));
  function cablePath(x,yaw,slack) {
    const angle=slack, r=15.94/sin(angle);
    cablePoints.forEach((p,i)=>{
      const a=angle*(i/8-1);
      const sag=r*(cos(a)-cos(angle));
      p.set(x-sin(yaw)*sag,r*sin(a),4.62+cos(yaw)*sag);
    });
    return new T.CatmullRomCurve3(cablePoints);
  }
  cordXs.forEach((x,i)=>{
    if (x!==target) mesh(chassis,new T.TubeGeometry(cablePath(x,[.32,.41,0,-.33,-.12][i],.566),48,.3,14,false),fiber);
  });
  const line=mesh(scene,new T.TubeGeometry(cablePath(target,0,.608),48,.3,16,false),fiber);
  line.name='Movable fiber';
  line.frustumCulled=false;

  // A parallel-jaw end effector. The finger pads touch the tab at y = ±0.6.
  const hand = new T.Group();
  hand.name='Gripper, wrist and forearm';
  const fingers=[];
  for(const s of [-1,1]) {
    const jaw = new T.Group();
    jaw.name='Finger';
    fingers.push(jaw);
    box(jaw,graphite,0,s*.8,4.2,1.58,1.15,5.45,.19);
    box(jaw,gunmetal,0,s*.82,6.3,2.43,1.97,2.46,.19);
    box(jaw,rubber,0,s*.17,.99,1.9,.34,1.98,.075);
    box(jaw,graphite,0,s*.66,1.15,1.89,.74,2.14,.14);
    for(let i=0;i<6;i++) box(jaw,rubber,-.93,s*.56,.36+i*.29,.08,.35,.12,.02);
    screw(jaw,-.795,s*.85,3.35,.245,'x');
    screw(jaw,-1.22,s*.85,5.94,.34,'x');
    hand.add(jaw);
  }
  box(hand,enamel,0,0,10.48,6.6,16.78,6.15,1.52);
  box(hand,graphite,0,0,7.49,4.22,14.4,.46,.2);
  box(hand,black,0,0,7.23,2.91,13.9,.15,.05);
  box(hand,graphite,-3.26,0,10.5,.16,12.9,1.05,.08);
  box(hand,rubber,-3.36,0,10.5,.06,12.45,.6,.025);
  for (const s of [-1,1]) {
    screw(hand,-3.31,6.19*s,11.9,.24,'x');
    screw(hand,-3.31,6.19*s,9.2,.24,'x');
    screw(hand,0,7.78*s,7.58,.26);
  }
  box(hand,graphite,0,0,13.42,4.75,13.9,.38,.18);
  // Turned wrist parts share the tool axis.
  function lathe(material,profile) {
    const part=mesh(hand,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),material);
    part.rotation.x=PI/2;
    return part;
  }
  lathe(steel,[[0,13.48],[3.05,13.48],[3.31,13.68],[3.31,14.6],[3.14,14.71],[0,14.71]]);
  lathe(graphite,[[0,14.48],[3.5,14.48],[3.66,14.8],[3.75,17.17],[3.62,17.35],[0,17.35]]);
  for(const z of [14.94,16.91]) cylinder(hand,rubber,0,0,z,3.78,.15);
  cylinder(hand,luminous(0x6cdcff),0,0,16.62,3.76,.085);
  for(let i=0;i<10;i++){
    const a=2*PI*i/10;
    const head=cylinder(hand,steel,3.7*cos(a),3.7*sin(a),15.73,.23,.08,'y',10);
    head.rotation.z=a-PI/2;
  }
  lathe(enamel,[[0,17.2],[3.64,17.2],[3.89,17.29],[4.14,17.65],[4.3,18.24],[4.48,20],[4.63,22.38],[4.48,23.69],[4.08,24.75],[3.65,25.47],[2.6,26.35],[0,26.92]]);
  const link=box(hand,enamel,.83,-16.4,27.92,8.62,41.4,8.49,3.96);
  link.rotation.x=-.32;
  cylinder(hand,graphite,-3.67,0,22.28,3.78,2.05,'x',64);
  cylinder(hand,rubber,-4.71,0,22.28,3.52,.18,'x',64);
  cylinder(hand,gunmetal,-4.83,0,22.28,2.24,.24,'x',64);
  cylinder(hand,black,-4.98,0,22.28,1.7,.18,'x',48);
  for(let i=0;i<6;i++) screw(hand,-4.82,2.88*cos(PI*i/3),22.28+2.88*sin(PI*i/3),.145,'x');
  // Recessed trim, a thin gasket and the status bezel at the wrist.
  cylinder(hand,gunmetal,-4.67,0,22.28,3.7,.09,'x',64);
  for (let k=0;k<3;k++) {
    const x=-3.48, y=-7.2-k*.53, z=22.55+k*.17;
    box(hand,graphite,x,y,z,.1,.163,1.1,.04).rotation.x=-.32;
  }
  scene.add(hand);

  // Merge fixed parts by material, keeping articulated groups independent.
  function batch(group, skip=[]) {
    const byMaterial=new Map();
    for(const child of [...group.children]) {
      if(skip.includes(child) || child.isSprite) continue;
      child.updateMatrixWorld();
      child.traverse(ob=>{
        if(!ob.isMesh) return;
        const geometry=ob.geometry.index ? ob.geometry.toNonIndexed() : ob.geometry.clone();
        geometry.applyMatrix4(ob.matrixWorld);
        if(!byMaterial.has(ob.material)) byMaterial.set(ob.material,[]);
        byMaterial.get(ob.material).push(geometry);
      });
      group.remove(child);
    }
    for(const [material,geos] of byMaterial){
      const merged=T.mergeGeometries(geos);
      mesh(group,merged,material);
      geos.forEach(g=>g.dispose());
    }
  }
  batch(chassis);
  batch(distant);
  for(const jaw of fingers) batch(jaw);
  batch(hand,fingers);
  disk.position.x=0;
  batch(disk);
  disk.position.x=bay;
  cache.clear();

  let lastYaw;
  function pose(push,reach,grip,pull,relax) {
    const yaw=1.115*push*(1-relax);
    if(yaw!==lastYaw) {
      const curve=cablePath(target,yaw,.608);
      const next=new T.TubeGeometry(curve,48,.3,16,false);
      line.geometry.dispose();
      line.geometry=next;
      lastYaw=yaw;
    }
    // When the cord is out of the way, align, close and slide on the rails.
    const contact=cablePoints[8];
    const travel=29*pull;
    const blend=(a,b)=>T.MathUtils.lerp(a,b,reach);
    const closed=2.12-1.52*grip;
    hand.position.set(blend(contact.x+1.26,bay),blend(2.78,0),blend(contact.z-.85, .56)+travel);
    fingers[0].position.y=-closed;
    fingers[1].position.y=closed;
    disk.position.z=travel;
    fault.intensity=27*(1-pull)+1;
    faultGlow.material.opacity=.94-.75*pull;
    return {cord:contact, tab:vec(bay,0,2.76+travel)};
  }
  return {pose, line, disk, fingers};
}
