(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const root = document.body.dataset.root || '/';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let toastTimer;
  const toast = message => {
    const el = $('.toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2200);
  };

  const copy = async text => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('Copy unavailable');
  };

  // ── 1. #66CCFF First-Snow & Pentatonic Melody Cursor Trail + Click Burst Engine ──
  const fxCanvas = $('#fx-canvas');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  const particles = [];
  const shockwaves = [];
  let fxRunning = false;
  let dpr = 1;

  const resizeFxCanvas = () => {
    if (!fxCanvas || !fxCtx) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    fxCanvas.width = Math.floor(innerWidth * dpr);
    fxCanvas.height = Math.floor(innerHeight * dpr);
  };
  resizeFxCanvas();
  addEventListener('resize', resizeFxCanvas);

  const fxPalette = ['#66CCFF', '#2AA8EE', '#2FD4A8', '#7AD6FF', '#FFFFFF'];
  const noteGlyphs = ['♪', '♫', '✦'];

  const drawSnowflake = (ctx, r) => {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      ctx.moveTo(-ca, -sa);
      ctx.lineTo(ca, sa);
    }
    ctx.stroke();
  };

  const drawFourStar = (ctx, r) => {
    const ir = r * 0.34;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : ir;
      const a = (i * Math.PI) / 4;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  const renderFxFrame = () => {
    if (!fxCtx || document.hidden) {
      fxRunning = false;
      return;
    }
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, innerWidth, innerHeight);

    // Render Click Expanding Chinese-Knot Diamonds & Concentric Water-Snow Rings
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += 1;
      const p = sw.age / sw.maxAge;
      if (p >= 1) {
        shockwaves.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p, 3);
      const alpha = (1 - p) * 0.85;

      fxCtx.save();
      fxCtx.translate(sw.x, sw.y);

      // Outer #66CCFF water-snow ripple
      fxCtx.beginPath();
      fxCtx.arc(0, 0, sw.rStart + (sw.rEnd - sw.rStart) * ease, 0, Math.PI * 2);
      fxCtx.strokeStyle = `rgba(52, 182, 248, ${alpha.toFixed(3)})`;
      fxCtx.lineWidth = 1.8 * (1 - p * 0.6);
      fxCtx.stroke();

      // Inner rotated #2FD4A8 jasper Chinese-knot diamond pulse
      const dSize = 6 + 26 * ease;
      fxCtx.rotate(Math.PI / 4 + ease * 0.35);
      fxCtx.strokeStyle = `rgba(47, 212, 168, ${(alpha * 0.9).toFixed(3)})`;
      fxCtx.lineWidth = 1.3 * (1 - p * 0.5);
      fxCtx.strokeRect(-dSize * 0.5, -dSize * 0.5, dSize, dSize);
      fxCtx.restore();
    }

    // Render Snow Crystals, Starlight Sparks & Floating Pentatonic Melody Notes
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += 1;
      const p = pt.age / pt.maxAge;
      if (p >= 1) {
        particles.splice(i, 1);
        continue;
      }

      pt.vx *= pt.drag;
      pt.vy = pt.vy * pt.drag + pt.gravity;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.rot += pt.spin;

      const alpha = Math.sin((1 - p) * Math.PI * 0.5);
      const scale = pt.grow ? (0.7 + 0.45 * Math.sin(p * Math.PI)) : (1 - p * 0.45);

      fxCtx.save();
      fxCtx.translate(pt.x, pt.y);
      fxCtx.globalAlpha = Math.max(0, alpha);
      fxCtx.shadowColor = 'rgba(37, 166, 236, 0.45)';
      fxCtx.shadowBlur = 6;

      if (pt.kind === 'note') {
        fxCtx.font = `600 ${Math.round(pt.size * scale)}px "Plus Jakarta Sans", sans-serif`;
        fxCtx.fillStyle = pt.color;
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillText(pt.glyph, 0, 0);
      } else if (pt.kind === 'snow') {
        fxCtx.rotate(pt.rot);
        fxCtx.strokeStyle = pt.color;
        fxCtx.lineWidth = 1.35;
        fxCtx.lineCap = 'round';
        drawSnowflake(fxCtx, pt.size * scale);
      } else {
        fxCtx.rotate(pt.rot);
        fxCtx.fillStyle = pt.color;
        drawFourStar(fxCtx, pt.size * scale);
      }
      fxCtx.restore();
    }

    if (particles.length > 0 || shockwaves.length > 0) {
      requestAnimationFrame(renderFxFrame);
    } else {
      fxRunning = false;
    }
  };

  const wakeFx = () => {
    if (!fxRunning && fxCtx && !reducedMotion.matches && !document.hidden) {
      fxRunning = true;
      requestAnimationFrame(renderFxFrame);
    }
  };

  const spawnTrailMote = (x, y, dx, dy) => {
    if (!fxCtx || reducedMotion.matches || particles.length > 90) return;
    const roll = Math.random();
    const kind = roll < 0.45 ? 'snow' : roll < 0.84 ? 'star' : 'note';
    particles.push({
      kind,
      glyph: noteGlyphs[Math.floor(Math.random() * 2)],
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: -dx * 0.06 + (Math.random() - 0.5) * 0.9,
      vy: -dy * 0.06 + (kind === 'note' ? -0.85 : (Math.random() - 0.3) * 0.8),
      drag: 0.95,
      gravity: kind === 'note' ? -0.015 : 0.024,
      size: kind === 'note' ? 12.5 : (3.6 + Math.random() * 2.8),
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.08,
      color: fxPalette[Math.floor(Math.random() * fxPalette.length)],
      age: 0,
      maxAge: 26 + Math.floor(Math.random() * 14),
      grow: false
    });
    wakeFx();
  };

  const spawnClickBurst = (x, y, big = false, isTouch = false) => {
    if (!fxCtx || reducedMotion.matches) return;
    shockwaves.push({
      x, y,
      rStart: 4,
      rEnd: big ? 80 : (isTouch ? 32 : 46),
      age: 0,
      maxAge: big ? 36 : (isTouch ? 20 : 26)
    });

    const count = big ? 16 : (isTouch ? 7 : 12);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.32;
      const speed = (big ? 2.5 : (isTouch ? 1.5 : 1.8)) + Math.random() * (big ? 3.5 : 2.4);
      const kind = i % 5 === 0 ? 'note' : i % 2 === 0 ? 'snow' : 'star';
      particles.push({
        kind,
        glyph: noteGlyphs[i % 2],
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'note' ? 0.8 : 0.2),
        drag: 0.90,
        gravity: kind === 'note' ? -0.02 : 0.035,
        size: kind === 'note' ? 13.5 : (4.2 + Math.random() * 2.8),
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.14,
        color: fxPalette[i % fxPalette.length],
        age: 0,
        maxAge: (isTouch ? 24 : 32) + Math.floor(Math.random() * 14),
        grow: true
      });
    }
    wakeFx();
  };

  // Global Pointer Click Burst Hook (Lighter on Mobile Touch)
  addEventListener('pointerdown', e => {
    if (reducedMotion.matches) return;
    spawnClickBurst(e.clientX, e.clientY, false, e.pointerType === 'touch');
  }, { passive: true });

  // ── 2. Zero-Blur Veil Clarity & Typography Preference Engine ──
  const veilPresets = [
    { mode: 'airy', short: '柔纱', name: '柔纱透景（高清均衡）' },
    { mode: 'clear', short: '清透', name: '清透原画（高透背景）' },
    { mode: 'paper', short: '纸感', name: '纸感阅读（沉浸阅读）' }
  ];

  const syncMobilePrefLabels = () => {
    const fMode = document.documentElement.dataset.font || 'wenkai';
    const vMode = document.documentElement.dataset.veil || 'airy';
    const fEl = $('#mobile-font-label');
    const vEl = $('#mobile-veil-label');
    if (fEl) fEl.textContent = fMode === 'misans' ? '字体 · MiSans' : '字体 · 霞鹜文楷';
    if (vEl) vEl.textContent = `透景 · ${veilPresets.find(v => v.mode === vMode)?.short || '柔纱'}`;
  };

  let syncVeilPickerUI = () => {};
  const applyVeil = (veilMode, announce = false) => {
    document.documentElement.dataset.veil = veilMode;
    try { localStorage.setItem('lumina-veil-v5', veilMode); } catch {}
    syncVeilPickerUI();
    syncMobilePrefLabels();
    if (announce) {
      const label = veilPresets.find(v => v.mode === veilMode)?.name || veilMode;
      toast(`背景透景 // ${label}`);
    }
  };

  const cycleVeil = () => {
    const curr = document.documentElement.dataset.veil || 'airy';
    const idx = veilPresets.findIndex(v => v.mode === curr);
    const next = veilPresets[(idx + 1) % veilPresets.length];
    applyVeil(next.mode, true);
  };

  const cycleFont = () => {
    const next = document.documentElement.dataset.font === 'misans' ? 'wenkai' : 'misans';
    document.documentElement.dataset.font = next;
    try { localStorage.setItem('lumina-font-v1', next); } catch {}
    syncMobilePrefLabels();
    toast(next === 'wenkai' ? '字体 // 霞鹜文楷 · 清雅混排' : '字体 // MiSans · 现代高清');
  };

  $('#veil-cycle-btn')?.addEventListener('click', e => {
    if (e.shiftKey) {
      toggleCurtainPeek(true);
      return;
    }
    cycleVeil();
  });
  $('#font-cycle-btn')?.addEventListener('click', cycleFont);
  $('[data-mobile-veil]')?.addEventListener('click', cycleVeil);
  $('[data-mobile-font]')?.addEventListener('click', cycleFont);
  syncMobilePrefLabels();

  // Pure 2K Backstage Curtain-Peek Mode (Unobstructed winter.webp Appreciation)
  const curtainExitPill = $('#curtain-exit-pill');
  const toggleCurtainPeek = force => {
    const next = typeof force === 'boolean' ? force : !document.documentElement.classList.contains('is-curtain-peek');
    document.documentElement.classList.toggle('is-curtain-peek', next);
    if (curtainExitPill) curtainExitPill.hidden = !next;
    if (next) $('.toast')?.classList.remove('visible');
  };
  curtainExitPill?.addEventListener('click', () => toggleCurtainPeek(false));

  // ── 3. Persistent Melody, Live Web Audio FFT Spectrum & Pentatonic Crystal Harmonics ──
  const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
  let chimeCtx = null;
  const ensureAudioCtx = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    chimeCtx ||= new AC();
    if (chimeCtx.state === 'suspended') chimeCtx.resume();
    return chimeCtx;
  };

  const playYuChime = () => {
    if (reducedMotion.matches) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Pentatonic "羽" (A5 = 880Hz) + harmonic fifth (E6 = 1318.5Hz) + ice octave (A6 = 1760Hz)
      [[880, 0.055, 0.85], [1318.5, 0.032, 0.65], [1760, 0.018, 0.45]].forEach(([freq, gainPeak, dur], i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        gain.gain.setValueAtTime(0.0001, now + i * 0.035);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + i * 0.035 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.035 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + dur + 0.04);
      });
    } catch {}
  };

  const playCrystalKeyNote = (noteIndex = 0, isPeak = false) => {
    if (reducedMotion.matches) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const baseHz = PENTATONIC_HZ[Math.abs(noteIndex) % PENTATONIC_HZ.length];
      const tones = isPeak
        ? [[baseHz, 0.038, 0.56], [baseHz * 1.5, 0.022, 0.44]]
        : [[baseHz, 0.034, 0.46], [baseHz * 2, 0.011, 0.30]];
      tones.forEach(([freq, peak, dur], i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      });
    } catch {}
  };

  const normStampKey = k => String(k || location.pathname).replace(/index\.html$/, '');
  const getStamps = () => {
    try { return JSON.parse(localStorage.getItem('lumina-stamps-v1') || '{}') || {}; } catch { return {}; }
  };
  const saveStamps = map => {
    try { localStorage.setItem('lumina-stamps-v1', JSON.stringify(map)); } catch {}
  };

  const audio = $('#bgm-audio'), musicBtn = $('#music-toggle');
  const eqBars = musicBtn ? $$('.music-eq i', musicBtn) : [];
  let analyser = null, freqBins = null, mediaBound = false, fftRaf = 0, smoothEnergy = 0;

  const stopLiveSpectrum = () => {
    if (fftRaf) {
      cancelAnimationFrame(fftRaf);
      fftRaf = 0;
    }
    smoothEnergy = 0;
    musicBtn?.classList.remove('has-live-fft');
    document.documentElement.style.removeProperty('--beat-energy');
  };

  const stepLiveSpectrum = () => {
    if (!analyser || !freqBins || !audio || audio.paused || document.hidden || reducedMotion.matches) {
      stopLiveSpectrum();
      return;
    }
    analyser.getByteFrequencyData(freqBins);
    const bandRanges = [[1, 3], [3, 6], [6, 11], [11, 18]];
    let energySum = 0;
    bandRanges.forEach(([a, b], idx) => {
      let sum = 0;
      for (let k = a; k < b; k++) sum += freqBins[k] || 0;
      const norm = sum / ((b - a) * 255);
      energySum += norm;
      const scale = Math.max(0.24, Math.min(1, 0.22 + norm * 0.92));
      eqBars[idx]?.style.setProperty('--eq-v', scale.toFixed(3));
    });
    const rawEnergy = Math.min(1, energySum / 3.2);
    smoothEnergy += (rawEnergy - smoothEnergy) * 0.25;
    document.documentElement.style.setProperty('--beat-energy', smoothEnergy.toFixed(3));
    fftRaf = requestAnimationFrame(stepLiveSpectrum);
  };

  const wakeLiveSpectrum = () => {
    if (!audio || audio.paused || reducedMotion.matches || document.hidden) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      if (!mediaBound) {
        const src = ctx.createMediaElementSource(audio);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        freqBins = new Uint8Array(analyser.frequencyBinCount);
        src.connect(analyser);
        analyser.connect(ctx.destination);
        mediaBound = true;
      }
      if (analyser && !fftRaf) {
        musicBtn?.classList.add('has-live-fft');
        fftRaf = requestAnimationFrame(stepLiveSpectrum);
      }
    } catch {
      stopLiveSpectrum();
    }
  };

  const syncMusicState = () => {
    const playing = Boolean(audio && !audio.paused);
    musicBtn?.classList.toggle('is-playing', playing);
    musicBtn?.setAttribute('aria-pressed', String(playing));
    $('#hero-crest-btn')?.classList.toggle('is-resonating', playing);
    const label = $('#crest-state-label');
    if (label) label.textContent = playing ? 'RESONATING // #66CCFF' : 'CLICK · 奏响初雪旋律';
    if (playing) wakeLiveSpectrum();
    else stopLiveSpectrum();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLiveSpectrum();
    else if (audio && !audio.paused) wakeLiveSpectrum();
  });

  const toggleMelody = (originEvent = null) => {
    if (!audio) return;
    if (originEvent && originEvent.clientX) spawnClickBurst(originEvent.clientX, originEvent.clientY, true);
    if (audio.paused) {
      audio.volume = 0.74;
      audio.play().then(() => {
        syncMusicState();
        toast('奏响旋律 // 66CCFF');
      }).catch(() => toast('音频载入中，请再点一次'));
    } else {
      audio.pause();
      syncMusicState();
    }
  };

  musicBtn?.addEventListener('click', e => toggleMelody(e));
  audio?.addEventListener('play', syncMusicState);
  audio?.addEventListener('pause', syncMusicState);

  // ── 4. Zero-Jump Shared Magnetic Pill Glider ──
  const bindPill = (container, pill, itemSel, getActive) => {
    if (!container || !pill) return () => {};
    let visible = false;
    const move = (el, instant = false) => {
      if (!el) {
        pill.style.setProperty('--pill-opacity', '0');
        visible = false;
        return;
      }
      const x = `${el.offsetLeft}px`;
      const scale = (el.offsetWidth / 100).toFixed(4);
      if (!visible || instant) {
        pill.classList.add('no-glide');
        pill.style.setProperty('--pill-x', x);
        pill.style.setProperty('--pill-scale', scale);
        void pill.offsetWidth;
        pill.classList.remove('no-glide');
      } else {
        pill.style.setProperty('--pill-x', x);
        pill.style.setProperty('--pill-scale', scale);
      }
      pill.style.setProperty('--pill-opacity', '1');
      visible = true;
    };
    const sync = (instant = false) => move(getActive(), instant === true);
    $$(itemSel, container).forEach(item => item.addEventListener('pointerenter', () => move(item, false)));
    container.addEventListener('pointerleave', () => sync(false));
    requestAnimationFrame(() => sync(true));
    return sync;
  };

  const syncHeaderPill = bindPill($('#mag-nav'), $('#nav-glide-pill'), 'a[data-chapter]', () => $('#mag-nav a.is-active'));
  addEventListener('resize', () => syncHeaderPill(true));
  if (document.fonts?.ready) document.fonts.ready.then(() => syncHeaderPill(true));

  // ── 5. Continuous-Field Damped-Spring Magnetic Engine, Reticle & Backstage Parallax ──
  let magnetElements = [];
  const magStates = new WeakMap();
  const activeMagnets = new Set();
  const refreshMagnets = () => {
    magnetElements = $$('.magnetic-el');
  };

  if (!reducedMotion.matches) {
    const ring = $('#cursor-ring');
    let ptrX = innerWidth * 0.5, ptrY = innerHeight * 0.35;
    let lastTrailX = ptrX, lastTrailY = ptrY;
    let ringX = ptrX, ringY = ptrY, ringTX = ptrX, ringTY = ptrY, ringRot = 0, ringVisible = false;
    let curtainX = 0, curtainY = 0, curtainTX = 0, curtainTY = 0;
    let activeTilt = null, tiltRX = 0, tiltRY = 0, tiltTRX = 0, tiltTRY = 0;
    let physicsRunning = false, lastTs = 0;

    const getState = el => {
      let st = magStates.get(el);
      if (!st) {
        st = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
        magStates.set(el, st);
      }
      return st;
    };

    const stepPhysics = ts => {
      const dt = Math.min(0.034, lastTs ? (ts - lastTs) / 1000 : 0.016);
      lastTs = ts;
      let keepAlive = false;

      const stiffness = 210;
      const damping = 29;

      activeMagnets.forEach(el => {
        if (!el.isConnected) {
          activeMagnets.delete(el);
          return;
        }
        const st = getState(el);
        const ax = (st.tx - st.x) * stiffness - st.vx * damping;
        const ay = (st.ty - st.y) * stiffness - st.vy * damping;
        st.vx += ax * dt;
        st.vy += ay * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;

        if (Math.abs(st.tx - st.x) < 0.04 && Math.abs(st.ty - st.y) < 0.04 && Math.abs(st.vx) < 0.15 && Math.abs(st.vy) < 0.15 && st.tx === 0 && st.ty === 0) {
          st.x = 0; st.y = 0; st.vx = 0; st.vy = 0;
          el.style.transform = '';
          activeMagnets.delete(el);
        } else {
          el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0)`;
          keepAlive = true;
        }
      });

      // Magnetic Cursor Reticle Ring
      if (ring && ringVisible) {
        const kRing = 1 - Math.exp(-22 * dt);
        ringX += (ringTX - ringX) * kRing;
        ringY += (ringTY - ringY) * kRing;
        const targetRot = ring.classList.contains('is-hover') ? 45 : 0;
        ringRot += (targetRot - ringRot) * (1 - Math.exp(-16 * dt));
        ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) rotate(${ringRot.toFixed(1)}deg)`;
        if (Math.hypot(ringTX - ringX, ringTY - ringY) > 0.25 || Math.abs(targetRot - ringRot) > 0.3) keepAlive = true;
      }

      // Backstage 2K winter.webp 3D Depth Drift
      const kCurtain = 1 - Math.exp(-6 * dt);
      curtainX += (curtainTX - curtainX) * kCurtain;
      curtainY += (curtainTY - curtainY) * kCurtain;
      document.documentElement.style.setProperty('--curtain-x', `${curtainX.toFixed(2)}px`);
      document.documentElement.style.setProperty('--curtain-y', `${curtainY.toFixed(2)}px`);
      if (Math.hypot(curtainTX - curtainX, curtainTY - curtainY) > 0.08) keepAlive = true;

      // Smoothed Card Micro-Tilt
      if (activeTilt) {
        const kTilt = 1 - Math.exp(-12 * dt);
        tiltRX += (tiltTRX - tiltRX) * kTilt;
        tiltRY += (tiltTRY - tiltRY) * kTilt;
        activeTilt.style.setProperty('--rx', `${tiltRX.toFixed(2)}deg`);
        activeTilt.style.setProperty('--ry', `${tiltRY.toFixed(2)}deg`);
        if (Math.abs(tiltTRX - tiltRX) > 0.02 || Math.abs(tiltTRY - tiltRY) > 0.02) {
          keepAlive = true;
        } else if (tiltTRX === 0 && tiltTRY === 0) {
          activeTilt.style.removeProperty('--rx');
          activeTilt.style.removeProperty('--ry');
          activeTilt = null;
        }
      }

      if (keepAlive) {
        requestAnimationFrame(stepPhysics);
      } else {
        physicsRunning = false;
        lastTs = 0;
      }
    };

    const wakePhysics = () => {
      if (!physicsRunning) {
        physicsRunning = true;
        requestAnimationFrame(stepPhysics);
      }
    };

    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') ring?.classList.add('is-down');
    }, { passive: true });
    addEventListener('pointerup', () => ring?.classList.remove('is-down'), { passive: true });
    addEventListener('pointercancel', () => ring?.classList.remove('is-down'), { passive: true });

    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      ptrX = e.clientX;
      ptrY = e.clientY;

      if (ring && !ringVisible) {
        ringVisible = true;
        ringX = ptrX;
        ringY = ptrY;
        lastTrailX = ptrX;
        lastTrailY = ptrY;
        ring.classList.add('is-visible');
      }

      // Emit snow-melody cursor trail motes on smooth pointer sweeps
      const tdx = ptrX - lastTrailX;
      const tdy = ptrY - lastTrailY;
      if (Math.hypot(tdx, tdy) >= 16) {
        spawnTrailMote(ptrX, ptrY, tdx, tdy);
        lastTrailX = ptrX;
        lastTrailY = ptrY;
      }

      // Hover state detection for interactive targets
      const interactiveHit = Boolean(e.target.closest?.('a, button, input, summary, .katex-copyable'));
      ring?.classList.toggle('is-hover', interactiveHit);

      curtainTX = ((ptrX / Math.max(1, innerWidth)) - 0.5) * -14;
      curtainTY = ((ptrY / Math.max(1, innerHeight)) - 0.5) * -9;

      const haloPad = 26;
      let strongestPull = 0;
      let lockX = ptrX, lockY = ptrY;

      for (let i = 0; i < magnetElements.length; i++) {
        const el = magnetElements[i];
        if (!el.isConnected || (el.offsetParent === null && getComputedStyle(el).position !== 'fixed')) continue;
        const st = getState(el);
        const r = el.getBoundingClientRect();
        if (r.bottom < -60 || r.top > innerHeight + 60) {
          if (st.tx !== 0 || st.ty !== 0) { st.tx = 0; st.ty = 0; activeMagnets.add(el); }
          continue;
        }

        const restCx = r.left + r.width * 0.5 - st.x;
        const restCy = r.top + r.height * 0.5 - st.y;
        const hw = r.width * 0.5 + haloPad;
        const hh = r.height * 0.5 + haloPad;

        const nx = (ptrX - restCx) / hw;
        const ny = (ptrY - restCy) / hh;
        const dist = Math.hypot(nx, ny);

        if (dist < 1) {
          const envelope = 0.5 * (1 + Math.cos(Math.PI * dist));
          const strength = Number(el.dataset.magnet || 0.2);
          const maxDisp = 13;
          const rawX = (ptrX - restCx) * strength * 1.35;
          const rawY = (ptrY - restCy) * strength * 1.35;

          st.tx = maxDisp * Math.tanh(rawX / maxDisp) * envelope;
          st.ty = maxDisp * Math.tanh(rawY / maxDisp) * envelope;
          activeMagnets.add(el);

          if (envelope > strongestPull) {
            strongestPull = envelope;
            lockX = ptrX + (restCx - ptrX) * 0.28 * envelope;
            lockY = ptrY + (restCy - ptrY) * 0.28 * envelope;
          }
        } else if (st.tx !== 0 || st.ty !== 0 || st.x !== 0 || st.y !== 0) {
          st.tx = 0;
          st.ty = 0;
          activeMagnets.add(el);
        }
      }

      ringTX = lockX;
      ringTY = lockY;

      const rimSurface = e.target.closest?.('.porcelain-rim');
      if (rimSurface) {
        const rr = rimSurface.getBoundingClientRect();
        rimSurface.style.setProperty('--mx', `${Math.round(ptrX - rr.left)}px`);
        rimSurface.style.setProperty('--my', `${Math.round(ptrY - rr.top)}px`);
      }

      const card = e.target.closest?.('.tilt-card');
      if (activeTilt && activeTilt !== card) {
        activeTilt.style.removeProperty('--rx');
        activeTilt.style.removeProperty('--ry');
        tiltRX = 0; tiltRY = 0;
        activeTilt = null;
      }
      if (card) {
        activeTilt = card;
        const r = card.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (ptrX - r.left) / Math.max(1, r.width)));
        const py = Math.max(0, Math.min(1, (ptrY - r.top) / Math.max(1, r.height)));
        tiltTRX = (0.5 - py) * 2.2;
        tiltTRY = (px - 0.5) * 2.2;
      } else {
        tiltTRX = 0;
        tiltTRY = 0;
      }

      wakePhysics();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      ring?.classList.remove('is-visible', 'is-hover', 'is-down');
      ringVisible = false;
      curtainTX = 0;
      curtainTY = 0;
      tiltTRX = 0;
      tiltTRY = 0;
      magnetElements.forEach(el => {
        const st = magStates.get(el);
        if (st && (st.tx !== 0 || st.ty !== 0 || st.x !== 0 || st.y !== 0)) {
          st.tx = 0;
          st.ty = 0;
          activeMagnets.add(el);
        }
      });
      wakePhysics();
    });
  }

  // ── 6. Theme, Mobile Nav, Search & Lightbox ──
  let onThemeChange = () => {};
  $('.theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('lumina-theme-v4', next); } catch {}
    toast(next === 'light' ? '已切换至浅色透景模式' : '已切换至夜读模式');
    onThemeChange();
  });

  const menuToggleBtn = $('.menu-toggle'), mobileNav = $('.mobile-nav');
  const closeMobileNav = () => {
    if (mobileNav && !mobileNav.hidden) {
      mobileNav.hidden = true;
      menuToggleBtn?.setAttribute('aria-expanded', 'false');
    }
  };
  menuToggleBtn?.addEventListener('click', () => {
    const open = menuToggleBtn.getAttribute('aria-expanded') !== 'true';
    menuToggleBtn.setAttribute('aria-expanded', String(open));
    if (mobileNav) mobileNav.hidden = !open;
  });
  document.addEventListener('pointerdown', e => {
    if (mobileNav && !mobileNav.hidden && !e.target.closest?.('.mag-header')) closeMobileNav();
  }, { passive: true });

  $('#float-top-pill')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });

  // Scrolled Article Reader Context Bar Interactions (Inside Island 2)
  const islandCenter = $('#island-center');
  $('#rc-title-btn')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  $('#rc-nav-peek')?.addEventListener('click', () => {
    islandCenter?.classList.add('is-nav-override');
    syncHeaderPill(true);
  });
  islandCenter?.addEventListener('pointerleave', () => {
    islandCenter.classList.remove('is-nav-override');
  });

  const searchDialog = $('.search-dialog'), searchInput = $('#search-input'), results = $('#search-results');
  const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let searchData = null, searchReq = null, activeSearchIdx = 0;

  const highlight = (text, query) => {
    if (!query) return escapeHTML(text);
    const lower = text.toLocaleLowerCase(), needle = query.toLocaleLowerCase();
    let cur = 0, idx, out = '';
    while ((idx = lower.indexOf(needle, cur)) !== -1) {
      out += escapeHTML(text.slice(cur, idx)) + '<mark>' + escapeHTML(text.slice(idx, idx + query.length)) + '</mark>';
      cur = idx + query.length;
    }
    return out + escapeHTML(text.slice(cur));
  };

  const makeSnippet = (post, firstWord) => {
    const base = (post.text || post.description || '').trim();
    if (!base) return post.locked ? '受口令保护的私密笔记' : '';
    if (!firstWord) return escapeHTML(base.slice(0, 56)) + (base.length > 56 ? '…' : '');
    const pos = base.toLocaleLowerCase().indexOf(firstWord);
    if (pos === -1) return escapeHTML(base.slice(0, 56)) + (base.length > 56 ? '…' : '');
    const start = Math.max(0, pos - 20);
    const slice = (start > 0 ? '…' : '') + base.slice(start, start + 62) + (start + 62 < base.length ? '…' : '');
    return highlight(slice, firstWord);
  };

  const syncSearchActive = () => {
    const items = $$('.search-result', results);
    items.forEach((el, idx) => {
      const on = idx === activeSearchIdx;
      el.classList.toggle('is-active', on);
      if (on) el.scrollIntoView({ block: 'nearest' });
    });
  };

    const studioCommands = [
      {
        slash: '/bgm',
        keys: 'bgm music audio 音乐 旋律 播放 暂停 天依',
        title: () => (audio && !audio.paused ? '暂停初雪旋律' : '奏响初雪旋律 · #66CCFF'),
        hint: 'AUDIO ♪',
        run: () => toggleMelody()
      },
      {
        slash: '/random',
        keys: 'random roam 随机 漫游 手气 随便看看',
        title: () => '随机漫游一篇公开笔记',
        hint: 'ROAM ✦',
        run: () => {
          const pool = (searchData || []).filter(p => !p.locked);
          if (pool.length) navigateTo(pool[Math.floor(Math.random() * pool.length)].url, true);
        }
      },
      {
        slash: '/theme',
        keys: 'theme dark light 夜读 浅色 深色 夜间 模式',
        title: () => (document.documentElement.dataset.theme === 'dark' ? '切换至浅色透景模式' : '切换至夜读模式'),
        hint: 'THEME ◐',
        run: () => $('.theme-toggle')?.click()
      },
      {
        slash: '/font',
        keys: 'font wenkai misans 字体 文楷 霞鹜',
        title: () => (document.documentElement.dataset.font === 'misans' ? '切换字体为 霞鹜文楷 · 清雅混排' : '切换字体为 MiSans · 现代高清'),
        hint: 'FONT Aa',
        run: () => cycleFont()
      },
      {
        slash: '/veil',
        keys: 'veil clear airy paper 透景 背景 透明度 柔纱 纸感 清透',
        title: () => '切换幕后壁纸透景度（清透 / 柔纱 / 纸感）',
        hint: 'VEIL ◈',
        run: () => cycleVeil()
      },
      {
        slash: '/curtain',
        keys: 'curtain wallpaper 纯享 原画 壁纸 幕后 初雪',
        title: () => '进入纯享 2K 幕后原画视角（ESC 退出）',
        hint: '2K ✦',
        run: () => toggleCurtainPeek(true)
      }
    ];

    const renderSearch = () => {
    const rawQ = searchInput.value.trim();
    const isSlash = rawQ.startsWith('/');
    const cmdNeedle = (isSlash ? rawQ.slice(1) : rawQ).toLocaleLowerCase();

    const matchedCmds = isSlash
      ? studioCommands.filter(c => !cmdNeedle || c.slash.slice(1).includes(cmdNeedle) || c.keys.includes(cmdNeedle))
      : (cmdNeedle.length >= 2 ? studioCommands.filter(c => c.slash.slice(1) === cmdNeedle || c.keys.split(' ').some(k => k.includes(cmdNeedle))).slice(0, 2) : []);

    const query = isSlash ? '' : rawQ;
    const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const found = (!isSlash && searchData) ? searchData.map(post => {
      const title = post.title.toLocaleLowerCase(), tags = post.tags.join(' ').toLocaleLowerCase();
      const hay = (title + ' ' + tags + ' ' + post.description + ' ' + post.text).toLocaleLowerCase();
      return {
        post,
        score: words.every(w => hay.includes(w)) ? words.reduce((n, w) => n + (title.includes(w) ? 10 : 0) + (tags.includes(w) ? 5 : 0) + 1, 0) : 0
      };
    }).filter(x => !words.length || x.score).sort((a, b) => b.score - a.score).slice(0, 14) : [];

    results.replaceChildren();
    activeSearchIdx = 0;
    if (!matchedCmds.length && !found.length) {
      results.innerHTML = `<p class="search-empty">${searchData ? 'NO MATCH // 未找到对应篇章或指令（输入 / 查看全部指令）' : '正在载入索引…'}</p>`;
      return;
    }

    let itemCursor = 0;
    matchedCmds.forEach(cmd => {
      const idx = itemCursor++;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result is-cmd' + (idx === 0 ? ' is-active' : '');
      btn.innerHTML = `
        <span class="search-cmd-left">
          <span class="search-cmd-slash">${escapeHTML(cmd.slash)}</span>
          <span class="search-cmd-title">${escapeHTML(cmd.title())}</span>
        </span>
        <span class="search-cmd-hint">${escapeHTML(cmd.hint)}</span>`;
      btn.addEventListener('pointerenter', () => {
        activeSearchIdx = idx;
        syncSearchActive();
      });
      btn.addEventListener('click', () => {
        searchDialog.close();
        searchInput.value = '';
        cmd.run();
      });
      results.append(btn);
    });

    found.forEach(({ post }) => {
      const idx = itemCursor++;
      const a = document.createElement('a');
      a.className = 'search-result' + (idx === 0 ? ' is-active' : '');
      a.href = post.url;
      const snippet = makeSnippet(post, words[0] || '');
      a.innerHTML = `
        <div class="search-result-top">
          <h3>${highlight(post.title, words[0] || query)}</h3>
          <span class="search-result-meta">
            <span class="search-result-kind">${escapeHTML(post.kind || '篇章')}</span>
            <small>${escapeHTML(post.date.replace(/-/g, '.'))}</small>
          </span>
        </div>
        ${snippet ? `<div class="search-result-snippet">${snippet}</div>` : ''}`;
      a.addEventListener('pointerenter', () => {
        activeSearchIdx = idx;
        syncSearchActive();
      });
      a.addEventListener('click', () => searchDialog.close());
      results.append(a);
    });
  };

  const openSearch = async (prefill = '') => {
    if (document.documentElement.classList.contains('is-curtain-peek')) toggleCurtainPeek(false);
    if (!searchDialog.open) searchDialog.showModal();
    if (prefill) searchInput.value = prefill;
    searchInput.focus();
    renderSearch();
    if (searchData) return;
    try {
      searchReq ||= fetch(root + 'search.json').then(r => r.json());
      searchData = await searchReq;
      renderSearch();
    } catch {
      searchReq = null;
      if (!searchInput.value.startsWith('/')) {
        results.innerHTML = '<p class="search-empty">索引载入失败</p>';
      }
    }
  };

  $('.search-trigger')?.addEventListener('click', () => openSearch());
  $('.search-close')?.addEventListener('click', () => searchDialog.close());
  searchInput?.addEventListener('input', renderSearch);
  searchInput?.addEventListener('keydown', e => {
    const items = $$('.search-result', results);
    if (!items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeSearchIdx = (activeSearchIdx + 1) % items.length;
      syncSearchActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeSearchIdx = (activeSearchIdx - 1 + items.length) % items.length;
      syncSearchActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      (items[activeSearchIdx] || items[0])?.click();
    }
  });
  searchDialog?.addEventListener('click', e => {
    if (e.target === searchDialog) {
      const r = searchDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) searchDialog.close();
    }
  });

    document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeMobileNav();
      if (document.documentElement.classList.contains('is-curtain-peek')) toggleCurtainPeek(false);
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLocaleLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  const lightbox = $('.lightbox');
  const showImage = (url, caption) => {
    if (!lightbox) return;
    const img = $('img', lightbox);
    img.src = url;
    img.alt = caption || '';
    $('p', lightbox).textContent = caption || '';
    lightbox.showModal();
  };
  $('.lightbox-close')?.addEventListener('click', () => lightbox.close());
  lightbox?.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });

  const enhanceRichScope = scope => {
    if (!scope) return;
    $$('figure.highlight', scope).forEach(figure => {
      if ($('.code-bar', figure)) return;
      const pre = $('.code pre', figure) || $('pre', figure);
      let rawCode = pre?.textContent || '';
      const lang = ([...figure.classList].find(c => c !== 'highlight') || 'code').toUpperCase();

      if (pre && !pre.dataset.linesWrapped) {
        pre.dataset.linesWrapped = 'true';
        const codeRoot = $('code', pre) || pre;
        const hexoLines = $$('span.line', codeRoot);
        if (hexoLines.length > 0) {
          rawCode = hexoLines.map(el => el.textContent).join('\n');
          codeRoot.innerHTML = hexoLines.map((el, i) => `<span class="code-line-row" data-line="${i + 1}">${el.innerHTML || ' '}</span>`).join('');
        } else {
          const lines = codeRoot.innerHTML.replace(/(?:<br\s*\/?>|\r?\n)$/, '').split(/<br\s*\/?>|\r?\n/);
          const tmp = document.createElement('div');
          rawCode = lines.map(l => { tmp.innerHTML = l; return tmp.textContent; }).join('\n');
          codeRoot.innerHTML = lines.map((line, i) => `<span class="code-line-row" data-line="${i + 1}">${line || ' '}</span>`).join('');
        }
      }

      const lineCount = $$('.code-line-row', pre).length || 1;
      const bar = document.createElement('div');
      bar.className = 'code-bar';

      const leftBox = document.createElement('span');
      leftBox.className = 'code-bar-left';
      const langSpan = document.createElement('span');
      langSpan.textContent = lang;
      const linesBadge = document.createElement('small');
      linesBadge.className = 'code-lines-badge';
      linesBadge.textContent = `${lineCount}L`;
      leftBox.append(langSpan, linesBadge);

      const actionsBox = document.createElement('span');
      actionsBox.className = 'code-bar-actions';

      if (lineCount > 34 && figure.closest('.reader-sheet')) {
        const foldBtn = document.createElement('button');
        foldBtn.type = 'button';
        foldBtn.className = 'code-fold-btn magnetic-el';
        foldBtn.dataset.magnet = '0.18';
        foldBtn.textContent = 'FOLD';
        foldBtn.addEventListener('click', () => {
          const collapsed = figure.classList.toggle('is-collapsed');
          foldBtn.textContent = collapsed ? `EXPAND (${lineCount}L)` : 'FOLD';
        });
        actionsBox.append(foldBtn);
      }

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'code-copy-btn magnetic-el';
      copyBtn.dataset.magnet = '0.2';
      copyBtn.textContent = 'COPY';
      copyBtn.addEventListener('click', async () => {
        try {
          await copy(rawCode);
          copyBtn.textContent = 'COPIED ✓';
          toast('代码已复制');
          setTimeout(() => { copyBtn.textContent = 'COPY'; }, 1600);
        } catch {}
      });
      actionsBox.append(copyBtn);
      bar.append(leftBox, actionsBox);
      figure.prepend(bar);
    });

    $$('.katex-copyable', scope).forEach(el => {
      if (el.dataset.copyReady) return;
      el.dataset.copyReady = 'true';
      el.addEventListener('click', async () => {
        if (!el.dataset.tex) return;
        try {
          await copy(el.dataset.tex);
          toast('已复制 LaTeX 公式');
        } catch {}
      });
    });

    $$('img', scope).forEach(img => {
      if (img.dataset.zoomReady) return;
      img.dataset.zoomReady = 'true';
      img.addEventListener('click', () => showImage(img.src, img.alt));
    });

    if (scope.matches?.('.reader-sheet, #pjax-viewport') || $('.reader-sheet', scope)) {
      const readerArticle = scope.matches?.('.article-body') ? scope : $('.reader-sheet .article-body', scope);
      if (readerArticle) {
        $$('h1[id]:not(.is-dup-h1), h2[id], h3[id]', readerArticle).forEach(h => {
          if (h.dataset.anchorReady) return;
          h.dataset.anchorReady = 'true';
          const labelText = h.textContent.trim();
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'heading-anchor-btn';
          btn.setAttribute('aria-label', `复制章节链接：${labelText}`);
          btn.title = '点击复制本节链接';
          btn.textContent = '§';
          btn.addEventListener('click', async e => {
            e.stopPropagation();
            const deepUrl = `${location.origin}${location.pathname}#${encodeURIComponent(h.id)}`;
            try {
              await copy(deepUrl);
              history.replaceState({}, '', `#${encodeURIComponent(h.id)}`);
              toast(`已复制章节链接 // § ${labelText.slice(0, 18)}`);
            } catch {}
          });
          h.append(btn);
        });
      }
    }
  };

  // ── 7. Page-Level Choreography & Continuous Scroll Engine ──
  let cleanups = [];
  const initPage = (isPjax = false) => {
    cleanups.forEach(fn => { try { fn(); } catch {} });
    cleanups = [];
    onThemeChange = () => {};
    syncVeilPickerUI = () => {};

    const viewport = $('#pjax-viewport') || document;
    syncMusicState();
    enhanceRichScope(viewport);
    refreshMagnets();

    $('#hero-crest-btn', viewport)?.addEventListener('click', e => toggleMelody(e));
    $$('[data-curtain-trigger]', viewport).forEach(btn => {
      btn.addEventListener('click', () => toggleCurtainPeek(true));
    });
    $('.colophon-crest-trigger', viewport)?.addEventListener('click', e => {
      const rect = e.currentTarget.getBoundingClientRect();
      spawnClickBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
      toggleMelody();
    });
    $('.to-top-btn', viewport)?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    });

    // Module 3 // Night Whisper Stepper, Melody Trigger & Expandable Margin-Note Drawer
    const whisperBar = $('#whisper-bar', viewport);
    const whisperDrawer = $('#whisper-drawer', viewport);
    const whisperAllBtn = $('#whisper-all-btn', viewport);
    if (whisperBar) {
      const slides = $$('.whisper-slide', whisperBar);
      const counter = $('#whisper-counter', whisperBar);
      let wIdx = 0;
      const showWhisper = nextIdx => {
        if (!slides.length) return;
        wIdx = (nextIdx + slides.length) % slides.length;
        slides.forEach((s, i) => s.classList.toggle('is-current', i === wIdx));
        if (counter) counter.textContent = `${String(wIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        refreshMagnets();
      };

      $$('[data-whisper-step]', whisperBar).forEach(btn => {
        btn.addEventListener('click', () => showWhisper(wIdx + Number(btn.dataset.whisperStep || 1)));
      });

      whisperAllBtn?.addEventListener('click', () => {
        if (!whisperDrawer) return;
        const open = whisperDrawer.hidden;
        whisperDrawer.hidden = !open;
        whisperAllBtn.setAttribute('aria-expanded', String(open));
        const sp = $('span', whisperAllBtn);
        if (sp) sp.textContent = open ? '收起眉批' : `全部眉批 (${slides.length})`;
        refreshMagnets();
      });

      $$('[data-whisper-bgm]', viewport).forEach(btn => {
        btn.addEventListener('click', e => toggleMelody(e));
      });
    }

    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('is-inview');
            obs.unobserve(en.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -24px 0px' });
      $$('.reveal-up', viewport).forEach(el => {
        if (el.getBoundingClientRect().top < innerHeight * 0.96) el.classList.add('is-inview');
        else io.observe(el);
      });
      cleanups.push(() => io.disconnect());
    } else {
      $$('.reveal-up', viewport).forEach(el => el.classList.add('is-inview'));
    }

    // Article Stream Category Filter + Inline Quick-Read Expanders
    const streamFilter = $('#stream-filter', viewport);
    const articleStream = $('#article-stream', viewport);
    if (streamFilter && articleStream) {
      const cards = $$('.stream-card', articleStream);
      const syncStreamPill = bindPill(streamFilter, $('#stream-filter-pill', streamFilter), 'button[data-stream-filter]', () => $('button.active', streamFilter));
      const onResizePill = () => syncStreamPill(true);
      addEventListener('resize', onResizePill);
      cleanups.push(() => removeEventListener('resize', onResizePill));

      $$('button[data-stream-filter]', streamFilter).forEach(btn => {
        btn.addEventListener('click', () => {
          const f = btn.dataset.streamFilter;
          $$('button[data-stream-filter]', streamFilter).forEach(b => {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
          let serial = 1;
          cards.forEach(card => {
            const show = f === 'all' || card.dataset.kind === f;
            card.hidden = !show;
            if (show) {
              card.classList.add('is-inview');
              const numEl = $('.stream-serial', card);
              if (numEl) numEl.textContent = String(serial++).padStart(2, '0');
            }
          });
          syncStreamPill(false);
          refreshMagnets();
        });
      });
    }

    $$('.stream-expand-btn', viewport).forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.stream-card');
        const drawer = $('.stream-quickread', card);
        if (!drawer) return;
        const willOpen = drawer.hidden;
        drawer.hidden = !willOpen;
        btn.setAttribute('aria-expanded', String(willOpen));
        const labelSpan = $('span', btn);
        if (labelSpan) labelSpan.textContent = willOpen ? '收起全文速览 ↑' : '展开全文速览';
        if (willOpen) enhanceRichScope(drawer);
        refreshMagnets();
      });
    });

    // Module 2 & Directory // #66CCFF Ice-Crystal Musical Chronicle + Zero-Jump Hover Blade
    const dirSheet = $('#directory-sheet', viewport);
    const blade = $('#dir-hover-blade', viewport);
    const chronicleCard = $('#chronicle-card', viewport);
    if (dirSheet && chronicleCard) {
      const dirRows = $$('.dir-row', dirSheet);
      const readout = $('#chronicle-readout', chronicleCard);
      const resetBtn = $('#chronicle-reset', chronicleCard);
      const noteKeys = $$('.crystal-key.is-note', chronicleCard);
      const allKeys = $$('.crystal-key', chronicleCard);
      const defaultCaption = readout?.dataset.default || '';
      let lockedYm = '';

      const syncChronicleFilter = () => {
        let serial = 1;
        dirSheet.classList.remove('has-hover');
        dirRows.forEach(row => {
          const show = !lockedYm || row.dataset.ym === lockedYm;
          row.hidden = !show;
          if (show) {
            const idxEl = $('.dir-idx', row);
            if (idxEl) idxEl.textContent = String(serial++).padStart(2, '0');
          }
        });
        noteKeys.forEach(k => {
          const sel = k.dataset.ym === lockedYm;
          k.classList.toggle('is-selected', sel);
          k.setAttribute('aria-pressed', String(sel));
        });
        if (resetBtn) resetBtn.hidden = !lockedYm;
        if (readout && !lockedYm) readout.textContent = defaultCaption;
        refreshMagnets();
      };

      allKeys.forEach(key => {
        const ym = key.dataset.ym || '';
        const cap = key.dataset.caption || defaultCaption;
        key.addEventListener('pointerenter', () => {
          if (readout) readout.textContent = cap;
          if (ym && !lockedYm) {
            dirRows.forEach(r => r.classList.toggle('is-ym-glow', r.dataset.ym === ym));
          }
        });
        key.addEventListener('pointerleave', () => {
          dirRows.forEach(r => r.classList.remove('is-ym-glow'));
          if (readout) {
            const lockedKey = noteKeys.find(k => k.dataset.ym === lockedYm);
            readout.textContent = lockedKey ? lockedKey.dataset.caption : defaultCaption;
          }
        });
      });

      noteKeys.forEach((key, noteIdx) => {
        key.addEventListener('click', () => {
          const ym = key.dataset.ym;
          lockedYm = lockedYm === ym ? '' : ym;
          dirRows.forEach(r => r.classList.remove('is-ym-glow'));
          if (readout && lockedYm) readout.textContent = key.dataset.caption;
          const gemRect = ($('.key-gem', key) || key).getBoundingClientRect();
          spawnClickBurst(gemRect.left + gemRect.width * 0.5, gemRect.top + gemRect.height * 0.5, false, true);
          playCrystalKeyNote(noteIdx, key.classList.contains('tier-jasper'));
          syncChronicleFilter();
        });
      });

      resetBtn?.addEventListener('click', () => {
        lockedYm = '';
        syncChronicleFilter();
      });

      // On narrow mobile screens, reveal the latest timeline keys (right end) immediately
      const chronicleStaff = $('#chronicle-staff', chronicleCard);
      if (chronicleStaff && innerWidth <= 760) {
        requestAnimationFrame(() => { chronicleStaff.scrollLeft = chronicleStaff.scrollWidth; });
      }
    }

    if (dirSheet && blade) {
      let bladeActive = false;
      $$('.dir-row', dirSheet).forEach(row => {
        row.addEventListener('pointerenter', () => {
          const y = `${row.offsetTop}px`;
          const h = `${row.offsetHeight}px`;
          if (!bladeActive) {
            blade.classList.add('no-glide');
            blade.style.setProperty('--blade-y', y);
            blade.style.setProperty('--blade-h', h);
            void blade.offsetWidth;
            blade.classList.remove('no-glide');
            bladeActive = true;
          } else {
            blade.style.setProperty('--blade-y', y);
            blade.style.setProperty('--blade-h', h);
          }
          dirSheet.classList.add('has-hover');
        });
      });
      dirSheet.addEventListener('pointerleave', () => {
        dirSheet.classList.remove('has-hover');
        bladeActive = false;
      });
    }

    // Backstage Veil Clarity Picker in Section 04
    const veilPicker = $('#veil-picker', viewport);
    if (veilPicker) {
      const veilBtns = $$('button[data-set-veil]', veilPicker);
      const syncVeilPill = bindPill(veilPicker, $('#veil-glide-pill', veilPicker), 'button[data-set-veil]', () => $('button.active', veilPicker));
      syncVeilPickerUI = () => {
        const curr = document.documentElement.dataset.veil || 'airy';
        veilBtns.forEach(b => b.classList.toggle('active', b.dataset.setVeil === curr));
        syncVeilPill(false);
      };
      syncVeilPickerUI();
      veilBtns.forEach(btn => {
        btn.addEventListener('click', () => applyVeil(btn.dataset.setVeil, true));
      });
    }

    // Module 9 // ACG & Reading Spine Shelf Accordion
    const spineShelf = $('#spine-shelf', viewport);
    if (spineShelf) {
      const spines = $$('[data-spine-item]', spineShelf);
      const openSpine = target => {
        spines.forEach(s => s.classList.toggle('is-open', s === target));
        refreshMagnets();
      };
      spines.forEach(s => {
        s.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') openSpine(s); });
        s.addEventListener('click', () => openSpine(s));
        s.addEventListener('focus', () => openSpine(s));
      });
    }

    // Module 10 // Tianyi "羽" Watercolor Resonance Seal (Both Homepage Quick-Stamp & End-of-Article Seal Altar)
    const stampBtns = $$('[data-stamp-key]', viewport);
    if (stampBtns.length) {
      const renderStampBtn = (btn, dateStr) => {
        const stamped = Boolean(dateStr);
        btn.classList.toggle('is-stamped', stamped);
        btn.setAttribute('aria-pressed', String(stamped));
        const miniText = $('.mini-stamp-text', btn);
        if (miniText) miniText.textContent = stamped ? '已钤羽印' : '钤羽印';
        const titleEl = $('.stamp-title', btn);
        const subEl = $('.stamp-sub', btn);
        if (titleEl) titleEl.textContent = stamped ? '已钤「羽」印 · 共鸣留痕' : '钤下「羽」印 · 留存共鸣';
        if (subEl) subEl.textContent = stamped ? `SEALED // ${dateStr} · 再次点击重奏羽音` : 'CLICK · 盖下天依蓝水色印记';
      };

      const stamps = getStamps();
      stampBtns.forEach(btn => {
        const key = normStampKey(btn.dataset.stampKey);
        renderStampBtn(btn, stamps[key]);

        btn.addEventListener('click', e => {
          const rect = btn.getBoundingClientRect();
          const cx = e.clientX || (rect.left + rect.width * 0.5);
          const cy = e.clientY || (rect.top + rect.height * 0.5);
          const currMap = getStamps();

          if (e.shiftKey && currMap[key]) {
            delete currMap[key];
            saveStamps(currMap);
            $$(`[data-stamp-key]`, viewport).filter(b => normStampKey(b.dataset.stampKey) === key).forEach(b => renderStampBtn(b, ''));
            toast('已拭去印记');
            return;
          }

          const today = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
          const firstTime = !currMap[key];
          currMap[key] = currMap[key] || today;
          saveStamps(currMap);

          $$(`[data-stamp-key]`, viewport).filter(b => normStampKey(b.dataset.stampKey) === key).forEach(b => {
            b.classList.remove('is-stamped');
            void b.offsetWidth;
            renderStampBtn(b, currMap[key]);
          });

          spawnClickBurst(cx, cy, true);
          playYuChime();
          if (firstTime) toast('已钤下「羽」字水色共鸣印 // #66CCFF');
        });
      });
    }

    // Reader TOC Shared Zero-Jump Magnetic Glider
    const tocWrap = $('#article-toc', viewport);
    const tocPill = $('#toc-hover-pill', viewport);
    const tocLinks = $$('#article-toc a', viewport);
    let hoveredToc = null, tocVisible = false;
    const moveTocPill = target => {
      if (!tocWrap || !tocPill) return;
      const el = hoveredToc || target;
      if (!el) {
        tocWrap.classList.remove('has-active');
        tocVisible = false;
        return;
      }
      const wrapRect = tocWrap.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const y = `${Math.round(elRect.top - wrapRect.top)}px`;
      const h = `${Math.round(elRect.height)}px`;
      if (!tocVisible) {
        tocPill.classList.add('no-glide');
        tocPill.style.setProperty('--toc-y', y);
        tocPill.style.setProperty('--toc-h', h);
        void tocPill.offsetWidth;
        tocPill.style.removeProperty?.('unused');
        tocPill.classList.remove('no-glide');
        tocVisible = true;
      } else {
        tocPill.style.setProperty('--toc-y', y);
        tocPill.style.setProperty('--toc-h', h);
      }
      tocWrap.classList.add('has-active');
    };

    if (tocWrap && tocPill) {
      tocLinks.forEach(link => {
        link.addEventListener('pointerenter', () => {
          hoveredToc = link;
          moveTocPill(link);
        });
      });
      tocWrap.addEventListener('pointerleave', () => {
        hoveredToc = null;
        moveTocPill($('a.active', tocWrap));
      });
    }

    // Global Scroll Parallax, Floating Top Capsule & Continuous Chapter Spy
    const sections = $$('[data-section]', viewport);
    const article = $('.reader-sheet .article-body', viewport);
    const rcTitleEl = $('#rc-title');
    const rcSecEl = $('#rc-sec');
    const rcBarEl = $('#reader-context-bar');

    if (article) {
      const postTitle = (article.dataset.postTitle || '').trim();
      if (rcTitleEl) rcTitleEl.textContent = postTitle || document.title.split('·')[0].trim();
      if (rcSecEl) rcSecEl.textContent = '';
      const firstH1 = $('h1', article);
      if (firstH1 && firstH1 === article.firstElementChild) {
        const h1Text = firstH1.textContent.trim();
        if (h1Text && postTitle.startsWith(h1Text)) firstH1.classList.add('is-dup-h1');
      }
      $$('#mobile-toc a', viewport).forEach(a => {
        a.addEventListener('click', () => {
          const det = $('#mobile-toc', viewport);
          if (det) det.open = false;
        });
      });
    } else {
      islandCenter?.classList.remove('is-reading-context', 'is-nav-override');
      rcBarEl?.setAttribute('aria-hidden', 'true');
    }
    const headings = article ? $$('h1[id]:not(.is-dup-h1),h2[id],h3[id]', article) : [];
    const cleanHeadingLabel = h => {
      if (!h) return '';
      const clone = h.cloneNode(true);
      $$('.heading-anchor-btn', clone).forEach(b => b.remove());
      return clone.textContent.trim();
    };
    const floatTopPill = $('#float-top-pill');
    const floatTopPct = $('#float-top-pct');

    let scrollTick = false;
    const onScrollUpdate = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const ratio = Math.max(0, Math.min(1, scrollY / maxScroll));
      document.documentElement.style.setProperty('--scroll-p', ratio.toFixed(4));
      document.documentElement.classList.toggle('is-scrolled', scrollY > 18);

      if (floatTopPill) {
        floatTopPill.classList.toggle('is-visible', scrollY > 420);
        if (floatTopPct) floatTopPct.textContent = `${Math.round(ratio * 100)}%`;
      }

      if (article && islandCenter) {
        const showCtx = scrollY > 210 && document.body.classList.contains('is-post');
        islandCenter.classList.toggle('is-reading-context', showCtx);
        rcBarEl?.setAttribute('aria-hidden', String(!showCtx));
        if (!showCtx) islandCenter.classList.remove('is-nav-override');
      }

      if (sections.length) {
        let activeId = sections[0].dataset.section;
        sections.forEach(sec => {
          if (sec.getBoundingClientRect().top <= innerHeight * 0.38) activeId = sec.dataset.section;
        });
        let changed = false;
        $$('#mag-nav a[data-chapter]').forEach(a => {
          const isAct = a.dataset.chapter === activeId;
          if (a.classList.contains('is-active') !== isAct) {
            a.classList.toggle('is-active', isAct);
            changed = true;
          }
        });
        $$('.mobile-nav-chapters a[data-chapter]').forEach(a => {
          a.classList.toggle('is-active', a.dataset.chapter === activeId);
        });
        $$('#scroll-rail a[data-rail]').forEach(a => {
          a.classList.toggle('active', a.dataset.rail === activeId);
        });
        if (changed) syncHeaderPill(false);
      } else {
        $$('#mag-nav a[data-chapter], .mobile-nav-chapters a[data-chapter]').forEach(a => {
          a.classList.toggle('is-active', a.dataset.chapter === 'sec-articles');
        });
        syncHeaderPill(false);
      }

      if (headings.length) {
        let activeH = null;
        headings.forEach(h => { if (h.getBoundingClientRect().top < innerHeight * 0.32) activeH = h; });
        if (rcSecEl) {
          const secTxt = cleanHeadingLabel(activeH);
          rcSecEl.textContent = secTxt ? `· § ${secTxt}` : '';
        }
        if (tocLinks.length) {
          const tocTarget = activeH || headings[0];
          let activeLink = null;
          tocLinks.forEach(link => {
            let id = '';
            try { id = decodeURIComponent(link.hash.slice(1)); } catch {}
            const on = id === tocTarget?.id;
            link.classList.toggle('active', on);
            if (on) activeLink = link;
          });
          if (!hoveredToc) moveTocPill(activeLink);
        }
      }
      scrollTick = false;
    };

    const handleScroll = () => {
      if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScrollUpdate); }
    };
    addEventListener('scroll', handleScroll, { passive: true });
    addEventListener('resize', onScrollUpdate);
    cleanups.push(() => {
      removeEventListener('scroll', handleScroll);
      removeEventListener('resize', onScrollUpdate);
    });
    onScrollUpdate();

    if (!article) return;

    const hbeBox = $('#hexo-blog-encrypt', article);
    if (hbeBox && !hbeBox.dataset.ready) {
      hbeBox.dataset.ready = 'true';
      const passInput = $('#hbePass', hbeBox);
      const label = $('.hbe-input-label-content', hbeBox)?.textContent?.trim() || '输入口令并按回车解锁';
      if (passInput) {
        passInput.placeholder = label;
        passInput.autocomplete = 'off';
      }
      if (isPjax) {
        $$('script[data-pjax], script[src*="hbe.js"]', article).forEach(old => {
          const s = document.createElement('script');
          if (old.src) s.src = old.src;
          else s.textContent = old.textContent;
          old.replaceWith(s);
        });
      }
    }

    const onDecrypt = () => {
      enhanceRichScope(article);
      refreshMagnets();
    };
    window.addEventListener('hexo-blog-decrypt', onDecrypt);
    cleanups.push(() => window.removeEventListener('hexo-blog-decrypt', onDecrypt));

    const commentsMount = $('#comments-mount', viewport);
    if (commentsMount) {
      const repo = commentsMount.dataset.repo || 'Nuoziy/Nuoziy.github.io';
      const mountUtterances = () => {
        commentsMount.replaceChildren();
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = 'https://utteranc.es/client.js';
        script.setAttribute('repo', repo);
        script.setAttribute('issue-term', 'pathname');
        script.setAttribute('label', '博客评论');
        script.setAttribute('theme', document.documentElement.dataset.theme === 'dark' ? 'github-dark' : 'github-light');
        commentsMount.append(script);
      };
      mountUtterances();
      onThemeChange = () => setTimeout(mountUtterances, 50);
    }
  };

  // ── 8. Seamless View Transitions API × PJAX + Same-Page Smooth Chapter Anchor Router ──
  const pjaxViewport = $('#pjax-viewport');
  let pjaxController = null;

  const normRoutePath = rawUrl => {
    try {
      return new URL(rawUrl, location.origin).pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
    } catch {
      return '';
    }
  };

  const clearMorphNames = () => {
    $$('[style*="view-transition-name"]').forEach(el => el.style.removeProperty('view-transition-name'));
  };

  const navigateTo = async (url, pushState = true, originEl = null) => {
    if (!pjaxViewport) { location.href = url; return; }
    try {
      const target = new URL(url, location.origin);
      if (target.origin !== location.origin) { location.href = url; return; }

      if (pjaxController) pjaxController.abort();
      pjaxController = new AbortController();

      const outgoingPostPath = document.body.classList.contains('is-post') ? normRoutePath(location.href) : '';
      const targetRoutePath = normRoutePath(target.href);
      const canVT = typeof document.startViewTransition === 'function' && !reducedMotion.matches && !document.hidden;

      if (!canVT) pjaxViewport.classList.add('pjax-leave');

      const res = await fetch(target.pathname + target.search, { signal: pjaxController.signal });
      if (!res.ok) { location.href = url; return; }

      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextViewport = $('#pjax-viewport', doc);
      if (!nextViewport) { location.href = url; return; }

      const applySwap = () => {
        document.title = doc.title;
        document.body.className = doc.body.className;
        pjaxViewport.innerHTML = nextViewport.innerHTML;

        if (pushState) history.pushState({}, '', target.href);
        if (mobileNav && !mobileNav.hidden) {
          mobileNav.hidden = true;
          menuToggleBtn?.setAttribute('aria-expanded', 'false');
        }

        // Deduplicate leading H1 synchronously before View Transition snapshot
        const incomingBody = $('.reader-sheet .article-body', pjaxViewport);
        if (incomingBody) {
          const pTitle = (incomingBody.dataset.postTitle || '').trim();
          const fH1 = $('h1', incomingBody);
          if (fH1 && fH1 === incomingBody.firstElementChild) {
            const hTxt = fH1.textContent.trim();
            if (hTxt && pTitle.startsWith(hTxt)) fH1.classList.add('is-dup-h1');
          }
        }

        let matchedReturnCard = null;
        if (canVT) {
          const incomingReaderH1 = $('.reader-head h1', pjaxViewport);
          if (incomingReaderH1) {
            incomingReaderH1.style.viewTransitionName = 'lumina-morph-title';
          } else if (outgoingPostPath) {
            matchedReturnCard = $$('.stream-card[data-post-url]', pjaxViewport)
              .find(c => normRoutePath(c.dataset.postUrl) === outgoingPostPath) || null;
            if (matchedReturnCard) {
              matchedReturnCard.classList.add('is-inview');
              $('h3.stream-title', matchedReturnCard)?.style.setProperty('view-transition-name', 'lumina-morph-title');
            }
          }
        }

        initPage(true);

        if (matchedReturnCard && (!target.hash || target.hash === '#sec-articles')) {
          matchedReturnCard.scrollIntoView({ block: 'center', behavior: 'instant' });
        } else if (target.hash) {
          let anchor = null;
          try { anchor = document.getElementById(decodeURIComponent(target.hash.slice(1))); } catch {}
          if (anchor) anchor.scrollIntoView({ behavior: canVT || reducedMotion.matches ? 'instant' : 'smooth' });
          else window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      };

      if (canVT) {
        clearMorphNames();
        const originCard = originEl?.closest?.('.stream-card');
        const originDirRow = !originCard ? originEl?.closest?.('.dir-row') : null;
        if (originCard) {
          $('h3.stream-title', originCard)?.style.setProperty('view-transition-name', 'lumina-morph-title');
        } else if (originDirRow) {
          $('.dir-title strong', originDirRow)?.style.setProperty('view-transition-name', 'lumina-morph-title');
        } else if (!originEl && targetRoutePath) {
          const cardByUrl = $$('.stream-card[data-post-url]', pjaxViewport)
            .find(c => normRoutePath(c.dataset.postUrl) === targetRoutePath);
          if (cardByUrl) {
            $('h3.stream-title', cardByUrl)?.style.setProperty('view-transition-name', 'lumina-morph-title');
          }
        }
        if (outgoingPostPath) {
          $('.reader-head h1', pjaxViewport)?.style.setProperty('view-transition-name', 'lumina-morph-title');
        }

        const vt = document.startViewTransition(applySwap);
        vt.finished.finally(clearMorphNames);
      } else {
        applySwap();
        pjaxViewport.classList.remove('pjax-leave');
        pjaxViewport.classList.add('pjax-enter');
        setTimeout(() => pjaxViewport.classList.remove('pjax-enter'), 280);
      }
    } catch (err) {
      clearMorphNames();
      if (err && err.name === 'AbortError') return;
      location.href = url;
    }
  };

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a');
    if (!link || link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-no-pjax')) return;
    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) return;

    const target = new URL(link.href, location.origin);
    if (target.origin !== location.origin) return;
    if (/\.(xml|json|mp3|mp4|pdf|zip)$/i.test(target.pathname)) return;

    const norm = p => p.replace(/\/index\.html$/, '/');
    if (norm(target.pathname) === norm(location.pathname) && target.hash) {
      let anchor = null;
      try { anchor = document.getElementById(decodeURIComponent(target.hash.slice(1))); } catch {}
      if (anchor) {
        e.preventDefault();
        if (mobileNav && !mobileNav.hidden) {
          mobileNav.hidden = true;
          menuToggleBtn?.setAttribute('aria-expanded', 'false');
        }
        history.replaceState({}, '', target.hash);
        anchor.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
      return;
    }

    e.preventDefault();
    navigateTo(target.href, true, link);
  });

  addEventListener('popstate', () => navigateTo(location.href, false));

  initPage(false);
})();
