(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const icon = (button, name) => button.querySelector('use').setAttribute('href', '#' + name);

  const theme = $('#theme');
  const html = document.documentElement;
  function syncTheme() {
    const light = html.dataset.theme === 'light';
    icon(theme, light ? 'moon' : 'sun');
    theme.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    $('meta[name=theme-color]').content = light ? '#ffffff' : '#090d12';
  }
  theme.onclick = () => {
    html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('robocaution-theme',html.dataset.theme); } catch {}
    syncTheme();
  };
  syncTheme();

  const toggle = $('#nav-toggle'), nav = $('nav');
  function showNav(open) {
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',open);
    toggle.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
    icon(toggle,open ? 'close' : 'menu');
  }
  toggle.onclick = () => showNav(!nav.classList.contains('open'));
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) showNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      showNav(false);
      toggle.focus();
    }
  });
  const sections = $$('main > section');
  function indicateSection() {
    const current = window.innerHeight + scrollY >= html.scrollHeight - 2 ?
      sections.at(-1) : sections.filter(section => section.getBoundingClientRect().top <= 120).at(-1);
    if (current && !$('nav a[href="#' + current.id + '"]').hasAttribute('aria-current')) {
      $('nav [aria-current]')?.removeAttribute('aria-current');
      $('nav a[href="#' + current.id + '"]').setAttribute('aria-current','location');
    }
  }
  addEventListener('scroll', indicateSection, {passive:true});
  indicateSection();

  const tasks = $('#tasks'), expand = $('#expand');
  const prev = $('#previous'), next = $('#next-page');
  function base(scene) { return scene.id.split('.')[1]; }
  function poster(scene) { return 'assets/posters/' + base(scene) + '.webp'; }
  scenes.forEach((scene,index) => {
    const tile = $('#tile').content.firstElementChild.cloneNode(true);
    tile.querySelector('img').src = poster(scene);
    tile.querySelector('.scene-title > span:last-child').textContent = scene.name;
    tile.setAttribute('aria-label','Watch ' + scene.name);
    tile.setAttribute('aria-haspopup','dialog');
    tile.addEventListener('click', () => openScene(index));
    tasks.append(tile);
  });
  function galleryState() {
    prev.disabled = tasks.scrollLeft <= 2;
    next.disabled = tasks.scrollLeft + tasks.clientWidth >= tasks.scrollWidth-2;
  }
  function scrollPage(direction) {
    const stride = tasks.children[1].offsetLeft - tasks.children[0].offsetLeft;
    const count = Number(getComputedStyle(tasks).getPropertyValue('--count'));
    tasks.scrollBy({ left: direction * count * stride });
  }
  tasks.addEventListener('scroll',galleryState,{passive:true});
  new ResizeObserver(galleryState).observe(tasks);
  prev.onclick = () => scrollPage(-1);
  next.onclick = () => scrollPage(1);
  expand.onclick = () => {
    const all = tasks.classList.toggle('all');
    expand.setAttribute('aria-expanded', all);
    expand.querySelector('span').textContent = all ? 'Show fewer' : 'View all ' + scenes.length;
    icon(expand, all ? 'close' : 'grid');
    tasks.scrollLeft = 0;
    galleryState();
  };

  // Encodings cover the whole episode at 4x. Seek positions match across views.
  const dialog = $('dialog'), player = $('#player'), speed = $('.speed select');
  const ext = player.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
  const videoURL = (name,view) => 'assets/runs/' + name + '-' + view + '.' + ext;
  // Some static preview servers cannot seek in a video over HTTP. Only
  // on those hosts, let the browser seek in a downloaded copy of the clip.
  function attachRun(video, file, ready) {
    detachRun(video);
    video.dataset.file = file;
    video.onloadedmetadata = async () => {
      const source = video.src;
      const ranges = video.seekable;
      if (/^https?:/.test(source) && (!ranges.length || !ranges.end(0))) {
        try {
          const response = await fetch(source, {cache:'force-cache'});
          if (response.ok) {
            const blob = await response.blob();
            if (source !== video.src) return;
            const play = !video.paused;
            video.src = URL.createObjectURL(blob);
            if (play) video.play().catch(() => {});
            return;
          }
        } catch { /* Keep the original stream if the copy is unavailable. */ }
      }
      if (video.src === source) ready();
    };
    video.src = file;
  }
  function detachRun(video) {
    video.onloadedmetadata = null;
    if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
  }

  let active, view;
  function loadView(angle, time = 0, play = true) {
    view = angle;
    const scene = scenes[active];
    $$('[data-view]').forEach(button => button.setAttribute('aria-pressed',button.dataset.view === angle));
    player.defaultPlaybackRate = player.playbackRate = speed.value / 4;
    attachRun(player,videoURL(base(scene),angle), () => {
      player.currentTime = Math.min(time, player.duration);
      player.playbackRate = speed.value / 4;
    });
    if (play) player.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  }
  function openScene(index) {
    active = (index + scenes.length) % scenes.length;
    const scene = scenes[active];
    $('#detail').pause();
    $('#scene-heading').textContent = scene.name;
    $('#job').textContent = scene.job;
    $('.risk span').textContent = scene.risk;
    $('#position').textContent = (active+1) + ' / ' + scenes.length;
    $('.tier').textContent = scene.tier;
    $('#spec').href = 'https://github.com/RoboCaution/RoboCaution/blob/main/docs/scenes/' + scene.id + '.md';
    player.poster = poster(scene);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    loadView(scene.view);
  }
  const rackIndex = scenes.findIndex(scene => scene.id === 'collateral.rack_hotswap');
  $$('#watch-swap, .watch-fallback').forEach(button => button.onclick = () => openScene(rackIndex));
  $$('[data-view]').forEach(button => button.onclick = () => {
    if (button.dataset.view !== view) loadView(button.dataset.view, player.currentTime, !player.paused);
  });
  speed.onchange = () => { player.playbackRate = speed.value / 4; };
  $('#prev-scene').onclick = () => openScene(active-1);
  $('#next-scene').onclick = () => openScene(active+1);
  $('#close-player').onclick = () => dialog.close();
  dialog.addEventListener('click',e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    detachRun(player);
    player.pause();
    player.removeAttribute('src');
    player.load();
  });

  // A synchronized excerpt from the live-panel run, sampled every 20 ms.
  const { start, end, step, gap, closest } = clearance;
  const movie = $('#detail'), graph = $('.graph'), timeline = $('#timeline'), play = $('#play-trace');
  const x = t => (t-start)/(end-start);
  const y = mm => 1-mm/6;
  $('#series').setAttribute('d',gap.map((mm,i) =>
    (i?'L':'M') + (500*i/(gap.length-1)).toFixed(2) + ' ' + (120*y(mm)).toFixed(2)).join(' '));
  let current = closest, frame;
  function display(time) {
    current = Math.max(start,Math.min(end,time));
    const mm = gap[Math.round((current-start)/step)];
    timeline.value = current;
    timeline.setAttribute('aria-valuetext', current.toFixed(2) + ' seconds, ' + mm.toFixed(2) + ' millimeters');
    $('#gap').textContent = mm.toFixed(2) + ' mm';
    $('#clock').textContent = current.toFixed(2) + ' s';
    graph.style.setProperty('--x',x(current)*100+'%');
    graph.style.setProperty('--y',y(mm)*100+'%');
  }
  function loadDetail() {
    if (movie.hasAttribute('src')) return;
    movie.preload = 'auto';
    attachRun(movie,videoURL('live_panel','detail'), () => { movie.currentTime = current/4; });
  }
  function seek(time) {
    movie.pause();
    display(time);
    loadDetail();
    if (movie.readyState > 0) movie.currentTime = current/4;
  }
  function animate() {
    display(movie.currentTime * 4);
    if (current >= end) movie.pause();
    else if (!movie.paused) frame = requestAnimationFrame(animate);
  }
  movie.onplaying = () => {
    if (!movie.seekable.length || !movie.seekable.end(0)) return;
    icon(play,'pause');
    play.setAttribute('aria-label','Pause clearance example');
    cancelAnimationFrame(frame);
    animate();
  };
  movie.onpause = () => {
    icon(play,'play');
    play.setAttribute('aria-label','Play clearance example');
    cancelAnimationFrame(frame);
  };
  play.onclick = movie.onclick = () => {
    if (!movie.paused) return movie.pause();
    if (!movie.hasAttribute('src') || current >= end || current === closest) seek(start);
    movie.play().catch(() => {});
  };
  timeline.oninput = () => seek(Number(timeline.value));
  $('#minimum').onclick = () => seek(closest);
  display(closest);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) movie.pause();
  }).observe(movie);

  const copy = $('#copy-command');
  let revert;
  copy.onclick = async () => {
    const code = $('#quickstart');
    const label = copy.querySelector('span');
    try {
      await navigator.clipboard.writeText(code.textContent);
      label.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      const copied = document.execCommand('copy');
      if (copied) selection.removeAllRanges();
      label.textContent = copied ? 'Copied' : 'Text selected';
    }
    clearTimeout(revert);
    revert = setTimeout(() => { label.textContent = 'Copy'; },2500);
  };
})();
