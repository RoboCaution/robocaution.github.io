// A single scroll track drives the same mechanism as pointer and keyboard input.
(() => {
  const $ = id => document.getElementById(id);
  const hero = $('overview'), rack = hero.querySelector('.rack');
  const canvas = $('hardware'), target = $('gesture'), next = $('instruction');
  const guide = hero.querySelector('.guide'), title = hero.querySelector('.intro');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = () => {
    hero.classList.add('fallback');
    title.inert = false;
  };
  const T = window.RC3D;
  if (!T || !canvas.getContext('webgl2',{alpha:false,antialias:true})) return fallback();
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(38,1,.65,240);
  scene.background = new T.Color(0x050b12);
  scene.fog = new T.FogExp2(0x051022,.006);
  const studio = new T.RoomEnvironment();
  const env = new T.PMREMGenerator(renderer);
  scene.environment = env.fromScene(studio,.04).texture;
  scene.environmentIntensity = .42;
  studio.dispose();
  env.dispose();
  scene.add(new T.HemisphereLight(0xffffff,0x2d3d63,.44));
  const key = new T.DirectionalLight(0xffefdf,2.17);
  key.position.set(-28,38,32);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-39,right:39,top:36,bottom:-36,near:1,far:115});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536,1536);
  key.shadow.normalBias=.026;
  key.shadow.bias=-.00018;
  key.shadow.radius=2;
  const edge = new T.DirectionalLight(0x76bdff,3.35);
  edge.position.set(2,10,-3);
  const kick = new T.PointLight(0x57acff,280,80);
  kick.position.set(-22,9,9);
  scene.add(key,edge,kick);
  const robot=makeRack(T,scene);
  const ray = new T.Raycaster();
  const {clamp,lerp,smoothstep} = T.MathUtils;
  const v3 = (...p) => new T.Vector3(...p);
  const bound = n => clamp(n,0,1);
  // Control points on the scroll track. Keep a short hold after extraction.
  const cleared=.22, grasped=.38, removed=.706, reveal=.80;
  let progress=0, width=0, height=0, travel=1, top=0, currentStage=-1;
  let pointer=null, tween=null, frame=0, active=true, dirty=true;
  let pose, focus, animStart=performance.now(), orbit=0, pitch=0;
  let mx=0, my=0, driftX=0, driftY=0;

  function screen(position) {
    const p=position.clone().project(camera);
    return {x:(p.x+1)*width/2, y:(1-p.y)*height/2};
  }
  function stageUI(stage) {
    if(stage===currentStage) return;
    currentStage=stage;
    $('step').textContent=['1 / 2','2 / 2','Drive removed'][stage];
    $('hint').textContent=['Drag the yellow cable to the left','Pull the drive toward you','Explore RoboCaution'][stage];
    $('alternate').textContent=stage===2 ? 'Scroll to continue' : 'or scroll to advance';
    $('skip-scene').hidden=stage===2;
    $('watch-swap').hidden=stage!==2;
  }
  function paint() {
    const u=progress;
    const push=bound(u/cleared);
    const reach=smoothstep(u,cleared,.344);
    const grip=smoothstep(u,.338,grasped);
    const pull=bound((u-grasped)/(removed-grasped));
    pose=robot.pose(push,reach,grip,pull,smoothstep(pull,.91,1));
    const t=smoothstep(u,reveal,1);
    const portrait=bound((1.15-camera.aspect)/.7);
    const intro=reduced.matches?1:smoothstep(performance.now()-animStart,0,1650);
    const open=smoothstep(u,.17,.71);
    const angle=(-39 + 15*(1-intro) - 19*open + 7*portrait + orbit + 3*driftX) * Math.PI/180;
    const altitude=(15 + 11*open + pitch + 2*driftY)*Math.PI/180;
    const distance= (51+8*(1-intro)+13*open+19*t) * (1+portrait*.52);
    focus=v3(-5.5 - 1.65*portrait, .7-1.1*portrait, 8.2+21.2*pull+.35*portrait);
    camera.position.setFromSphericalCoords(distance,Math.PI/2-altitude,angle).add(focus);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    const stage = u<cleared-.001 ? 0 : u<removed-.001 ? 1 : 2;
    stageUI(stage);
    const point = stage===0 ? pose.cord : pose.tab;
    const center = screen(point);
    const goal = screen(point.clone().add(stage===0?v3(-5,0,0):v3(0,0,8)));
    target.style.left = center.x+'px';
    target.style.top = center.y+'px';
    target.style.setProperty('--direction',Math.atan2(goal.y-center.y,goal.x-center.x)+'rad');
    target.hidden=!!pointer || stage===2 || (tween && u>cleared-.001 && u<grasped-.001);
    hero.style.setProperty('--title',t);
    hero.style.setProperty('--hints',1-smoothstep(u,reveal,.91));
    hero.classList.toggle('ready-title',t>.84);
    title.inert=t<=.84;
    if (t>.84 && guide.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) {
      title.querySelector('a').focus({preventScroll:true});
    }
    guide.inert=t>.84;
    renderer.render(scene,camera);
  }
  function update(time) {
    frame=0;
    if (!active) return;
    if (tween) {
      const fraction = bound((time-tween.time)/tween.ms);
      const u=lerp(tween.from,tween.to,smoothstep(fraction,0,1));
      if(fraction===1) tween=null;
      moveTo(u);
    }
    driftX=lerp(driftX,mx,.145);
    driftY=lerp(driftY,my,.145);
    const moving=Math.abs(mx-driftX)+Math.abs(my-driftY)>.006;
    const entering=!reduced.matches && time-animStart<=1700;
    if(dirty || moving || entering) paint();
    dirty=false;
    if (tween || moving || entering) wake();
  }
  function wake() {
    dirty=true;
    if(active && !frame) frame=requestAnimationFrame(update);
  }
  function moveTo(u) {
    progress=bound(u);
    window.scrollTo({top:top+travel*progress,behavior:'instant'});
    dirty=true;
  }
  function animateTo(to,ms=650) {
    if(reduced.matches) { tween=null; moveTo(to); }
    else tween={from:progress,to,ms,time:performance.now()};
    wake();
  }
  function onScroll() {
    if(tween || pointer) return;
    const raw=bound((scrollY-top)/travel);
    if (Math.abs(raw-progress)>.51/travel) { progress=raw; wake(); }
  }
  function resize() {
    width=rack.clientWidth; height=rack.clientHeight;
    travel=Math.max(1,hero.offsetHeight-height);
    top=hero.offsetTop-document.querySelector('header').offsetHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2350000/(width*height))));
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    onScroll();
    wake();
  }
  function down(e) {
    if(!pose || pointer || e.button!==0 || !e.isPrimary || progress>reveal) return;
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX-rect.left, y=e.clientY-rect.top;
    const cable=currentStage===0;
    const point=cable?pose.cord:pose.tab;
    const pos=screen(point);
    ray.setFromCamera({x:2*x/width-1,y:1-2*y/height},camera);
    const models=cable?[robot.line]:[robot.disk,...robot.fingers];
    const hit=!!ray.intersectObjects(models,true).length ||
      (Math.abs(x-pos.x)<Math.max(44,width*.043) && Math.abs(y-pos.y)<Math.max(55,height*(cable?.22:.095)));
    if (!hit && e.pointerType==='touch') return;
    const mode=hit && currentStage!==2 ? (cable?'cable':'drive') : 'orbit';
    const end=screen(point.clone().add(v3(0,0,8)));
    const len=Math.hypot(end.x-pos.x,end.y-pos.y);
    pointer={id:e.pointerId,mode,x:e.clientX,y:e.clientY,u:progress,angle:orbit,tilt:pitch,
      vx:(end.x-pos.x)/len,vy:(end.y-pos.y)/len};
    tween=null;
    e.currentTarget.setPointerCapture(e.pointerId);
    rack.classList.add('dragging');
    e.preventDefault();
    wake();
  }
  function move(e) {
    if (!pointer) {
      if(e.pointerType==='mouse' && !reduced.matches && progress<reveal) {
        const rect=canvas.getBoundingClientRect();
        mx=(e.clientX-rect.left)/width*2-1;
        my=1-2*(e.clientY-rect.top)/height;
        wake();
      }
      return;
    }
    if (e.pointerId!==pointer.id) return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if (pointer.mode==='orbit') {
      orbit=clamp(pointer.angle-dx/width*65,-14,22);
      pitch=clamp(pointer.tilt+dy/height*45,-12,15);
    } else if(pointer.mode==='cable') {
      moveTo(clamp(pointer.u-dx/clamp(width*.10,68,160)*cleared,0,cleared));
    } else {
      const along=Math.max(dx*pointer.vx+dy*pointer.vy,dy*.83);
      const distance=clamp(width*.185,105,280);
      moveTo(clamp(Math.max(grasped,pointer.u)+along/distance*(removed-grasped),grasped,removed));
    }
    wake();
  }
  function release(e) {
    if (!pointer || pointer.id!==e.pointerId) return;
    const {mode,u}=pointer;
    pointer=null;
    rack.classList.remove('dragging');
    if(mode==='orbit') { wake(); return; }
    if(e.type==='pointercancel') { animateTo(u,260); return; }
    if(mode==='cable') animateTo(progress>=.47*cleared?grasped:0,680);
    else animateTo(progress>=grasped+.42*(removed-grasped)?removed:grasped,450);
  }
  for(const control of [canvas,target]){
    control.addEventListener('pointerdown',down);
    control.addEventListener('pointermove',move);
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>control.addEventListener(type,release));
  }
  const restart=()=>{orbit=pitch=0;animateTo(0,900);};
  $('reset').onclick=$('replay').onclick=restart;
  next.onclick=()=>animateTo([grasped,removed,1][currentStage],1000);
  $('skip-scene').onclick=()=>animateTo(1,950);
  const interrupt=()=>{if(tween){tween=null; wake();}};
  addEventListener('wheel',interrupt,{passive:true});
  addEventListener('touchstart',interrupt,{passive:true});
  addEventListener('keydown',e=>{if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(e.key)) interrupt();});
  document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]')) interrupt();});
  addEventListener('scroll',onScroll,{passive:true});
  new ResizeObserver(resize).observe(rack);
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    if(active) wake();
  }).observe(hero);
  canvas.addEventListener('webglcontextlost', e=>{e.preventDefault();active=false;fallback();});
  resize();
  animStart=performance.now();
  paint();
})();
