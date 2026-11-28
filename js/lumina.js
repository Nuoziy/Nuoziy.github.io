(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const root = document.body.dataset.root || '/';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const storage = {
    get(key, fallback = null) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    }
  };

  let toastTimer;
  const toast = message => {
    const el = $('.toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2500);
  };

  const copy = async text => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(area);
    area.select();
    const success = document.execCommand('copy');
    area.remove();
    if (!success) throw new Error('Copy unavailable');
  };

  // ── 1. Multi-Mode Wallpaper Switcher ──
  const wallpaperVideo = $('#wallpaper-video');
  const syncWallpaper = (announce = false) => {
    const mode = document.documentElement.dataset.bg || 'sky';
    const label = $('.bg-mode-label');
    if (label) label.textContent = mode === 'video' ? '切换苍穹画卷' : '切换动态壁纸';
    if (!wallpaperVideo) return;
    if (mode === 'video' && !reducedMotion.matches) {
      if (!wallpaperVideo.getAttribute('src')) wallpaperVideo.src = wallpaperVideo.dataset.src;
      wallpaperVideo.muted = true;
      wallpaperVideo.play().catch(() => {});
      if (announce) toast('✨ 已切换至动态视频壁纸');
    } else {
      wallpaperVideo.pause();
      if (announce) toast('🌌 已切换至《云与海》苍穹画卷');
    }
  };

  const toggleWallpaper = () => {
    const next = document.documentElement.dataset.bg === 'video' ? 'sky' : 'video';
    document.documentElement.dataset.bg = next;
    try { localStorage.setItem('lumina-bg', next); } catch {}
    syncWallpaper(true);
  };

  $$('.bg-toggle, .bg-switch-pill').forEach(btn => btn.addEventListener('click', toggleWallpaper));
  if (wallpaperVideo) {
    wallpaperVideo.addEventListener('error', () => {
      document.documentElement.dataset.bg = 'sky';
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) wallpaperVideo.pause();
      else syncWallpaper(false);
    });
  }
  syncWallpaper(false);

  // ── 2. Full-Screen 100vh Cinematic Hero Cover & Typewriter ──
  const cover = $('#cinematic-cover');
  if (cover) {
    const enterBlog = () => {
      const target = $('#blog');
      if (target) {
        const y = target.getBoundingClientRect().top + scrollY - 84;
        window.scrollTo({ top: Math.max(0, y), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
    };
    ['#cover-enter-btn', '#cover-scroll-btn', '#cover-chevron-btn'].forEach(sel => {
      $(sel)?.addEventListener('click', enterBlog);
    });
    $('#cover-enter-btn')?.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterBlog(); }
    });

    let scrollTick = false;
    const updateCoverParallax = () => {
      const h = Math.max(1, cover.offsetHeight);
      const progress = Math.min(1, Math.max(0, scrollY / h));
      document.documentElement.style.setProperty('--cover-progress', String(progress));
      scrollTick = false;
    };
    addEventListener('scroll', () => {
      if (!scrollTick) { scrollTick = true; requestAnimationFrame(updateCoverParallax); }
    }, { passive: true });
    addEventListener('resize', updateCoverParallax);
    updateCoverParallax();
  }

  const typewriterEl = $('#hero-typewriter');
  if (typewriterEl && !reducedMotion.matches) {
    let quotes = [];
    try { quotes = JSON.parse(typewriterEl.dataset.quotes || '[]'); } catch {}
    if (quotes.length > 1) {
      let qIndex = 0, charIndex = quotes[0].length, deleting = true;
      const tickQuote = () => {
        const current = quotes[qIndex];
        if (deleting) {
          charIndex--;
          typewriterEl.textContent = `“${current.slice(0, charIndex)}”`;
          if (charIndex <= 0) {
            deleting = false;
            qIndex = (qIndex + 1) % quotes.length;
            setTimeout(tickQuote, 350);
          } else {
            setTimeout(tickQuote, 36);
          }
        } else {
          charIndex++;
          typewriterEl.textContent = `“${current.slice(0, charIndex)}”`;
          if (charIndex >= current.length) {
            deleting = true;
            setTimeout(tickQuote, 3800);
          } else {
            setTimeout(tickQuote, 72);
          }
        }
      };
      setTimeout(tickQuote, 3500);
    }
  }

  // ── 3. Gentle Ambient Snow Canvas ──
  const snow = $('#snow'), snowContext = snow?.getContext('2d');
  if (snowContext) {
    let flakes = [], w = 0, h = 0, frame = 0, last = 0;
    const resizeSnow = () => {
      w = innerWidth;
      h = innerHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      snow.width = w * dpr;
      snow.height = h * dpr;
      snowContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(18, Math.min(46, Math.round(w * h / 32000)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.6,
        speed: 8 + Math.random() * 14,
        phase: Math.random() * 6.28,
        alpha: 0.22 + Math.random() * 0.42
      }));
    };
    const drawSnow = time => {
      const delta = Math.min((time - last) / 1000 || 0.016, 0.05);
      last = time;
      snowContext.clearRect(0, 0, w, h);
      for (const flake of flakes) {
        flake.phase += delta * 0.35;
        flake.x += (Math.sin(flake.phase) * 4 - 0.8) * delta;
        flake.y += flake.speed * delta;
        if (flake.y > h + 5) { flake.y = -5; flake.x = Math.random() * w; }
        if (flake.x < -5) flake.x = w + 5;
        snowContext.beginPath();
        snowContext.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`;
        snowContext.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        snowContext.fill();
      }
      frame = requestAnimationFrame(drawSnow);
    };
    const syncSnow = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden && !reducedMotion.matches) {
        last = 0;
        frame = requestAnimationFrame(drawSnow);
      } else {
        snowContext.clearRect(0, 0, w, h);
      }
    };
    resizeSnow();
    syncSnow();
    addEventListener('resize', resizeSnow);
    document.addEventListener('visibilitychange', syncSnow);
    reducedMotion.addEventListener('change', syncSnow);
  }

  // ── 4. Starlight Cursor Trail & Click Sparkle Fireworks ──
  const cursorCanvas = $('#starlight-cursor'), cursorCtx = cursorCanvas?.getContext('2d');
  if (cursorCtx && !reducedMotion.matches) {
    let cw = 0, ch = 0, particles = [], animId = 0;
    const palette = ['#63b3ed', '#93c5fd', '#b794f4', '#f687b3', '#fde047'];
    const resizeCursor = () => {
      cw = innerWidth;
      ch = innerHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      cursorCanvas.width = cw * dpr;
      cursorCanvas.height = ch * dpr;
      cursorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCursor();
    addEventListener('resize', resizeCursor);

    const drawStarShape = (ctx, x, y, r, color, alpha, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(Math.cos((i * Math.PI) / 2) * r, Math.sin((i * Math.PI) / 2) * r);
        ctx.lineTo(Math.cos(((i + 0.5) * Math.PI) / 2) * (r * 0.36), Math.sin(((i + 0.5) * Math.PI) / 2) * (r * 0.36));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const stepParticles = () => {
      cursorCtx.clearRect(0, 0, cw, ch);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= p.decay;
        p.rot += p.vrot;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        drawStarShape(cursorCtx, p.x, p.y, p.size * p.life, p.color, p.life, p.rot);
      }
      if (particles.length > 0) {
        animId = requestAnimationFrame(stepParticles);
      } else {
        animId = 0;
      }
    };

    const wakeLoop = () => {
      if (!animId) animId = requestAnimationFrame(stepParticles);
    };

    let lastTrailTime = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastTrailTime < 28) return;
      lastTrailTime = now;
      particles.push({
        x: e.clientX + (Math.random() - 0.5) * 8,
        y: e.clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.3 + Math.random() * 0.9,
        gravity: 0.02,
        size: 3.5 + Math.random() * 3.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.95,
        decay: 0.028 + Math.random() * 0.015,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.08
      });
      if (particles.length > 90) particles.shift();
      wakeLoop();
    }, { passive: true });

    addEventListener('pointerdown', e => {
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 2.8;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          gravity: 0.05,
          size: 4.5 + Math.random() * 4.5,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.024 + Math.random() * 0.014,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.14
        });
      }
      wakeLoop();
    }, { passive: true });
  }

  // ── 5. Real Web Audio API Spectrum Visualizer & Multi-Track Music Capsule ──
  const audio = $('#bgm-audio'), capsule = $('#music-capsule'), playBtn = $('#music-play-btn');
  const musicBar = $('#music-bar'), musicFill = $('#music-bar-fill'), musicTime = $('#music-time');
  const trackTitleEl = $('#music-track-title'), nextTrackBtn = $('#music-next-btn');
  const spectrumCanvas = $('#music-spectrum'), specCtx = spectrumCanvas?.getContext('2d');
  const collapseBtn = $('#music-collapse');

  const playlist = [
    { title: '随风而栖的旋律', url: root + 'aaa.mp3', rate: 1.0 },
    { title: '夜航星 · 慢速八音盒', url: root + 'aaa.mp3', rate: 0.86 },
    { title: '晴空圆舞曲 · 轻快版', url: root + 'aaa.mp3', rate: 1.12 }
  ];
  let trackIdx = storage.get('lumina-track-idx', 0) % playlist.length;

  const formatTime = sec => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (audio && capsule) {
    if (storage.get('lumina-music-collapsed', false)) capsule.classList.add('is-collapsed');

    const loadTrack = (idx, autoPlay = false) => {
      trackIdx = (idx + playlist.length) % playlist.length;
      storage.set('lumina-track-idx', trackIdx);
      const track = playlist[trackIdx];
      if (!audio.getAttribute('src') || !audio.src.endsWith('aaa.mp3')) {
        audio.src = track.url;
      }
      audio.playbackRate = track.rate;
      if (trackTitleEl) trackTitleEl.textContent = track.title;
      if (autoPlay) {
        audio.play().catch(() => {});
      }
    };
    loadTrack(trackIdx, false);

    // Web Audio API Analyser
    let audioCtx = null, analyser = null, dataArray = null, specFrame = 0;
    const ensureAnalyser = () => {
      if (audioCtx || !window.AudioContext) return;
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        dataArray = new Uint8Array(analyser.frequencyBinCount);
      } catch {}
    };

    const drawSpectrum = () => {
      if (!specCtx || !spectrumCanvas) return;
      const w = spectrumCanvas.width, h = spectrumCanvas.height;
      specCtx.clearRect(0, 0, w, h);
      const bars = 22, gap = 2, barWidth = (w - gap * (bars - 1)) / bars;
      if (analyser && !audio.paused) {
        analyser.getByteFrequencyData(dataArray);
      }
      for (let i = 0; i < bars; i++) {
        let val = 0.16;
        if (analyser && !audio.paused && dataArray) {
          val = Math.max(0.15, (dataArray[i % dataArray.length] || 0) / 255);
        } else if (!audio.paused) {
          val = 0.2 + 0.65 * Math.abs(Math.sin(performance.now() * 0.005 + i * 0.45));
        }
        const bh = Math.max(3, Math.round(val * h));
        const x = i * (barWidth + gap), y = h - bh;
        const grad = specCtx.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0, '#2979b8');
        grad.addColorStop(1, '#a78bfa');
        specCtx.fillStyle = grad;
        specCtx.beginPath();
        specCtx.roundRect ? specCtx.roundRect(x, y, barWidth, bh, 2) : specCtx.rect(x, y, barWidth, bh);
        specCtx.fill();
      }
      if (!audio.paused) {
        specFrame = requestAnimationFrame(drawSpectrum);
      }
    };
    drawSpectrum();

    const toggleAudio = () => {
      ensureAnalyser();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (audio.paused) {
        audio.volume = 0.75;
        audio.playbackRate = playlist[trackIdx].rate;
        audio.play().then(() => {
          capsule.classList.add('is-playing');
          cancelAnimationFrame(specFrame);
          specFrame = requestAnimationFrame(drawSpectrum);
        }).catch(() => toast('音频加载中，请再点一次播放'));
      } else {
        audio.pause();
        capsule.classList.remove('is-playing');
        cancelAnimationFrame(specFrame);
        drawSpectrum();
      }
    };

    playBtn?.addEventListener('click', toggleAudio);
    $$('.music-quick-toggle').forEach(btn => btn.addEventListener('click', () => {
      capsule.classList.remove('is-collapsed');
      toggleAudio();
    }));
    nextTrackBtn?.addEventListener('click', () => {
      loadTrack(trackIdx + 1, true);
      toast(`🎵 已切换曲风：${playlist[trackIdx].title}`);
    });
    audio.addEventListener('play', () => {
      capsule.classList.add('is-playing');
      cancelAnimationFrame(specFrame);
      specFrame = requestAnimationFrame(drawSpectrum);
    });
    audio.addEventListener('pause', () => {
      capsule.classList.remove('is-playing');
      cancelAnimationFrame(specFrame);
      drawSpectrum();
    });
    audio.addEventListener('timeupdate', () => {
      const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      if (musicFill) musicFill.style.width = `${pct}%`;
      if (musicTime) musicTime.textContent = formatTime(audio.currentTime);
    });
    musicBar?.addEventListener('click', e => {
      if (!audio.duration) return;
      const rect = musicBar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
    });
    collapseBtn?.addEventListener('click', () => {
      const collapsed = capsule.classList.toggle('is-collapsed');
      storage.set('lumina-music-collapsed', collapsed);
    });
  }

  // ── 6. Interactive Knowledge Constellation (Skill Star Map) ──
  const starCanvas = $('#starmap-canvas'), starCtx = starCanvas?.getContext('2d'), starTooltip = $('#starmap-tooltip');
  if (starCanvas && starCtx) {
    const nodes = [
      { id: 'core', label: 'Nozie 知识星系', cat: 'core', r: 22, x: 0.5, y: 0.48, url: root + 'library/' },
      { id: 'segtree', label: '线段树与懒标记', cat: 'algo', r: 16, x: 0.25, y: 0.28, url: root + '2026/09/05/%E7%BA%BF%E6%AE%B5%E6%A0%91%E5%85%A5%E9%97%A8%E5%88%B0%E4%BC%9A%E7%94%A8/' },
      { id: 'dynseg', label: '动态开点 / 主席树', cat: 'algo', r: 14, x: 0.14, y: 0.52, url: root + '2024/07/24/%E5%8A%A8%E6%80%81%E5%BC%80%E7%82%B9%E7%BA%BF%E6%AE%B5%E6%A0%91%E7%AD%89/' },
      { id: 'scanline', label: '扫描线与面积并', cat: 'algo', r: 13, x: 0.22, y: 0.78, url: root + '2024/07/24/%E6%89%AB%E6%8F%8F%E7%BA%BF/' },
      { id: 'cdq', label: 'CDQ分治 & 树状数组', cat: 'algo', r: 15, x: 0.42, y: 0.18, url: root + '2024/07/29/CDQ%E5%88%86%E6%B2%BB/' },
      { id: 'graph', label: '同余最短路 / Dijkstra', cat: 'algo', r: 15, x: 0.46, y: 0.82, url: root + '2024/07/29/%E5%90%8C%E4%BD%99%E6%9C%80%E7%9F%AD%E8%B7%AF/' },
      { id: 'math', label: '数论 / 欧几里得 / CRT', cat: 'algo', r: 14, x: 0.65, y: 0.2, url: root + '2024/07/24/shulun/' },
      { id: 'dp', label: '动态规划 & LCIS', cat: 'algo', r: 13, x: 0.64, y: 0.78, url: root + '2024/07/25/%E6%9C%80%E9%95%BF%E4%B8%8A%E5%8D%87%E5%AD%90%E5%BA%8F%E5%88%97/' },
      { id: 'unet', label: 'U-Net 图像分割 & CNN', cat: 'dl', r: 18, x: 0.82, y: 0.36, url: root + '2026/11/02/unet-learning-notes/' },
      { id: 'night', label: '《失眠的信》夜读', cat: 'life', r: 14, x: 0.83, y: 0.7, url: root + '2024/07/25/%E6%9D%82%E5%BF%B5/' }
    ];
    const edges = [
      ['core', 'segtree'], ['core', 'cdq'], ['core', 'graph'], ['core', 'math'], ['core', 'dp'], ['core', 'unet'], ['core', 'night'],
      ['segtree', 'dynseg'], ['segtree', 'scanline'], ['dynseg', 'scanline'], ['cdq', 'segtree'], ['graph', 'dp'], ['math', 'dp']
    ];
    const colors = { core: '#f59e0b', algo: '#2979b8', dl: '#7a5ec7', life: '#c8527a' };
    let sw = 760, sh = 340, hoveredNode = null, draggedNode = null, dragMoved = false;

    const resizeStarMap = () => {
      const rect = starCanvas.parentElement.getBoundingClientRect();
      sw = Math.max(300, rect.width);
      sh = Math.max(260, rect.height);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      starCanvas.width = sw * dpr;
      starCanvas.height = sh * dpr;
      starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes.forEach((n, i) => {
        if (n.px === undefined) {
          n.px = n.x * sw;
          n.py = n.y * sh;
          n.phase = i * 0.9;
        } else {
          n.px = Math.min(sw - 30, Math.max(30, n.px));
          n.py = Math.min(sh - 30, Math.max(30, n.py));
        }
      });
    };
    resizeStarMap();
    addEventListener('resize', resizeStarMap);

    const findNode = id => nodes.find(n => n.id === id);

    const drawStarMap = time => {
      starCtx.clearRect(0, 0, sw, sh);
      const isDark = document.documentElement.dataset.theme === 'dark';

      // Gentle float
      nodes.forEach(n => {
        if (n !== draggedNode) {
          n.drawX = n.px + Math.sin(time * 0.0012 + n.phase) * 3.5;
          n.drawY = n.py + Math.cos(time * 0.0015 + n.phase) * 3.5;
        } else {
          n.drawX = n.px;
          n.drawY = n.py;
        }
      });

      // Edges
      edges.forEach(([aId, bId]) => {
        const a = findNode(aId), b = findNode(bId);
        if (!a || !b) return;
        const active = hoveredNode && (hoveredNode === a || hoveredNode === b);
        starCtx.beginPath();
        starCtx.moveTo(a.drawX, a.drawY);
        starCtx.lineTo(b.drawX, b.drawY);
        starCtx.strokeStyle = active
          ? (isDark ? 'rgba(99, 179, 237, 0.75)' : 'rgba(41, 121, 184, 0.65)')
          : (isDark ? 'rgba(148, 184, 224, 0.18)' : 'rgba(41, 121, 184, 0.18)');
        starCtx.lineWidth = active ? 2.2 : 1.2;
        starCtx.stroke();
      });

      // Nodes
      nodes.forEach(n => {
        const isHover = hoveredNode === n;
        const col = colors[n.cat] || colors.algo;
        const radius = isHover ? n.r * 1.18 : n.r;

        // Outer halo
        starCtx.beginPath();
        starCtx.arc(n.drawX, n.drawY, radius + (isHover ? 9 : 5), 0, Math.PI * 2);
        starCtx.fillStyle = col + (isHover ? '38' : '1c');
        starCtx.fill();

        // Core sphere
        starCtx.beginPath();
        starCtx.arc(n.drawX, n.drawY, radius, 0, Math.PI * 2);
        starCtx.fillStyle = col;
        starCtx.fill();
        starCtx.lineWidth = 2;
        starCtx.strokeStyle = '#ffffff';
        starCtx.stroke();

        // Label
        starCtx.font = `${isHover ? '700' : '600'} 12px "Inter", "Microsoft YaHei", sans-serif`;
        starCtx.textAlign = 'center';
        starCtx.fillStyle = isDark ? '#ebf2fa' : '#152336';
        starCtx.fillText(n.label, n.drawX, n.drawY + radius + 16);
      });

      requestAnimationFrame(drawStarMap);
    };
    requestAnimationFrame(drawStarMap);

    const nodeAtPos = (x, y) => {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const dx = x - (n.drawX || n.px), dy = y - (n.drawY || n.py);
        if (Math.hypot(dx, dy) <= n.r + 8) return n;
      }
      return null;
    };

    starCanvas.addEventListener('pointermove', e => {
      const rect = starCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (draggedNode) {
        dragMoved = true;
        draggedNode.px = Math.min(sw - 24, Math.max(24, x));
        draggedNode.py = Math.min(sh - 24, Math.max(24, y));
      }
      hoveredNode = nodeAtPos(x, y);
      starCanvas.style.cursor = draggedNode ? 'grabbing' : hoveredNode ? 'pointer' : 'grab';
      if (starTooltip) {
        if (hoveredNode) {
          starTooltip.hidden = false;
          starTooltip.textContent = `✦ 点击前往：${hoveredNode.label}`;
          starTooltip.style.left = `${hoveredNode.drawX}px`;
          starTooltip.style.top = `${hoveredNode.drawY}px`;
        } else {
          starTooltip.hidden = true;
        }
      }
    });

    starCanvas.addEventListener('pointerdown', e => {
      const rect = starCanvas.getBoundingClientRect();
      const hit = nodeAtPos(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        draggedNode = hit;
        dragMoved = false;
      }
    });

    addEventListener('pointerup', () => {
      if (draggedNode && !dragMoved && draggedNode.url) {
        location.href = draggedNode.url;
      }
      draggedNode = null;
    });
  }

  // ── 7. Interactive Witch / Neko Mascot Companion ──
  const mascotWidget = $('#mascot-widget'), mascotSpeech = $('#mascot-speech'), mascotBtn = $('#mascot-btn'), mascotToggle = $('#mascot-toggle-bubble');
  let triggerRandomApple = () => {};
  const mascotLines = [
    '喵呜～今天也在写线段树吗？记得 pushdown 懒标记不要漏掉哦 ✨',
    '点击创作足迹的任意小方格，就能放一颗红苹果 🍎 给小蛇吃喵！',
    '你知道吗？文章里的所有数学公式，点一下就能直接复制 LaTeX 源码喵～',
    '“不执笔墨，便化丹青。” 累了的话，点右下角的唱片听听歌吧 🎵',
    'U-Net 的跳跃连接就像记忆的桥梁，把浅层的细节送到深层的语义里喵～',
    '按 Ctrl + K 可以直接召唤全站搜索魔法阵哦 🔍'
  ];
  let lineIdx = 0;

  if (mascotWidget && mascotSpeech) {
    if (storage.get('lumina-mascot-hidden', false)) mascotWidget.classList.add('bubble-hidden');
    const nextQuote = () => {
      lineIdx = (lineIdx + 1) % mascotLines.length;
      mascotSpeech.textContent = mascotLines[lineIdx];
      mascotWidget.classList.remove('bubble-hidden');
    };
    mascotBtn?.addEventListener('click', nextQuote);
    mascotToggle?.addEventListener('click', () => {
      const hidden = mascotWidget.classList.toggle('bubble-hidden');
      storage.set('lumina-mascot-hidden', hidden);
    });
    $$('[data-mascot-action]').forEach(btn => btn.addEventListener('click', () => {
      const action = btn.dataset.mascotAction;
      if (action === 'quote') nextQuote();
      else if (action === 'bg') toggleWallpaper();
      else if (action === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (action === 'apple') {
        const heatmap = $('.upload-section');
        if (heatmap) {
          heatmap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          triggerRandomApple();
        } else {
          location.href = root + '#journal';
        }
      }
    }));
  }

  // ── 8. Theme Toggle & Mobile Menu ──
  const themeToggle = $('.theme-toggle');
  const syncThemeLabel = () => themeToggle?.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? '切换为浅色主题' : '切换为深色主题');
  syncThemeLabel();
  themeToggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lumina-theme', theme); } catch {}
    syncThemeLabel();
    toast(theme === 'dark' ? '🌙 已开启深色夜读模式' : '☀️ 已切换至浅色晴空模式');
  });

  $('.menu-toggle')?.addEventListener('click', event => {
    const button = event.currentTarget, nav = $('.mobile-nav'), open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '收起菜单' : '展开菜单');
    if (nav) nav.hidden = !open;
  });

  $$('.to-top').forEach(button => button.addEventListener('click', () => window.scrollTo({
    top: 0,
    behavior: reducedMotion.matches ? 'instant' : 'smooth'
  })));

  // ── 9. Article Lists, Filtering & View Switcher ──
  const list = $('.post-list');
  let filter = 'all', tag = '', limit = list?.dataset.pageSize ? Number(list.dataset.pageSize) : Infinity;
  const rows = list ? $$('.post-row', list) : [];
  const saved = () => storage.get('lumina-saved', []);
  const updateSavedCount = () => {
    const count = saved().filter(url => rows.some(row => $('.row-content h3 a', row)?.pathname === url)).length;
    $$('.saved-count').forEach(el => { el.textContent = count; });
  };
  const updateList = () => {
    const bookmarks = saved();
    const matches = rows.filter(row => {
      const kindMatch = filter === 'all' || (filter === 'saved' ? bookmarks.includes($('.row-content h3 a', row)?.pathname) : row.dataset.kind === filter);
      const tagMatch = !tag || $$('.row-tags a', row).some(a => a.textContent.trim() === '# ' + tag) || row.dataset.tags.split(' ').includes(tag);
      return kindMatch && tagMatch;
    });
    rows.forEach(row => { row.hidden = true; });
    matches.slice(0, limit).forEach(row => { row.hidden = false; });
    $$('[data-filter]').forEach(button => {
      const active = button.dataset.filter === filter && !tag;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('[data-tag]').forEach(button => {
      const active = button.dataset.tag === tag;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const more = $('.load-more'), empty = $('.filter-empty'), end = $('.list-end');
    if (more) more.hidden = matches.length <= limit;
    if (empty) empty.hidden = matches.length !== 0;
    if (end) end.hidden = matches.length === 0 || matches.length > limit;
    const title = $('#collection-title');
    if (title) {
      title.textContent = tag ? '# ' + tag : filter === 'all' ? '全部文章' : filter === 'saved' ? '本地收藏' : filter;
      const count = document.createElement('small');
      count.textContent = `${matches.length} 篇`;
      title.append(count);
    }
    updateSavedCount();
  };
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    tag = '';
    limit = list?.dataset.pageSize ? Number(list.dataset.pageSize) : Infinity;
    updateList();
  }));
  $$('[data-tag]').forEach(button => button.addEventListener('click', () => {
    tag = tag === button.dataset.tag ? '' : button.dataset.tag;
    filter = 'all';
    updateList();
  }));
  $('.reset-filter')?.addEventListener('click', () => { filter = 'all'; tag = ''; updateList(); });
  $('.load-more')?.addEventListener('click', () => { limit += Number(list.dataset.pageSize); updateList(); });
  if (list) updateList();

  const setView = view => {
    list?.classList.toggle('grid-view', view === 'grid');
    $$('[data-view]').forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };
  $$('[data-view]').forEach(button => button.addEventListener('click', () => {
    setView(button.dataset.view);
    storage.set('lumina-view', button.dataset.view);
  }));
  if ($('[data-view]')) setView(storage.get('lumina-view', 'list'));

  // ── 10. Instant Search Modal ──
  const searchDialog = $('.search-dialog'), searchInput = $('#search-input'), results = $('#search-results');
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let searchData = null, request = null;
  const highlight = (text, query) => {
    if (!query) return escapeHTML(text);
    const lower = text.toLocaleLowerCase(), needle = query.toLocaleLowerCase();
    let cursor = 0, index, output = '';
    while ((index = lower.indexOf(needle, cursor)) !== -1) {
      output += escapeHTML(text.slice(cursor, index)) + '<mark>' + escapeHTML(text.slice(index, index + query.length)) + '</mark>';
      cursor = index + query.length;
    }
    return output + escapeHTML(text.slice(cursor));
  };
  const renderSearch = () => {
    if (!searchData) return;
    const query = searchInput.value.trim(), words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const found = searchData.map(post => {
      const title = post.title.toLocaleLowerCase(), tags = post.tags.join(' ').toLocaleLowerCase(), haystack = (title + ' ' + tags + ' ' + post.description + ' ' + post.text).toLocaleLowerCase();
      return {
        post,
        score: words.every(word => haystack.includes(word)) ? words.reduce((n, word) => n + (title.includes(word) ? 10 : 0) + (tags.includes(word) ? 5 : 0) + 1, 0) : 0
      };
    }).filter(item => !words.length || item.score).sort((a, b) => b.score - a.score).slice(0, 20);
    $('.search-caption').textContent = query ? `找到 ${found.length} 篇相关笔记` : '随意翻翻，或搜索标题、标签与正文';
    results.replaceChildren();
    if (!found.length) {
      const message = document.createElement('p');
      message.className = 'search-empty';
      message.textContent = '没有找到匹配的笔记，试试更短的关键词吧。';
      results.append(message);
      return;
    }
    found.forEach(({ post }) => {
      const link = document.createElement('a');
      link.className = 'search-result';
      link.href = post.url;
      const source = post.description || post.text;
      let snippet = source;
      if (query) {
        const at = post.text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
        if (at >= 0) snippet = (at > 25 ? '…' : '') + post.text.slice(Math.max(0, at - 25), at + 110);
      }
      link.innerHTML = `<small>${escapeHTML(post.kind)} · ${escapeHTML(post.date)}${post.locked ? ' · 密码保护' : ''}</small><h3>${highlight(post.title, query)}</h3><p>${highlight(snippet.slice(0, 160), query)}</p>`;
      results.append(link);
    });
  };
  const loadSearch = async () => {
    if (searchData) { renderSearch(); return; }
    results.innerHTML = '<p class="search-empty">正在载入索引……</p>';
    try {
      request ||= fetch(root + 'search.json').then(response => { if (!response.ok) throw new Error('Unavailable'); return response.json(); });
      searchData = await request;
      renderSearch();
    } catch {
      request = null;
      results.innerHTML = '<p class="search-empty">搜索索引暂时未能加载，请稍后重试。</p>';
    }
  };
  const openSearch = () => {
    if (!searchDialog.open) searchDialog.showModal();
    searchInput.focus();
    loadSearch();
  };
  $$('.search-trigger').forEach(button => button.addEventListener('click', openSearch));
  $('.search-close')?.addEventListener('click', () => searchDialog.close());
  searchInput?.addEventListener('input', renderSearch);
  searchInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter' && $('.search-result', results)) {
      event.preventDefault();
      $('.search-result', results).click();
    }
  });
  searchDialog?.addEventListener('click', event => {
    if (event.target === searchDialog) {
      const r = searchDialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) searchDialog.close();
    }
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });

  // ── 11. Image Lightbox ──
  const lightbox = $('.lightbox');
  const showImage = (url, caption) => {
    if (!lightbox) return;
    const img = $('img', lightbox);
    img.src = url;
    img.alt = caption || '';
    $('p', lightbox).textContent = caption || '';
    lightbox.showModal();
  };
  $$('[data-image]').forEach(button => button.addEventListener('click', () => showImage(button.dataset.image, button.dataset.caption)));
  $('.lightbox-close')?.addEventListener('click', () => lightbox.close());
  lightbox?.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });

  // ── 12. Contribution Heatmap & Interactive Apple-Eating Snake ──
  const uploadData = $('#upload-data');
  if (uploadData) {
    const records = JSON.parse(uploadData.textContent), yearSelect = $('#upload-year'), grid = $('.contribution-grid'), months = $('.contribution-months'), status = $('#upload-status'), detail = $('#upload-detail');
    const scoreEl = $('#snake-apples-eaten'), scorePill = $('#snake-score-pill');
    const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(date));
    const today = localDate(new Date()), currentYear = Number(today.slice(0, 4));
    const years = [...new Set([currentYear, ...records.map(record => Number(localDate(record.date).slice(0, 4)))])].sort((a, b) => b - a);
    years.forEach(year => { const option = document.createElement('option'); option.value = year; option.textContent = year; yearSelect.append(option); });
    const byDay = new Map();
    records.forEach(record => { const day = localDate(record.date); if (!byDay.has(day)) byDay.set(day, []); byDay.get(day).push(record); });
    const describe = day => {
      const count = (byDay.get(day) || []).length;
      return `${day.replace(/-/g, '.')} · ${count} 次提交（点击可投喂苹果 🍎）`;
    };

    let placeAppleAtDay = () => {};
    const onSquareClick = button => {
      const day = button.dataset.day, entries = byDay.get(day) || [];
      placeAppleAtDay(day);
      detail.replaceChildren();
      $$('.contribution-day[aria-pressed=true]').forEach(el => el.setAttribute('aria-pressed', 'false'));
      button.setAttribute('aria-pressed', 'true');
      detail.hidden = !entries.length;
      entries.forEach(record => {
        const link = document.createElement('a');
        link.href = 'https://github.com/Nuoziy/Nuoziy.github.io/commit/' + record.sha;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const label = document.createElement('span'), sha = document.createElement('code');
        label.textContent = record.subject.startsWith('Site updated:') ? '更新博客内容' : record.subject === 'First commit' ? '首次发布' : record.subject === 'Create CNAME' ? '绑定域名 luosky1.com' : record.subject;
        sha.textContent = record.sha.slice(0, 7) + ' ↗';
        link.append(label, sha);
        detail.append(link);
      });
    };

    let restartSnake = () => {};
    const renderYear = () => {
      const year = Number(yearSelect.value), first = new Date(Date.UTC(year, 0, 1)), lastDate = new Date(Date.UTC(year, 11, 31)), days = Math.round((lastDate - first) / 86400000) + 1, offset = first.getUTCDay(), weeks = Math.ceil((offset + days) / 7);
      const uploads = records.filter(record => localDate(record.date).startsWith(String(year))).length;
      $('.upload-total').textContent = `· ${uploads} 次更新`;
      grid.style.setProperty('--weeks', weeks);
      months.style.setProperty('--weeks', weeks);
      grid.replaceChildren();
      months.replaceChildren();
      detail.hidden = true;
      for (let month = 0; month < 12; month++) {
        const date = new Date(Date.UTC(year, month, 1)), day = Math.round((date - first) / 86400000), label = document.createElement('span');
        label.textContent = (month + 1) + '月';
        label.style.gridColumn = String(Math.floor((offset + day) / 7) + 1);
        months.append(label);
      }
      for (let i = 0; i < weeks * 7; i++) {
        const number = i - offset, button = document.createElement('button');
        button.className = 'contribution-day';
        if (number < 0 || number >= days) {
          button.classList.add('spacer');
          button.disabled = true;
          button.setAttribute('aria-hidden', 'true');
          grid.append(button);
          continue;
        }
        const day = new Date(Date.UTC(year, 0, number + 1)).toISOString().slice(0, 10), count = (byDay.get(day) || []).length;
        button.dataset.day = day;
        button.dataset.level = String(Math.min(4, count));
        button.title = describe(day);
        button.setAttribute('aria-label', describe(day));
        button.setAttribute('aria-pressed', 'false');
        button.tabIndex = -1;
        if (day > today) button.classList.add('future');
        button.addEventListener('click', () => onSquareClick(button));
        button.addEventListener('pointerenter', () => {
          if (!apples.size) status.textContent = describe(day);
        });
        grid.append(button);
      }
      const squares = $$('.contribution-day:not(.spacer)', grid), latest = squares.filter(button => Number(button.dataset.level) > 0).at(-1) || squares.at(-1);
      if (latest) latest.tabIndex = 0;
      restartSnake();
      requestAnimationFrame(() => {
        const scroller = $('.contribution-scroll');
        scroller.scrollLeft = Math.max(0, (latest?.offsetLeft || 0) - scroller.clientWidth * 0.65);
      });
    };

    const snakeLayer = document.createElement('div');
    snakeLayer.className = 'contribution-snake';
    snakeLayer.setAttribute('aria-hidden', 'true');
    const legend = $('.contribution-legend'), toggle = document.createElement('button');
    toggle.className = 'snake-toggle';
    toggle.setAttribute('aria-label', '暂停小蛇');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.innerHTML = '<svg width="18" height="12" viewBox="0 0 28 18" fill="currentColor" aria-hidden="true"><rect x="2" y="10" width="5" height="5" rx="1" opacity=".45"/><rect x="8" y="10" width="5" height="5" rx="1" opacity=".65"/><rect x="14" y="10" width="5" height="5" rx="1" opacity=".85"/><rect x="18" y="2" width="9" height="9" rx="1.5"/></svg><span>暂停小蛇</span>';
    legend.prepend(toggle);

    let cells = [], coordMap = new Map(), dayMap = new Map(), snake = [], apples = new Set(), maxLen = 8, applesEaten = storage.get('lumina-apples-eaten', 0);
    let direction = [1, 0], timer = 0, manualPause = false, inView = true, step = 0;
    if (scoreEl) scoreEl.textContent = String(applesEaten);

    const indexAt = (column, row) => {
      const idx = coordMap.get(`${column},${row}`);
      return idx !== undefined ? idx : -1;
    };

    const paintSnake = (justAteIndex = -1) => {
      const positions = new Map(snake.map((index, i) => [index, i]));
      cells.forEach((cell, index) => {
        const position = positions.get(index), active = position !== undefined, isApple = apples.has(index);
        cell.block.classList.toggle('active', active);
        cell.block.classList.toggle('head', position === 0);
        cell.block.classList.toggle('apple', isApple && !active);
        cell.button?.classList.toggle('has-apple', isApple);
        if (index === justAteIndex) {
          cell.block.classList.remove('eat-burst');
          void cell.block.offsetWidth;
          cell.block.classList.add('eat-burst');
        }
        if (isApple && !active) {
          cell.block.style.opacity = '1';
          cell.block.style.setProperty('--block-scale', '1.35');
          return;
        }
        if (!active) {
          cell.block.style.setProperty('--block-scale', '.45');
          cell.block.style.opacity = '0';
          return;
        }
        const strength = 1 - position / Math.max(1, snake.length);
        const hueMix = Math.max(0, Math.min(1, (1 - strength) * 0.85));
        const blue = [41, 121, 184], lavender = [142, 108, 224];
        const color = blue.map((v, i) => Math.round(v + (lavender[i] - v) * hueMix));
        cell.block.style.backgroundColor = `rgb(${color.join(',')})`;
        cell.block.style.opacity = String(0.45 + strength * 0.55);
        cell.block.style.setProperty('--block-scale', position === 0 ? '1.38' : String(0.86 + strength * 0.26));
        cell.block.style.zIndex = position === 0 ? '3' : '2';
      });
    };

    const findNextStepToApple = () => {
      if (!apples.size || !snake.length) return null;
      const headIdx = snake[0];
      const blocked = new Set(snake.slice(0, -1));
      const queue = [[headIdx, null]];
      const visited = new Set([headIdx]);
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];

      while (queue.length) {
        const [currIdx, firstMove] = queue.shift();
        if (apples.has(currIdx) && firstMove) return firstMove;
        const curr = cells[currIdx];
        if (!curr) continue;
        for (const d of dirs) {
          const nextIdx = indexAt(curr.col + d[0], curr.row + d[1]);
          if (nextIdx >= 0 && !visited.has(nextIdx) && !blocked.has(nextIdx)) {
            visited.add(nextIdx);
            queue.push([nextIdx, firstMove || { d, i: nextIdx }]);
          }
        }
      }
      const head = cells[headIdx];
      const targetIdx = [...apples][0], target = cells[targetIdx];
      if (!head || !target) return null;
      const candidates = dirs
        .map(d => ({ d, i: indexAt(head.col + d[0], head.row + d[1]) }))
        .filter(c => c.i >= 0 && !blocked.has(c.i))
        .sort((a, b) => {
          const ca = cells[a.i], cb = cells[b.i];
          const da = Math.abs(ca.col - target.col) + Math.abs(ca.row - target.row);
          const db = Math.abs(cb.col - target.col) + Math.abs(cb.row - target.row);
          return da - db;
        });
      return candidates[0] || null;
    };

    const advanceSnake = () => {
      const head = cells[snake[0]];
      if (!head) return;
      const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      let next = findNextStepToApple();
      if (!next) {
        const available = directions
          .map(d => ({ d, i: indexAt(head.col + d[0], head.row + d[1]) }))
          .filter(choice => choice.i >= 0 && !snake.slice(0, -1).includes(choice.i));
        const straight = available.find(choice => choice.d[0] === direction[0] && choice.d[1] === direction[1]);
        next = straight && Math.random() > 0.28 ? straight : available[Math.floor(Math.random() * available.length)];
      }
      if (!next) {
        snake.reverse();
        direction = [-direction[0], -direction[1]];
        paintSnake();
        return;
      }
      snake.unshift(next.i);
      direction = next.d;
      step++;
      let ateIdx = -1;
      if (apples.has(next.i)) {
        apples.delete(next.i);
        ateIdx = next.i;
        maxLen = Math.min(28, maxLen + 1);
        applesEaten++;
        storage.set('lumina-apples-eaten', applesEaten);
        if (scoreEl) scoreEl.textContent = String(applesEaten);
        if (scorePill) {
          scorePill.classList.remove('bump');
          void scorePill.offsetWidth;
          scorePill.classList.add('bump');
        }
        status.textContent = apples.size
          ? `😋 咔嚓！小蛇吃到了一颗苹果，还有 ${apples.size} 颗在路上～`
          : `🎉 咔嚓！小蛇吃掉了苹果（累计投喂 ${applesEaten} 颗，当前体长 ${snake.length} 格）`;
        syncSnake();
      }
      while (snake.length > maxLen) snake.pop();
      paintSnake(ateIdx);
    };

    const syncSnake = () => {
      clearInterval(timer);
      const speed = apples.size > 0 ? 170 : 410;
      if (!document.hidden && !reducedMotion.matches && !manualPause && inView) {
        timer = setInterval(advanceSnake, speed);
      }
    };

    const measureSnake = () => {
      snakeLayer.replaceChildren();
      coordMap.clear();
      dayMap.clear();
      apples.clear();
      const children = [...grid.children];
      cells = $$('.contribution-day[data-day]', grid).map((button, idx) => {
        const i = children.indexOf(button), col = Math.floor(i / 7), row = i % 7;
        const block = document.createElement('span');
        block.className = 'snake-block';
        block.style.left = (button.offsetLeft + button.offsetWidth / 2) + 'px';
        block.style.top = (button.offsetTop + button.offsetHeight / 2) + 'px';
        block.style.width = button.offsetWidth + 'px';
        block.style.height = button.offsetHeight + 'px';
        snakeLayer.append(block);
        coordMap.set(`${col},${row}`, idx);
        dayMap.set(button.dataset.day, idx);
        return { col, row, block, button, day: button.dataset.day };
      });
      const startColumn = Math.min(38, Math.floor(Number(grid.style.getPropertyValue('--weeks')) * 0.7));
      snake = Array.from({ length: maxLen }, (_, i) => indexAt(startColumn - i, 3)).filter(i => i >= 0);
      direction = [1, 0];
      step = 0;
      const seedCols = [Math.min(44, startColumn + 5), Math.max(8, startColumn - 12)];
      seedCols.forEach((c, idx) => {
        const seedIdx = indexAt(c, idx === 0 ? 1 : 5);
        if (seedIdx >= 0 && !snake.includes(seedIdx)) apples.add(seedIdx);
      });
      paintSnake();
    };

    placeAppleAtDay = day => {
      const idx = dayMap.get(day);
      if (idx === undefined) return;
      if (snake[0] === idx) {
        toast('刚好投喂到小蛇嘴里啦 🍎');
        return;
      }
      if (apples.has(idx)) {
        apples.delete(idx);
        status.textContent = `已收起 ${day.replace(/-/g, '.')} 上的苹果`;
      } else {
        apples.add(idx);
        const count = (byDay.get(day) || []).length;
        status.textContent = `🍎 已在 ${day.replace(/-/g, '.')}（${count} 次提交）放上苹果，小蛇加速冲刺中！`;
        if (manualPause) {
          manualPause = false;
          toggle.setAttribute('aria-pressed', 'false');
          $('span', toggle).textContent = '暂停小蛇';
        }
      }
      paintSnake();
      syncSnake();
    };

    triggerRandomApple = () => {
      if (!cells.length) return;
      const candidate = cells[Math.floor(Math.random() * cells.length)];
      if (candidate) {
        apples.add(dayMap.get(candidate.day));
        paintSnake();
        syncSnake();
        toast(`🍎 看板娘帮你在 ${candidate.day} 投喂了一颗苹果！`);
      }
    };

    restartSnake = () => {
      if (!snakeLayer.isConnected) grid.append(snakeLayer);
      measureSnake();
      syncSnake();
    };

    yearSelect.addEventListener('change', renderYear);
    renderYear();

    toggle.addEventListener('click', () => {
      manualPause = !manualPause;
      toggle.setAttribute('aria-pressed', String(manualPause));
      $('span', toggle).textContent = manualPause ? '继续小蛇' : '暂停小蛇';
      syncSnake();
    });
    addEventListener('resize', restartSnake);
    document.addEventListener('visibilitychange', syncSnake);
  }

  // ── 13. Article Reading Enhancements: Mac Geek Codeblocks & Copyable KaTeX ──
  const article = $('.article-body');
  if (!article) return;

  const setupCodeAndMath = () => {
    $$('figure.highlight', article).forEach(figure => {
      if ($('.code-header', figure)) return;
      const header = document.createElement('div');
      header.className = 'code-header';

      const left = document.createElement('div');
      left.className = 'code-mac-left';
      const dots = document.createElement('span');
      dots.className = 'mac-dots';
      dots.innerHTML = '<i></i><i></i><i></i>';
      const language = document.createElement('span');
      language.textContent = [...figure.classList].find(c => c !== 'highlight')?.toUpperCase() || 'CODE';
      left.append(dots, language);

      const actions = document.createElement('div');
      actions.className = 'code-actions';
      const foldBtn = document.createElement('button');
      foldBtn.className = 'code-fold';
      foldBtn.textContent = '折叠';
      foldBtn.addEventListener('click', () => {
        const folded = figure.classList.toggle('is-folded');
        foldBtn.textContent = folded ? '展开' : '折叠';
      });

      const copyBtn = document.createElement('button');
      copyBtn.className = 'code-copy';
      copyBtn.textContent = '复制代码';
      copyBtn.addEventListener('click', async () => {
        try {
          await copy($('.code pre', figure)?.textContent || $('pre', figure)?.textContent || '');
          copyBtn.textContent = '已复制 ✓';
          toast('📋 代码已复制到剪贴板');
          setTimeout(() => copyBtn.textContent = '复制代码', 2000);
        } catch {
          toast('请手动选中代码复制');
        }
      });

      actions.append(foldBtn, copyBtn);
      header.append(left, actions);
      figure.prepend(header);
    });

    $$('.katex-copyable', article).forEach(el => {
      if (el.dataset.copyReady) return;
      el.dataset.copyReady = 'true';
      el.addEventListener('click', async () => {
        const tex = el.dataset.tex;
        if (!tex) return;
        try {
          await copy(tex);
          toast(`∑ 已复制 LaTeX 公式：${tex.slice(0, 32)}${tex.length > 32 ? '…' : ''}`);
        } catch {
          toast('复制 LaTeX 失败');
        }
      });
    });

    $$('img', article).forEach(img => {
      if (img.dataset.zoomReady) return;
      img.dataset.zoomReady = 'true';
      img.addEventListener('click', () => showImage(img.src, img.alt));
    });
  };
  setupCodeAndMath();

  let headings = [], tocLinks = [];
  const setupToc = () => {
    headings = $$('h1[id],h2[id],h3[id]', article);
    tocLinks = $$('#article-toc a, .mobile-toc a');
  };
  setupToc();

  window.addEventListener('hexo-blog-decrypt', () => {
    setupCodeAndMath();
    const nav = $('#article-toc');
    if (nav) {
      nav.replaceChildren();
      const ol = document.createElement('ol');
      ol.className = 'toc';
      $$('h1,h2,h3', article).forEach((heading, i) => {
        if (!heading.id) heading.id = 'section-' + i;
        const li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + encodeURIComponent(heading.id);
        a.textContent = heading.textContent;
        li.append(a);
        ol.append(li);
      });
      nav.append(ol);
      const mobile = $('.mobile-toc nav');
      if (mobile) mobile.replaceChildren(ol.cloneNode(true));
      setupToc();
    }
  });

  const sizeButton = $('.type-size');
  let fontSize = storage.get('lumina-font-size', 16);
  const applySize = () => document.documentElement.style.setProperty('--article-size', fontSize + 'px');
  applySize();
  sizeButton?.addEventListener('click', () => {
    fontSize = fontSize >= 20 ? 16 : fontSize + 2;
    applySize();
    storage.set('lumina-font-size', fontSize);
    toast(`正文字号：${fontSize}px`);
  });

  $('.focus-toggle')?.addEventListener('click', event => {
    const active = document.body.classList.toggle('focus-mode');
    event.currentTarget.setAttribute('aria-pressed', String(active));
    toast(active ? '已开启专注阅读模式' : '已退出专注阅读模式');
  });

  const bookmark = $('.bookmark-toggle');
  const syncBookmark = () => {
    const active = saved().includes(location.pathname);
    bookmark?.setAttribute('aria-pressed', String(active));
  };
  syncBookmark();
  bookmark?.addEventListener('click', () => {
    const all = saved(), index = all.indexOf(location.pathname);
    if (index >= 0) all.splice(index, 1);
    else all.push(location.pathname);
    storage.set('lumina-saved', all);
    syncBookmark();
    toast(index >= 0 ? '已移出本地收藏' : '已加入本地收藏');
  });

  $('.share-button')?.addEventListener('click', async () => {
    try {
      await copy(location.origin + location.pathname);
      toast('文章链接已复制');
    } catch {
      toast('请直接从地址栏复制链接');
    }
  });

  let tick = false;
  const updateReading = () => {
    const rect = article.getBoundingClientRect();
    const height = Math.max(1, article.scrollHeight - innerHeight * 0.65);
    const progress = Math.max(0, Math.min(100, (-rect.top + innerHeight * 0.2) / height * 100));
    $('.reading-progress').style.width = progress + '%';
    if ($('#reading-percent')) $('#reading-percent').textContent = Math.round(progress);
    let active = headings[0];
    headings.forEach(h => { if (h.getBoundingClientRect().top < innerHeight * 0.3) active = h; });
    tocLinks.forEach(link => {
      let id = '';
      try { id = decodeURIComponent(link.hash.slice(1)); } catch {}
      link.classList.toggle('active', id === active?.id);
    });
    tick = false;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(updateReading); } }, { passive: true });
  addEventListener('resize', updateReading);
  updateReading();
})();
