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
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2300);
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

  // ── 1. Four-Season Scene Switcher (Sky -> Winter -> Sakura -> Live Video) ──
  const scenes = [
    { id: 'sky', label: '苍穹', msg: '🌌 苍穹之海 · 天青画卷' },
    { id: 'winter', label: '初雪', msg: '❄️ 窗畔初雪 · 星紫画卷' },
    { id: 'sakura', label: '樱霞', msg: '🌸 花影暖阳 · 绯粉画卷' },
    { id: 'video', label: '动态', msg: '✨ 动态壁纸 · 与你相恋到生命尽头' }
  ];
  const wallpaperVideo = $('#wallpaper-video');
  const syncScene = (announce = false) => {
    const currentId = document.documentElement.dataset.scene || 'sky';
    const current = scenes.find(s => s.id === currentId) || scenes[0];
    const labelEl = $('#scene-label');
    if (labelEl) labelEl.textContent = current.label;
    if (wallpaperVideo) {
      if (current.id === 'video' && !reducedMotion.matches) {
        if (!wallpaperVideo.getAttribute('src')) wallpaperVideo.src = wallpaperVideo.dataset.src;
        wallpaperVideo.muted = true;
        wallpaperVideo.play().catch(() => {});
      } else {
        wallpaperVideo.pause();
      }
    }
    if (announce) toast(current.msg);
  };

  const cycleScene = () => {
    const currentId = document.documentElement.dataset.scene || 'sky';
    const idx = scenes.findIndex(s => s.id === currentId);
    const next = scenes[(idx + 1) % scenes.length];
    document.documentElement.dataset.scene = next.id;
    try { localStorage.setItem('lumina-scene', next.id); } catch {}
    syncScene(true);
  };

  $$('.scene-toggle').forEach(btn => btn.addEventListener('click', cycleScene));
  syncScene(false);

  // ── 2. Gentle Ambient Snow Canvas (Throttled & GPU Friendly) ──
  const snow = $('#snow'), snowContext = snow?.getContext('2d');
  if (snowContext) {
    let flakes = [], w = 0, h = 0, frame = 0, last = 0;
    const resizeSnow = () => {
      w = innerWidth;
      h = innerHeight;
      snow.width = w;
      snow.height = h;
      const count = Math.max(14, Math.min(34, Math.round(w * h / 45000)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 1.5,
        speed: 9 + Math.random() * 13,
        phase: Math.random() * 6.28,
        alpha: 0.22 + Math.random() * 0.38
      }));
    };
    const drawSnow = time => {
      const delta = Math.min((time - last) / 1000 || 0.016, 0.05);
      last = time;
      snowContext.clearRect(0, 0, w, h);
      snowContext.fillStyle = '#ffffff';
      for (const flake of flakes) {
        flake.phase += delta * 0.35;
        flake.x += (Math.sin(flake.phase) * 3.5 - 0.6) * delta;
        flake.y += flake.speed * delta;
        if (flake.y > h + 5) { flake.y = -5; flake.x = Math.random() * w; }
        if (flake.x < -5) flake.x = w + 5;
        snowContext.globalAlpha = flake.alpha;
        snowContext.beginPath();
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
  }

  // ── 3. Starlight Cursor Trail & Click Fireworks (Sleeps at 0 CPU when idle) ──
  const cursorCanvas = $('#starlight-cursor'), cursorCtx = cursorCanvas?.getContext('2d');
  if (cursorCtx && !reducedMotion.matches) {
    let cw = 0, ch = 0, particles = [], animId = 0;
    const palette = ['#63b3ed', '#a5b4fc', '#c4b5fd', '#f9a8d4', '#fde047'];
    const resizeCursor = () => {
      cw = innerWidth;
      ch = innerHeight;
      cursorCanvas.width = cw;
      cursorCanvas.height = ch;
    };
    resizeCursor();
    addEventListener('resize', resizeCursor);

    const drawStar = (ctx, x, y, r, color, alpha, rot) => {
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
        drawStar(cursorCtx, p.x, p.y, p.size * p.life, p.color, p.life, p.rot);
      }
      animId = particles.length > 0 ? requestAnimationFrame(stepParticles) : 0;
    };

    let lastTrail = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastTrail < 34) return;
      lastTrail = now;
      particles.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -0.2 + Math.random() * 0.8,
        gravity: 0.02,
        size: 3.2 + Math.random() * 3,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.9,
        decay: 0.032,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.08
      });
      if (particles.length > 70) particles.shift();
      if (!animId) animId = requestAnimationFrame(stepParticles);
    }, { passive: true });

    addEventListener('pointerdown', e => {
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.25;
        const speed = 1.4 + Math.random() * 2.4;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.3,
          gravity: 0.05,
          size: 4 + Math.random() * 4,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.028,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.12
        });
      }
      if (!animId) animId = requestAnimationFrame(stepParticles);
    }, { passive: true });
  }

  // ── 4. Persistent Web Audio API Spectrum Music Capsule ──
  const audio = $('#bgm-audio'), capsule = $('#music-capsule'), playBtn = $('#music-play-btn');
  const musicBar = $('#music-bar'), musicFill = $('#music-bar-fill'), musicTime = $('#music-time');
  const trackTitleEl = $('#music-track-title'), nextTrackBtn = $('#music-next-btn');
  const spectrumCanvas = $('#music-spectrum'), specCtx = spectrumCanvas?.getContext('2d');
  const collapseBtn = $('#music-collapse');

  const playlist = [
    { title: '随风而栖的旋律', url: root + 'aaa.mp3', rate: 1.0 },
    { title: '夜航星 · 八音盒', url: root + 'aaa.mp3', rate: 0.86 },
    { title: '晴空圆舞曲', url: root + 'aaa.mp3', rate: 1.12 }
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
      if (!audio.getAttribute('src') || !audio.src.endsWith('aaa.mp3')) audio.src = track.url;
      audio.playbackRate = track.rate;
      if (trackTitleEl) trackTitleEl.textContent = track.title;
      if (autoPlay) audio.play().catch(() => {});
    };
    loadTrack(trackIdx, false);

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
      const bars = 20, gap = 2, barWidth = (w - gap * (bars - 1)) / bars;
      if (analyser && !audio.paused) analyser.getByteFrequencyData(dataArray);
      for (let i = 0; i < bars; i++) {
        let val = 0.16;
        if (analyser && !audio.paused && dataArray) {
          val = Math.max(0.15, (dataArray[i % dataArray.length] || 0) / 255);
        } else if (!audio.paused) {
          val = 0.2 + 0.65 * Math.abs(Math.sin(performance.now() * 0.005 + i * 0.45));
        }
        const bh = Math.max(3, Math.round(val * h));
        specCtx.fillStyle = '#3b95dc';
        specCtx.fillRect(i * (barWidth + gap), h - bh, barWidth, bh);
      }
      if (!audio.paused) specFrame = requestAnimationFrame(drawSpectrum);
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
        }).catch(() => toast('请再点一次播放音频'));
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
      toast(`🎵 ${playlist[trackIdx].title}`);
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
      audio.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * audio.duration;
    });
    collapseBtn?.addEventListener('click', () => {
      storage.set('lumina-music-collapsed', capsule.classList.toggle('is-collapsed'));
    });
  }

  // ── 5. Minimalist Mascot Companion ──
  const mascotWidget = $('#mascot-widget'), mascotSpeech = $('#mascot-speech'), mascotBtn = $('#mascot-btn');
  let triggerRandomApple = () => {};
  let speakTimer = 0;
  const mascotLines = [
    '喵呜～线段树 pushdown 懒标记一定不要漏掉哦 ✨',
    '点创作足迹的任意小格子，就能放红苹果 🍎 喂小蛇喵！',
    '文章里的数学公式，点一下就能直接复制 LaTeX 源码喵～',
    '右上角的画卷按钮，可以切换苍穹、初雪、樱霞和动态壁纸哦 🎨',
    '鼠标指到文章代码块里的某一行，会有聚光灯高亮喵 💡'
  ];
  let lineIdx = 0;

  if (mascotWidget && mascotSpeech) {
    const popSpeech = text => {
      if (text) mascotSpeech.textContent = text;
      mascotWidget.classList.add('is-speaking');
      clearTimeout(speakTimer);
      speakTimer = setTimeout(() => mascotWidget.classList.remove('is-speaking'), 4200);
    };
    const nextQuote = () => {
      lineIdx = (lineIdx + 1) % mascotLines.length;
      popSpeech(mascotLines[lineIdx]);
    };
    mascotBtn?.addEventListener('click', nextQuote);
    $$('[data-mascot-action]').forEach(btn => btn.addEventListener('click', () => {
      const action = btn.dataset.mascotAction;
      if (action === 'quote') nextQuote();
      else if (action === 'scene') cycleScene();
      else if (action === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (action === 'apple') {
        const heatmap = $('.tile-heatmap');
        if (heatmap) {
          heatmap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          triggerRandomApple();
        } else {
          navigateTo(root);
        }
      }
    }));
  }

  // ── 6. Theme Toggle, Search & Lightbox (Global) ──
  const themeToggle = $('.theme-toggle');
  themeToggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lumina-theme', theme); } catch {}
    toast(theme === 'dark' ? '🌙 夜读模式' : '☀️ 晴空模式');
  });

  $('.menu-toggle')?.addEventListener('click', event => {
    const button = event.currentTarget, nav = $('.mobile-nav'), open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    if (nav) nav.hidden = !open;
  });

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
    }).filter(item => !words.length || item.score).sort((a, b) => b.score - a.score).slice(0, 18);
    $('.search-caption').textContent = query ? `找到 ${found.length} 篇` : '全部笔记';
    results.replaceChildren();
    found.forEach(({ post }) => {
      const link = document.createElement('a');
      link.className = 'search-result';
      link.href = post.url;
      link.innerHTML = `<small>${escapeHTML(post.kind)} · ${escapeHTML(post.date)}</small><h3>${highlight(post.title, query)}</h3><p>${highlight((post.description || post.text).slice(0, 120), query)}</p>`;
      link.addEventListener('click', () => searchDialog.close());
      results.append(link);
    });
  };
  const loadSearch = async () => {
    if (searchData) { renderSearch(); return; }
    try {
      request ||= fetch(root + 'search.json').then(r => r.json());
      searchData = await request;
      renderSearch();
    } catch {}
  };
  const openSearch = () => {
    if (!searchDialog.open) searchDialog.showModal();
    searchInput.focus();
    loadSearch();
  };
  $('.search-close')?.addEventListener('click', () => searchDialog.close());
  searchInput?.addEventListener('input', renderSearch);
  searchDialog?.addEventListener('click', e => { if (e.target === searchDialog) searchDialog.close(); });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLocaleLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  const lightbox = $('.lightbox');
  const showImage = (url, caption) => {
    if (!lightbox) return;
    $('img', lightbox).src = url;
    $('p', lightbox).textContent = caption || '';
    lightbox.showModal();
  };
  $('.lightbox-close')?.addEventListener('click', () => lightbox.close());
  lightbox?.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });

  // ── 7. Page-Specific Initializer (Runs on Initial Load AND after Every PJAX Navigation) ──
  let activeCleanups = [];
  const registerCleanup = fn => activeCleanups.push(fn);

  const initPageContent = () => {
    activeCleanups.forEach(fn => { try { fn(); } catch {} });
    activeCleanups = [];

    $$('.search-trigger').forEach(btn => {
      btn.onclick = openSearch;
    });
    $$('.to-top').forEach(btn => {
      btn.onclick = () => window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    });
    $$('[data-image]').forEach(btn => {
      btn.onclick = () => showImage(btn.dataset.image, btn.dataset.caption);
    });

    // 7a. Hero Cover & Typewriter
    const cover = $('#cinematic-cover');
    if (cover) {
      const enterBlog = () => {
        const target = $('#blog');
        if (target) window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + scrollY - 80), behavior: 'smooth' });
      };
      ['#cover-enter-btn', '#cover-chevron-btn'].forEach(sel => $(sel)?.addEventListener('click', enterBlog));
      const updateParallax = () => {
        const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, cover.offsetHeight)));
        document.documentElement.style.setProperty('--cover-progress', String(progress));
      };
      addEventListener('scroll', updateParallax, { passive: true });
      registerCleanup(() => removeEventListener('scroll', updateParallax));
      updateParallax();
    }

    const typewriterEl = $('#hero-typewriter');
    if (typewriterEl && !reducedMotion.matches) {
      let quotes = [];
      try { quotes = JSON.parse(typewriterEl.dataset.quotes || '[]'); } catch {}
      if (quotes.length > 1) {
        let qIndex = 0, charIndex = quotes[0].length, deleting = true, twTimer = 0;
        const tick = () => {
          const current = quotes[qIndex];
          charIndex += deleting ? -1 : 1;
          typewriterEl.textContent = `“${current.slice(0, charIndex)}”`;
          if (deleting && charIndex <= 0) {
            deleting = false;
            qIndex = (qIndex + 1) % quotes.length;
            twTimer = setTimeout(tick, 320);
          } else if (!deleting && charIndex >= current.length) {
            deleting = true;
            twTimer = setTimeout(tick, 3400);
          } else {
            twTimer = setTimeout(tick, deleting ? 34 : 68);
          }
        };
        twTimer = setTimeout(tick, 3200);
        registerCleanup(() => clearTimeout(twTimer));
      }
    }

    // 7b. 120FPS Hardware-Accelerated SVG Knowledge Star Map
    const starSvg = $('#starmap-svg'), starTooltip = $('#starmap-tooltip');
    if (starSvg) {
      const NS = 'http://www.w3.org/2000/svg';
      const nodes = [
        { id: 'core', label: '知识星系', col: '#f59e0b', r: 17, x: 300, y: 130, url: root + 'library/' },
        { id: 'segtree', label: '线段树', col: '#2979b8', r: 14, x: 145, y: 65, url: root + '2026/09/05/%E7%BA%BF%E6%AE%B5%E6%A0%91%E5%85%A5%E9%97%A8%E5%88%B0%E4%BC%9A%E7%94%A8/' },
        { id: 'dynseg', label: '主席树/动态开点', col: '#2979b8', r: 12, x: 70, y: 135, url: root + '2024/07/24/%E5%8A%A8%E6%80%81%E5%BC%80%E7%82%B9%E7%BA%BF%E6%AE%B5%E6%A0%91%E7%AD%89/' },
        { id: 'scanline', label: '扫描线', col: '#2979b8', r: 12, x: 135, y: 205, url: root + '2024/07/24/%E6%89%AB%E6%8F%8F%E7%BA%BF/' },
        { id: 'cdq', label: 'CDQ分治', col: '#2979b8', r: 13, x: 245, y: 45, url: root + '2024/07/29/CDQ%E5%88%86%E6%B2%BB/' },
        { id: 'graph', label: '同余最短路', col: '#2979b8', r: 13, x: 265, y: 215, url: root + '2024/07/29/%E5%90%8C%E4%BD%99%E6%9C%80%E7%9F%AD%E8%B7%AF/' },
        { id: 'math', label: '数论/CRT', col: '#2979b8', r: 12, x: 390, y: 50, url: root + '2024/07/24/shulun/' },
        { id: 'dp', label: 'LCIS/DP', col: '#2979b8', r: 12, x: 395, y: 210, url: root + '2024/07/25/%E6%9C%80%E9%95%BF%E4%B8%8A%E5%8D%87%E5%AD%90%E5%BA%8F%E5%88%97/' },
        { id: 'unet', label: 'U-Net 分割', col: '#7a5ec7', r: 15, x: 505, y: 85, url: root + '2026/11/02/unet-learning-notes/' },
        { id: 'night', label: '失眠的信', col: '#d64b78', r: 13, x: 510, y: 185, url: root + '2024/07/25/%E6%9D%82%E5%BF%B5/' }
      ];
      const edges = [
        ['core', 'segtree'], ['core', 'cdq'], ['core', 'graph'], ['core', 'math'], ['core', 'dp'], ['core', 'unet'], ['core', 'night'],
        ['segtree', 'dynseg'], ['segtree', 'scanline'], ['dynseg', 'scanline'], ['cdq', 'segtree'], ['graph', 'dp'], ['math', 'dp']
      ];
      starSvg.replaceChildren();
      const edgeGroup = document.createElementNS(NS, 'g');
      const nodeGroup = document.createElementNS(NS, 'g');
      starSvg.append(edgeGroup, nodeGroup);

      const nodeMap = new Map(nodes.map(n => [n.id, n]));
      const edgeEls = edges.map(([aId, bId]) => {
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('class', 'star-edge');
        edgeGroup.append(line);
        return { line, a: nodeMap.get(aId), b: nodeMap.get(bId) };
      });

      const syncPositions = () => {
        edgeEls.forEach(({ line, a, b }) => {
          line.setAttribute('x1', a.x);
          line.setAttribute('y1', a.y);
          line.setAttribute('x2', b.x);
          line.setAttribute('y2', b.y);
        });
        nodes.forEach(n => {
          n.g.setAttribute('transform', `translate(${n.x}, ${n.y})`);
        });
      };

      let dragging = null, moved = false;
      nodes.forEach(n => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'star-node');
        const halo = document.createElementNS(NS, 'circle');
        halo.setAttribute('class', 'halo');
        halo.setAttribute('r', n.r + 7);
        halo.setAttribute('fill', n.col);
        halo.setAttribute('opacity', '0.16');

        const core = document.createElementNS(NS, 'circle');
        core.setAttribute('r', n.r);
        core.setAttribute('fill', n.col);
        core.setAttribute('stroke', '#ffffff');
        core.setAttribute('stroke-width', '2');

        const text = document.createElementNS(NS, 'text');
        text.setAttribute('y', n.r + 15);
        text.textContent = n.label;

        g.append(halo, core, text);
        nodeGroup.append(g);
        n.g = g;

        g.addEventListener('pointerenter', () => {
          edgeEls.forEach(e => e.line.classList.toggle('active', e.a === n || e.b === n));
        });
        g.addEventListener('pointerleave', () => {
          edgeEls.forEach(e => e.line.classList.remove('active'));
        });
        g.addEventListener('pointerdown', e => {
          e.stopPropagation();
          dragging = n;
          moved = false;
        });
      });

      syncPositions();

      const onSvgMove = e => {
        if (!dragging) return;
        moved = true;
        const pt = starSvg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const svgP = pt.matrixTransform(starSvg.getScreenCTM().inverse());
        dragging.x = Math.max(25, Math.min(575, svgP.x));
        dragging.y = Math.max(25, Math.min(230, svgP.y));
        syncPositions();
      };
      const onSvgUp = () => {
        if (dragging && !moved && dragging.url) navigateTo(dragging.url);
        dragging = null;
      };
      starSvg.addEventListener('pointermove', onSvgMove);
      addEventListener('pointerup', onSvgUp);
      registerCleanup(() => removeEventListener('pointerup', onSvgUp));
    }

    // 7c. Interactive Segment Tree Mini-Sandbox
    const segSvg = $('#segtree-svg'), segStatus = $('#segtree-status');
    if (segSvg) {
      const NS = 'http://www.w3.org/2000/svg';
      let treeVals = [0, 10, 4, 6, 1, 3, 2, 4];
      let lazyTags = [0, 0, 0, 0, 0, 0, 0, 0];
      const layout = [
        null,
        { id: 1, l: 1, r: 4, x: 190, y: 26, p: null },
        { id: 2, l: 1, r: 2, x: 105, y: 74, p: 1 },
        { id: 3, l: 3, r: 4, x: 275, y: 74, p: 1 },
        { id: 4, l: 1, r: 1, x: 60,  y: 122, p: 2 },
        { id: 5, l: 2, r: 2, x: 150, y: 122, p: 2 },
        { id: 6, l: 3, r: 3, x: 230, y: 122, p: 3 },
        { id: 7, l: 4, r: 4, x: 320, y: 122, p: 3 }
      ];

      const renderSegTree = (visited = [], hit = []) => {
        segSvg.replaceChildren();
        for (let i = 2; i <= 7; i++) {
          const node = layout[i], parent = layout[node.p];
          const line = document.createElementNS(NS, 'line');
          line.setAttribute('class', 'seg-edge');
          line.setAttribute('x1', parent.x);
          line.setAttribute('y1', parent.y);
          line.setAttribute('x2', node.x);
          line.setAttribute('y2', node.y);
          segSvg.append(line);
        }
        for (let i = 1; i <= 7; i++) {
          const n = layout[i];
          const g = document.createElementNS(NS, 'g');
          g.setAttribute('class', `seg-node ${visited.includes(i) ? 'visited' : ''} ${hit.includes(i) ? 'hit' : ''}`);
          const rect = document.createElementNS(NS, 'rect');
          rect.setAttribute('x', n.x - 34);
          rect.setAttribute('y', n.y - 14);
          rect.setAttribute('width', '68');
          rect.setAttribute('height', '28');
          rect.setAttribute('rx', '7');
          const txt = document.createElementNS(NS, 'text');
          txt.setAttribute('x', n.x);
          txt.setAttribute('y', n.y + 4);
          txt.textContent = `[${n.l},${n.r}] Σ=${treeVals[i]}${lazyTags[i] ? '+' + lazyTags[i] : ''}`;
          g.append(rect, txt);
          g.addEventListener('click', () => {
            treeVals[i] += 1;
            renderSegTree([i], [i]);
            if (segStatus) segStatus.textContent = `节点 [${n.l},${n.r}] 单点增强 → Σ=${treeVals[i]}`;
          });
          segSvg.append(g);
        }
      };

      renderSegTree([1, 2, 3, 5], [3, 5]);
      $$('[data-seg-op]').forEach(btn => btn.addEventListener('click', () => {
        $$('[data-seg-op]').forEach(b => b.classList.toggle('active', b === btn));
        const op = btn.dataset.segOp;
        if (op === 'query') {
          renderSegTree([1, 2, 3, 5], [3, 5]);
          if (segStatus) segStatus.textContent = `Query [2,4] = 节点[2,2] + 节点[3,4] = ${treeVals[5] + treeVals[3]}`;
        } else if (op === 'update') {
          treeVals[2] += 4;
          lazyTags[2] += 2;
          treeVals[6] += 2;
          treeVals[3] = treeVals[6] + treeVals[7];
          treeVals[1] = treeVals[2] + treeVals[3];
          renderSegTree([1, 2, 3, 6], [2, 6]);
          if (segStatus) segStatus.textContent = `Update [1,3] +2：节点[1,2] 打上懒标记 +2`;
        } else {
          treeVals = [0, 10, 4, 6, 1, 3, 2, 4];
          lazyTags = [0, 0, 0, 0, 0, 0, 0, 0];
          renderSegTree([], []);
          if (segStatus) segStatus.textContent = `已重置线段树 [1, 3, 2, 4]`;
        }
      }));
    }

    // 7d. Article List Filtering & Grid Switcher
    const list = $('.post-list');
    if (list) {
      let filter = 'all', tag = '';
      const rows = $$('.post-row', list);
      const saved = () => storage.get('lumina-saved', []);
      const updateList = () => {
        const bookmarks = saved();
        const matches = rows.filter(row => {
          const kindMatch = filter === 'all' || (filter === 'saved' ? bookmarks.includes($('h3 a', row)?.pathname) : row.dataset.kind === filter);
          const tagMatch = !tag || row.dataset.tags.split(' ').includes(tag);
          return kindMatch && tagMatch;
        });
        rows.forEach(r => { r.hidden = true; });
        matches.forEach(r => { r.hidden = false; });
        $$('[data-filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === filter && !tag));
        $$('[data-tag]').forEach(b => b.classList.toggle('active', b.dataset.tag === tag));
        const empty = $('.filter-empty');
        if (empty) empty.hidden = matches.length !== 0;
        const title = $('#collection-title');
        if (title) title.innerHTML = `${tag ? '# ' + tag : filter === 'all' ? '全部' : filter} <small>${matches.length} 篇</small>`;
        $$('.saved-count').forEach(el => { el.textContent = bookmarks.length; });
      };
      $$('[data-filter]').forEach(b => b.addEventListener('click', () => { filter = b.dataset.filter; tag = ''; updateList(); }));
      $$('[data-tag]').forEach(b => b.addEventListener('click', () => { tag = tag === b.dataset.tag ? '' : b.dataset.tag; filter = 'all'; updateList(); }));
      $('.reset-filter')?.addEventListener('click', () => { filter = 'all'; tag = ''; updateList(); });
      updateList();

      const setView = view => {
        list.classList.toggle('grid-view', view === 'grid');
        $$('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
      };
      $$('[data-view]').forEach(b => b.addEventListener('click', () => { setView(b.dataset.view); storage.set('lumina-view', b.dataset.view); }));
      if ($('[data-view]')) setView(storage.get('lumina-view', 'list'));
    }

    // 7e. Contribution Heatmap & Apple-Eating Snake
    const uploadData = $('#upload-data');
    if (uploadData) {
      const records = JSON.parse(uploadData.textContent), yearSelect = $('#upload-year'), grid = $('.contribution-grid'), months = $('.contribution-months'), status = $('#upload-status'), detail = $('#upload-detail');
      const scoreEl = $('#snake-apples-eaten'), scorePill = $('#snake-score-pill');
      const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(date));
      const today = localDate(new Date()), currentYear = Number(today.slice(0, 4));
      const years = [...new Set([currentYear, ...records.map(r => Number(localDate(r.date).slice(0, 4)))])].sort((a, b) => b - a);
      yearSelect.replaceChildren();
      years.forEach(y => { const o = document.createElement('option'); o.value = y; o.textContent = y; yearSelect.append(o); });
      const byDay = new Map();
      records.forEach(r => { const d = localDate(r.date); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(r); });

      let placeAppleAtDay = () => {};
      let restartSnake = () => {};
      const renderYear = () => {
        const year = Number(yearSelect.value), first = new Date(Date.UTC(year, 0, 1)), lastDate = new Date(Date.UTC(year, 11, 31)), days = Math.round((lastDate - first) / 86400000) + 1, offset = first.getUTCDay(), weeks = Math.ceil((offset + days) / 7);
        const uploads = records.filter(r => localDate(r.date).startsWith(String(year))).length;
        $('.upload-total').textContent = `· ${uploads} 次提交`;
        grid.style.setProperty('--weeks', weeks);
        months.style.setProperty('--weeks', weeks);
        grid.replaceChildren();
        months.replaceChildren();
        for (let m = 0; m < 12; m++) {
          const date = new Date(Date.UTC(year, m, 1)), day = Math.round((date - first) / 86400000), label = document.createElement('span');
          label.textContent = (m + 1) + '月';
          label.style.gridColumn = String(Math.floor((offset + day) / 7) + 1);
          months.append(label);
        }
        for (let i = 0; i < weeks * 7; i++) {
          const number = i - offset, button = document.createElement('button');
          button.className = 'contribution-day';
          if (number < 0 || number >= days) {
            button.classList.add('spacer');
            button.disabled = true;
            grid.append(button);
            continue;
          }
          const day = new Date(Date.UTC(year, 0, number + 1)).toISOString().slice(0, 10), count = (byDay.get(day) || []).length;
          button.dataset.day = day;
          button.dataset.level = String(Math.min(4, count));
          if (day > today) button.classList.add('future');
          button.addEventListener('click', () => placeAppleAtDay(day));
          grid.append(button);
        }
        restartSnake();
      };

      const snakeLayer = document.createElement('div');
      snakeLayer.className = 'contribution-snake';
      let cells = [], coordMap = new Map(), dayMap = new Map(), snake = [], apples = new Set(), maxLen = 8, applesEaten = storage.get('lumina-apples-eaten', 0);
      let direction = [1, 0], timer = 0, manualPause = false;
      if (scoreEl) scoreEl.textContent = String(applesEaten);

      const indexAt = (col, row) => coordMap.get(`${col},${row}`) ?? -1;

      const paintSnake = () => {
        const positions = new Map(snake.map((index, i) => [index, i]));
        cells.forEach((cell, index) => {
          const position = positions.get(index), active = position !== undefined, isApple = apples.has(index);
          cell.block.classList.toggle('active', active);
          cell.block.classList.toggle('head', position === 0);
          cell.block.classList.toggle('apple', isApple && !active);
          cell.button?.classList.toggle('has-apple', isApple);
          if (isApple && !active) {
            cell.block.style.opacity = '1';
            cell.block.style.setProperty('--block-scale', '1.3');
            return;
          }
          if (!active) {
            cell.block.style.opacity = '0';
            return;
          }
          const strength = 1 - position / Math.max(1, snake.length);
          cell.block.style.backgroundColor = position === 0 ? 'var(--accent)' : 'var(--accent-bright)';
          cell.block.style.opacity = String(0.42 + strength * 0.58);
          cell.block.style.setProperty('--block-scale', position === 0 ? '1.35' : String(0.84 + strength * 0.25));
        });
      };

      const findNextStep = () => {
        if (!apples.size || !snake.length) return null;
        const headIdx = snake[0], blocked = new Set(snake.slice(0, -1));
        const queue = [[headIdx, null]], visited = new Set([headIdx]);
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
        return null;
      };

      const advanceSnake = () => {
        const head = cells[snake[0]];
        if (!head) return;
        const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        let next = findNextStep();
        if (!next) {
          const avail = dirs.map(d => ({ d, i: indexAt(head.col + d[0], head.row + d[1]) })).filter(c => c.i >= 0 && !snake.slice(0, -1).includes(c.i));
          const straight = avail.find(c => c.d[0] === direction[0] && c.d[1] === direction[1]);
          next = straight && Math.random() > 0.28 ? straight : avail[Math.floor(Math.random() * avail.length)];
        }
        if (!next) { snake.reverse(); direction = [-direction[0], -direction[1]]; paintSnake(); return; }
        snake.unshift(next.i);
        direction = next.d;
        if (apples.has(next.i)) {
          apples.delete(next.i);
          maxLen = Math.min(28, maxLen + 1);
          applesEaten++;
          storage.set('lumina-apples-eaten', applesEaten);
          if (scoreEl) scoreEl.textContent = String(applesEaten);
          if (scorePill) { scorePill.classList.remove('bump'); void scorePill.offsetWidth; scorePill.classList.add('bump'); }
          if (status) status.textContent = `😋 咔嚓！已投喂 ${applesEaten} 颗苹果（体长 ${snake.length}）`;
          syncSnake();
        }
        while (snake.length > maxLen) snake.pop();
        paintSnake();
      };

      const syncSnake = () => {
        clearInterval(timer);
        if (!document.hidden && !reducedMotion.matches && !manualPause) {
          timer = setInterval(advanceSnake, apples.size > 0 ? 165 : 400);
        }
      };
      registerCleanup(() => clearInterval(timer));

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
        const startCol = Math.min(38, Math.floor(Number(grid.style.getPropertyValue('--weeks')) * 0.7));
        snake = Array.from({ length: maxLen }, (_, i) => indexAt(startCol - i, 3)).filter(i => i >= 0);
        [Math.min(44, startCol + 5), Math.max(8, startCol - 12)].forEach((c, idx) => {
          const sIdx = indexAt(c, idx === 0 ? 1 : 5);
          if (sIdx >= 0 && !snake.includes(sIdx)) apples.add(sIdx);
        });
        paintSnake();
      };

      placeAppleAtDay = day => {
        const idx = dayMap.get(day);
        if (idx === undefined) return;
        if (apples.has(idx)) apples.delete(idx);
        else {
          apples.add(idx);
          if (status) status.textContent = `🍎 已在 ${day} 放上苹果，小蛇冲刺中！`;
        }
        paintSnake();
        syncSnake();
      };

      triggerRandomApple = () => {
        if (!cells.length) return;
        const c = cells[Math.floor(Math.random() * cells.length)];
        if (c) placeAppleAtDay(c.day);
      };

      restartSnake = () => {
        if (!snakeLayer.isConnected) grid.append(snakeLayer);
        measureSnake();
        syncSnake();
      };
      yearSelect.addEventListener('change', renderYear);
      renderYear();
    }

    // 7f. Article Codeblocks (Mac Header + Line Focus Spotlight) & Copyable KaTeX
    const article = $('.article-body');
    if (article) {
      $$('figure.highlight', article).forEach(figure => {
        if ($('.code-header', figure)) return;
        const header = document.createElement('div');
        header.className = 'code-header';
        const left = document.createElement('div');
        left.className = 'code-mac-left';
        left.innerHTML = `<span class="mac-dots"><i></i><i></i><i></i></span><span>${[...figure.classList].find(c => c !== 'highlight')?.toUpperCase() || 'CODE'}</span>`;

        const actions = document.createElement('div');
        actions.className = 'code-actions';
        const foldBtn = document.createElement('button');
        foldBtn.className = 'code-fold';
        foldBtn.textContent = '折叠';
        foldBtn.onclick = () => {
          const folded = figure.classList.toggle('is-folded');
          foldBtn.textContent = folded ? '展开' : '折叠';
        };
        const copyBtn = document.createElement('button');
        copyBtn.className = 'code-copy';
        copyBtn.textContent = '复制';
        copyBtn.onclick = async () => {
          await copy($('.code pre', figure)?.textContent || $('pre', figure)?.textContent || '');
          copyBtn.textContent = '已复制 ✓';
          toast('📋 代码已复制');
          setTimeout(() => copyBtn.textContent = '复制', 2000);
        };
        actions.append(foldBtn, copyBtn);
        header.append(left, actions);
        figure.prepend(header);

        // Wrap code lines for hover spotlight focus
        const pre = $('.code pre', figure) || $('pre', figure);
        if (pre && !pre.dataset.spotlightReady) {
          pre.dataset.spotlightReady = 'true';
          pre.innerHTML = pre.innerHTML.split('\n').map(line => `<span class="code-line">${line || ' '}</span>`).join('');
          figure.addEventListener('pointerenter', () => figure.classList.add('has-line-hover'));
          figure.addEventListener('pointerleave', () => figure.classList.remove('has-line-hover'));
        }
      });

      $$('.katex-copyable', article).forEach(el => {
        el.onclick = async () => {
          const tex = el.dataset.tex;
          if (!tex) return;
          await copy(tex);
          toast(`∑ 已复制 LaTeX：${tex.slice(0, 28)}`);
        };
      });

      $$('img', article).forEach(img => {
        img.onclick = () => showImage(img.src, img.alt);
      });

      const headings = $$('h1[id],h2[id],h3[id]', article);
      const tocLinks = $$('#article-toc a, .mobile-toc a');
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
      };
      addEventListener('scroll', updateReading, { passive: true });
      registerCleanup(() => removeEventListener('scroll', updateReading));
      updateReading();

      const sizeButton = $('.type-size');
      let fontSize = storage.get('lumina-font-size', 16);
      document.documentElement.style.setProperty('--article-size', fontSize + 'px');
      if (sizeButton) {
        sizeButton.onclick = () => {
          fontSize = fontSize >= 20 ? 16 : fontSize + 2;
          document.documentElement.style.setProperty('--article-size', fontSize + 'px');
          storage.set('lumina-font-size', fontSize);
          toast(`字号：${fontSize}px`);
        };
      }
      const focusBtn = $('.focus-toggle');
      if (focusBtn) {
        focusBtn.onclick = () => {
          const active = document.body.classList.toggle('focus-mode');
          focusBtn.setAttribute('aria-pressed', String(active));
        };
      }
      const bookmarkBtn = $('.bookmark-toggle');
      if (bookmarkBtn) {
        const syncBm = () => bookmarkBtn.setAttribute('aria-pressed', String(storage.get('lumina-saved', []).includes(location.pathname)));
        syncBm();
        bookmarkBtn.onclick = () => {
          const all = storage.get('lumina-saved', []), idx = all.indexOf(location.pathname);
          if (idx >= 0) all.splice(idx, 1); else all.push(location.pathname);
          storage.set('lumina-saved', all);
          syncBm();
          toast(idx >= 0 ? '已取消收藏' : '已收藏');
        };
      }
      const shareBtn = $('.share-button');
      if (shareBtn) {
        shareBtn.onclick = async () => {
          await copy(location.origin + location.pathname);
          toast('链接已复制');
        };
      }
    } else {
      $('.reading-progress').style.width = '0%';
    }
  };

  // ── 8. Seamless PJAX Router (Music & Wallpaper Never Interrupt) ──
  const container = $('#pjax-container');
  const syncNavActive = pathname => {
    $$('[data-nav-href]').forEach(a => {
      const href = a.dataset.navHref;
      const isCurrent = href === '/' ? (pathname === '/' || pathname === '/index.html') : pathname.startsWith(href);
      if (isCurrent) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };

  const navigateTo = async (url, push = true) => {
    try {
      const targetUrl = new URL(url, location.origin);
      if (targetUrl.origin !== location.origin) { location.href = url; return; }
      container?.classList.add('pjax-leave');
      const res = await fetch(targetUrl.href);
      if (!res.ok) { location.href = url; return; }
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextContainer = $('#pjax-container', doc);
      if (!nextContainer) { location.href = url; return; }

      document.title = doc.title;
      document.body.className = doc.body.className;
      container.innerHTML = nextContainer.innerHTML;
      container.classList.remove('pjax-leave');
      container.classList.add('pjax-enter');
      setTimeout(() => container.classList.remove('pjax-enter'), 300);

      if (push) history.pushState({}, '', targetUrl.href);
      syncNavActive(targetUrl.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' });
      initPageContent();
    } catch {
      location.href = url;
    }
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-no-pjax')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) return;
    const targetUrl = new URL(link.href, location.origin);
    if (targetUrl.origin !== location.origin) return;
    if (targetUrl.pathname === location.pathname && targetUrl.hash) return;
    e.preventDefault();
    navigateTo(targetUrl.href, true);
  });

  addEventListener('popstate', () => navigateTo(location.href, false));

  initPageContent();
})();
