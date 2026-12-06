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
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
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

  // ── 1. Persistent Multi-Mode Wallpaper Switcher ──
  const wallpaperVideo = $('#wallpaper-video');
  const syncWallpaper = (announce = false) => {
    const mode = document.documentElement.dataset.bg || 'sky';
    $$('.bg-mode-label').forEach(label => {
      label.textContent = mode === 'video' ? '切换苍穹画卷' : '切换动态壁纸';
    });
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

  $('.site-header .bg-toggle')?.addEventListener('click', toggleWallpaper);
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

  // ── 2. Gentle Ambient Snow Canvas (Persistent) ──
  const snow = $('#snow'), snowContext = snow?.getContext('2d');
  if (snowContext) {
    let flakes = [], w = 0, h = 0, frame = 0, last = 0;
    const resizeSnow = () => {
      w = innerWidth;
      h = innerHeight;
      snow.width = w;
      snow.height = h;
      const count = Math.max(16, Math.min(36, Math.round(w * h / 42000)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.6,
        speed: 8 + Math.random() * 14,
        phase: Math.random() * 6.28,
        alpha: 0.22 + Math.random() * 0.4
      }));
    };
    const drawSnow = time => {
      const delta = Math.min((time - last) / 1000 || 0.016, 0.05);
      last = time;
      snowContext.clearRect(0, 0, w, h);
      snowContext.fillStyle = '#ffffff';
      for (const flake of flakes) {
        flake.phase += delta * 0.35;
        flake.x += (Math.sin(flake.phase) * 3.8 - 0.8) * delta;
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
    reducedMotion.addEventListener('change', syncSnow);
  }

  // ── 3. Starlight Cursor Trail & Click Sparkle Fireworks (Sleeps at 0% CPU when idle) ──
  const cursorCanvas = $('#starlight-cursor'), cursorCtx = cursorCanvas?.getContext('2d');
  if (cursorCtx && !reducedMotion.matches) {
    let cw = 0, ch = 0, particles = [], animId = 0;
    const palette = ['#63b3ed', '#93c5fd', '#b794f4', '#f687b3', '#fde047'];
    const resizeCursor = () => {
      cw = innerWidth;
      ch = innerHeight;
      cursorCanvas.width = cw;
      cursorCanvas.height = ch;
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
      animId = particles.length > 0 ? requestAnimationFrame(stepParticles) : 0;
    };

    const wakeLoop = () => {
      if (!animId) animId = requestAnimationFrame(stepParticles);
    };

    let lastTrailTime = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastTrailTime < 32) return;
      lastTrailTime = now;
      particles.push({
        x: e.clientX + (Math.random() - 0.5) * 8,
        y: e.clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.3 + Math.random() * 0.9,
        gravity: 0.02,
        size: 3.5 + Math.random() * 3.2,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.92,
        decay: 0.03 + Math.random() * 0.012,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.08
      });
      if (particles.length > 75) particles.shift();
      wakeLoop();
    }, { passive: true });

    addEventListener('pointerdown', e => {
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 2.6;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          gravity: 0.05,
          size: 4.2 + Math.random() * 4.2,
          color: palette[i % palette.length],
          life: 1,
          decay: 0.026 + Math.random() * 0.012,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.14
        });
      }
      wakeLoop();
    }, { passive: true });
  }

  // ── 4. Persistent Real Web Audio API Spectrum Visualizer & Music Capsule ──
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

  let toggleAudioGlobal = () => {};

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
    toggleAudioGlobal = () => {
      capsule.classList.remove('is-collapsed');
      toggleAudio();
    };

    playBtn?.addEventListener('click', toggleAudio);
    $('.site-header .music-quick-toggle')?.addEventListener('click', toggleAudioGlobal);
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

  // ── 5. Persistent Witch / Neko Mascot Companion ──
  const mascotWidget = $('#mascot-widget'), mascotSpeech = $('#mascot-speech'), mascotBtn = $('#mascot-btn'), mascotToggle = $('#mascot-toggle-bubble');
  let triggerRandomApple = () => {};
  const mascotLines = [
    '喵呜～今天也在写线段树吗？记得 pushdown 懒标记不要漏掉哦 ✨',
    '点击创作足迹的任意小方格，就能放一颗红苹果 🍎 给小蛇吃喵！',
    '你知道吗？文章里的所有数学公式，点一下就能直接复制 LaTeX 源码喵～',
    '“不执笔墨，便化丹青。” 切页面时音乐不会断哦，放心边听歌边看文章吧 🎵',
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
          navigateTo(root + '#journal');
        }
      }
    }));
  }

  // ── 6. Persistent Theme Toggle, Mobile Nav, Search Modal & Lightbox ──
  const themeToggle = $('.theme-toggle');
  let onThemeChangeHook = () => {};
  const syncThemeLabel = () => themeToggle?.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? '切换为浅色主题' : '切换为深色主题');
  syncThemeLabel();
  themeToggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lumina-theme', theme); } catch {}
    syncThemeLabel();
    toast(theme === 'dark' ? '🌙 已开启深色夜读模式' : '☀️ 已切换至浅色晴空模式');
    onThemeChangeHook();
  });

  const menuToggleBtn = $('.menu-toggle'), mobileNav = $('.mobile-nav');
  menuToggleBtn?.addEventListener('click', () => {
    const open = menuToggleBtn.getAttribute('aria-expanded') !== 'true';
    menuToggleBtn.setAttribute('aria-expanded', String(open));
    menuToggleBtn.setAttribute('aria-label', open ? '收起菜单' : '展开菜单');
    if (mobileNav) mobileNav.hidden = !open;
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
      link.addEventListener('click', () => searchDialog.close());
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
  $('.site-header .search-trigger')?.addEventListener('click', openSearch);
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
  lightbox?.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });

  // Global keyboard shortcuts (Ctrl+K search, ESC exit code fullscreen)
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    } else if (event.key === 'Escape') {
      const fsCode = $('figure.highlight.is-fullscreen');
      if (fsCode) {
        fsCode.classList.remove('is-fullscreen');
        document.body.classList.remove('has-code-fullscreen');
        const fsBtn = $('.code-fullscreen-btn', fsCode);
        if (fsBtn) { fsBtn.classList.remove('active'); fsBtn.textContent = '⛶ 全屏'; }
      }
    }
  });

  // ── 7. Page-Level Initializer (Runs on Initial Load AND Every PJAX Navigation) ──
  let pageCleanups = [];
  const onPageCleanup = fn => pageCleanups.push(fn);

  const detectComplexity = code => {
    const explicit = code.match(/O\([^)\n]{1,25}\)/i);
    if (explicit) return explicit[0];
    if (/pushup|pushdown|query\(|update\(|seg|tree\[|<<\s*1/i.test(code)) return 'O(N log N)';
    if (/cdq|merge_sort/i.test(code)) return 'O(N log² N)';
    if (/priority_queue|dijkstra/i.test(code)) return 'O(M log N)';
    if (/exgcd|gcd\(/i.test(code)) return 'O(log N)';
    if (/Conv2d|MaxPool2d|UNet/i.test(code)) return 'PyTorch Tensor';
    const forLoops = (code.match(/\bfor\s*\(/g) || []).length;
    if (forLoops >= 2) return 'O(N²)';
    if (forLoops === 1) return 'O(N)';
    return '';
  };

  const initPage = (isPjaxSwap = false) => {
    pageCleanups.forEach(fn => { try { fn(); } catch {} });
    pageCleanups = [];
    onThemeChangeHook = () => {};
    document.body.classList.remove('focus-mode', 'has-code-fullscreen');

    const viewport = $('#pjax-viewport') || document;

    // Bind viewport-scoped triggers
    $$('.bg-switch-pill', viewport).forEach(btn => btn.addEventListener('click', toggleWallpaper));
    $$('.music-quick-toggle', viewport).forEach(btn => btn.addEventListener('click', toggleAudioGlobal));
    $$('.search-trigger', viewport).forEach(btn => btn.addEventListener('click', openSearch));
    $$('.to-top', viewport).forEach(btn => btn.addEventListener('click', () => window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    })));
    $$('[data-image]', viewport).forEach(btn => btn.addEventListener('click', () => showImage(btn.dataset.image, btn.dataset.caption)));

    syncWallpaper(false);

    // 7a. Full-Screen 100vh Cinematic Hero Cover & Typewriter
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
      const onCoverScroll = () => {
        if (!scrollTick) { scrollTick = true; requestAnimationFrame(updateCoverParallax); }
      };
      addEventListener('scroll', onCoverScroll, { passive: true });
      addEventListener('resize', updateCoverParallax);
      onPageCleanup(() => {
        removeEventListener('scroll', onCoverScroll);
        removeEventListener('resize', updateCoverParallax);
        document.documentElement.style.removeProperty('--cover-progress');
      });
      updateCoverParallax();
    }

    const typewriterEl = $('#hero-typewriter');
    if (typewriterEl && !reducedMotion.matches) {
      let quotes = [];
      try { quotes = JSON.parse(typewriterEl.dataset.quotes || '[]'); } catch {}
      if (quotes.length > 1) {
        let qIndex = 0, charIndex = quotes[0].length, deleting = true, twTimer = 0;
        const tickQuote = () => {
          const current = quotes[qIndex];
          if (deleting) {
            charIndex--;
            typewriterEl.textContent = `“${current.slice(0, charIndex)}”`;
            if (charIndex <= 0) {
              deleting = false;
              qIndex = (qIndex + 1) % quotes.length;
              twTimer = setTimeout(tickQuote, 350);
            } else {
              twTimer = setTimeout(tickQuote, 36);
            }
          } else {
            charIndex++;
            typewriterEl.textContent = `“${current.slice(0, charIndex)}”`;
            if (charIndex >= current.length) {
              deleting = true;
              twTimer = setTimeout(tickQuote, 3800);
            } else {
              twTimer = setTimeout(tickQuote, 72);
            }
          }
        };
        twTimer = setTimeout(tickQuote, 3500);
        onPageCleanup(() => clearTimeout(twTimer));
      }
    }

    // 7b. 120FPS Hardware-Accelerated SVG/CSS Knowledge Constellation
    const starSvg = $('#starmap-svg'), starTooltip = $('#starmap-tooltip'), starDataEl = $('#starmap-data');
    if (starSvg) {
      starSvg.replaceChildren();
      const NS = 'http://www.w3.org/2000/svg';
      let realPosts = [];
      try {
        if (starDataEl) realPosts = JSON.parse(starDataEl.textContent || '[]');
      } catch {}

      const catColors = {
        core: '#f59e0b',
        '算法笔记': '#2979b8',
        '深度学习': '#7a5ec7',
        '生活随笔': '#c8527a'
      };

      const nodes = [
        { id: 'core', label: 'Nozie 知识星系', col: catColors.core, r: 21, x: 370, y: 165, url: root + 'library/', tags: [] }
      ];
      const edges = [];

      const total = realPosts.length || 1;
      realPosts.forEach((p, idx) => {
        const isInner = idx % 2 === 0;
        const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
        const rx = isInner ? 175 : 285;
        const ry = isInner ? 92 : 122;
        const x = Math.round(370 + Math.cos(angle) * rx);
        const y = Math.round(165 + Math.sin(angle) * ry);
        const shortTitle = p.title.length > 13 ? p.title.slice(0, 12) + '…' : p.title;
        const id = 'post-' + idx;
        nodes.push({
          id,
          label: shortTitle,
          fullTitle: p.title,
          col: catColors[p.kind] || '#2979b8',
          r: p.kind === '深度学习' ? 16 : isInner ? 15 : 13,
          x: Math.max(48, Math.min(692, x)),
          y: Math.max(34, Math.min(298, y)),
          url: p.url,
          kind: p.kind,
          tags: p.tags || []
        });
        edges.push(['core', id]);
      });

      for (let i = 1; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const sharedTag = a.tags.some(t => b.tags.includes(t) && !['结合', '绿题', '题解汇总'].includes(t));
          if (sharedTag) edges.push([a.id, b.id]);
        }
      }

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
      nodes.forEach((n, idx) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'star-node');

        const floatG = document.createElementNS(NS, 'g');
        floatG.setAttribute('class', 'node-float');
        floatG.style.animationDelay = `${(idx * 0.38).toFixed(2)}s`;

        const halo = document.createElementNS(NS, 'circle');
        halo.setAttribute('class', 'halo');
        halo.setAttribute('r', n.r + 8);
        halo.setAttribute('fill', n.col);
        halo.setAttribute('opacity', '0.16');

        const core = document.createElementNS(NS, 'circle');
        core.setAttribute('r', n.r);
        core.setAttribute('fill', n.col);
        core.setAttribute('stroke', '#ffffff');
        core.setAttribute('stroke-width', '2');

        const text = document.createElementNS(NS, 'text');
        text.setAttribute('y', n.r + 16);
        text.textContent = n.label;

        floatG.append(halo, core, text);
        g.append(floatG);
        nodeGroup.append(g);
        n.g = g;

        g.addEventListener('pointerenter', () => {
          g.classList.add('is-hover');
          edgeEls.forEach(e => e.line.classList.toggle('active', e.a === n || e.b === n));
          if (starTooltip) {
            starTooltip.hidden = false;
            const tagStr = n.tags && n.tags.length ? ` (${n.tags.slice(0, 3).map(t => '#' + t).join(' ')})` : '';
            starTooltip.textContent = `✦ 点击阅读：${n.fullTitle || n.label}${tagStr}`;
            const stageRect = starSvg.getBoundingClientRect();
            starTooltip.style.left = `${(n.x / 740) * stageRect.width}px`;
            starTooltip.style.top = `${(n.y / 340) * stageRect.height}px`;
          }
        });
        g.addEventListener('pointerleave', () => {
          g.classList.remove('is-hover');
          edgeEls.forEach(e => e.line.classList.remove('active'));
          if (starTooltip) starTooltip.hidden = true;
        });
        g.addEventListener('pointerdown', e => {
          e.stopPropagation();
          dragging = n;
          moved = false;
        });
      });

      syncPositions();

      starSvg.addEventListener('pointermove', e => {
        if (!dragging) return;
        moved = true;
        const pt = starSvg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const svgP = pt.matrixTransform(starSvg.getScreenCTM().inverse());
        dragging.x = Math.max(35, Math.min(705, svgP.x));
        dragging.y = Math.max(30, Math.min(300, svgP.y));
        syncPositions();
        if (starTooltip && !starTooltip.hidden) {
          const stageRect = starSvg.getBoundingClientRect();
          starTooltip.style.left = `${(dragging.x / 740) * stageRect.width}px`;
          starTooltip.style.top = `${(dragging.y / 340) * stageRect.height}px`;
        }
      });

      const onStarUp = () => {
        if (dragging && !moved && dragging.url) {
          navigateTo(dragging.url);
        }
        dragging = null;
      };
      addEventListener('pointerup', onStarUp);
      onPageCleanup(() => removeEventListener('pointerup', onStarUp));
    }

    // 7c. Article Lists, Filtering & View Switcher
    const list = $('.post-list', viewport);
    const saved = () => storage.get('lumina-saved', []);
    if (list) {
      let filter = 'all', tag = '', limit = list.dataset.pageSize ? Number(list.dataset.pageSize) : Infinity;
      const rows = $$('.post-row', list);
      const updateSavedCount = () => {
        const count = saved().filter(url => rows.some(row => $('.row-content h3 a', row)?.pathname === url)).length;
        $$('.saved-count', viewport).forEach(el => { el.textContent = count; });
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
        $$('[data-filter]', viewport).forEach(button => {
          const active = button.dataset.filter === filter && !tag;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        $$('[data-tag]', viewport).forEach(button => {
          const active = button.dataset.tag === tag;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        const more = $('.load-more', viewport), empty = $('.filter-empty', viewport), end = $('.list-end', viewport);
        if (more) more.hidden = matches.length <= limit;
        if (empty) empty.hidden = matches.length !== 0;
        if (end) end.hidden = matches.length === 0 || matches.length > limit;
        const title = $('#collection-title', viewport);
        if (title) {
          title.textContent = tag ? '# ' + tag : filter === 'all' ? '全部文章' : filter === 'saved' ? '本地收藏' : filter;
          const count = document.createElement('small');
          count.textContent = `${matches.length} 篇`;
          title.append(count);
        }
        updateSavedCount();
      };
      $$('[data-filter]', viewport).forEach(button => button.addEventListener('click', () => {
        filter = button.dataset.filter;
        tag = '';
        limit = list.dataset.pageSize ? Number(list.dataset.pageSize) : Infinity;
        updateList();
      }));
      $$('[data-tag]', viewport).forEach(button => button.addEventListener('click', () => {
        tag = tag === button.dataset.tag ? '' : button.dataset.tag;
        filter = 'all';
        updateList();
      }));
      $('.reset-filter', viewport)?.addEventListener('click', () => { filter = 'all'; tag = ''; updateList(); });
      $('.load-more', viewport)?.addEventListener('click', () => { limit += Number(list.dataset.pageSize); updateList(); });
      updateList();

      const setView = view => {
        list.classList.toggle('grid-view', view === 'grid');
        $$('[data-view]', viewport).forEach(button => {
          const active = button.dataset.view === view;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
      };
      $$('[data-view]', viewport).forEach(button => button.addEventListener('click', () => {
        setView(button.dataset.view);
        storage.set('lumina-view', button.dataset.view);
      }));
      if ($('[data-view]', viewport)) setView(storage.get('lumina-view', 'list'));
    }

    // 7d. Contribution Heatmap & Interactive Apple-Eating Snake
    const uploadData = $('#upload-data');
    triggerRandomApple = () => {};
    if (uploadData) {
      const records = JSON.parse(uploadData.textContent), yearSelect = $('#upload-year'), grid = $('.contribution-grid'), months = $('.contribution-months'), status = $('#upload-status'), detail = $('#upload-detail');
      const scoreEl = $('#snake-apples-eaten'), scorePill = $('#snake-score-pill');
      const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(date));
      const today = localDate(new Date()), currentYear = Number(today.slice(0, 4));
      const years = [...new Set([currentYear, ...records.map(record => Number(localDate(record.date).slice(0, 4)))])].sort((a, b) => b - a);
      yearSelect.replaceChildren();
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
        $$('.contribution-day[aria-pressed=true]', grid).forEach(el => el.setAttribute('aria-pressed', 'false'));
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
          if (scroller) scroller.scrollLeft = Math.max(0, (latest?.offsetLeft || 0) - scroller.clientWidth * 0.65);
        });
      };

      const snakeLayer = document.createElement('div');
      snakeLayer.className = 'contribution-snake';
      snakeLayer.setAttribute('aria-hidden', 'true');
      const legend = $('.contribution-legend');
      $('.snake-toggle', legend)?.remove();
      const toggle = document.createElement('button');
      toggle.className = 'snake-toggle';
      toggle.setAttribute('aria-label', '暂停小蛇');
      toggle.setAttribute('aria-pressed', 'false');
      toggle.innerHTML = '<svg width="18" height="12" viewBox="0 0 28 18" fill="currentColor" aria-hidden="true"><rect x="2" y="10" width="5" height="5" rx="1" opacity=".45"/><rect x="8" y="10" width="5" height="5" rx="1" opacity=".65"/><rect x="14" y="10" width="5" height="5" rx="1" opacity=".85"/><rect x="18" y="2" width="9" height="9" rx="1.5"/></svg><span>暂停小蛇</span>';
      legend?.prepend(toggle);

      let cells = [], coordMap = new Map(), dayMap = new Map(), snake = [], apples = new Set(), maxLen = 8, applesEaten = storage.get('lumina-apples-eaten', 0);
      let direction = [1, 0], timer = 0, manualPause = false, step = 0;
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
        if (!document.hidden && !reducedMotion.matches && !manualPause) {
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
      onPageCleanup(() => {
        clearInterval(timer);
        removeEventListener('resize', restartSnake);
        document.removeEventListener('visibilitychange', syncSnake);
      });
    }

    // 7e. Smooth Scroll-Reveal Spring Entrance Animation
    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      const revealTargets = $$('.bento-card, .journal-stream, .starmap-section, .upload-section, .profile-card, .aside-quote, .aside-tags, .post-row, .page-heading, .library-sidebar, .library-main, .archive-aside, .timeline, .gallery-item, .about-story, .about-link-card, .article-header, .article-sheet, .toc-wrap', viewport);
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });

      revealTargets.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < innerHeight * 0.92) {
          el.classList.add('is-revealed');
        } else {
          el.classList.add('reveal-item');
          el.style.transitionDelay = `${Math.min(180, (idx % 4) * 45)}ms`;
          revealObserver.observe(el);
        }
      });
      onPageCleanup(() => revealObserver.disconnect());
    }

    // 7f. Article Enhancements: Encrypted Post Seal UI, Spotlight/Fullscreen Codeblocks, Reading Position Memory, Reactions & Comments
    const article = $('.article-body', viewport);
    if (!article) {
      $('.reading-progress').style.width = '0%';
      return;
    }

    // Upgrade Encrypted Post UI (#hexo-blog-encrypt) & Re-execute hbe.js on PJAX swap
    const setupEncryptCard = () => {
      const hbeBox = $('#hexo-blog-encrypt', article);
      if (!hbeBox || hbeBox.dataset.sealEnhanced) return;
      hbeBox.dataset.sealEnhanced = 'true';

      const passInput = $('#hbePass', hbeBox);
      const origLabel = $('.hbe-input-label-content', hbeBox)?.textContent?.trim() || '请输入访问口令解锁正文';
      if (passInput) {
        passInput.placeholder = origLabel + '（按 Enter 或点击下方解锁）';
        passInput.autocomplete = 'off';
      }

      const sealHeader = document.createElement('div');
      sealHeader.className = 'hbe-seal-header';
      sealHeader.innerHTML = `<span class="hbe-seal-icon">🔒</span><h3 class="hbe-seal-title">魔法封印笔记</h3><p class="hbe-seal-hint">${escapeHTML(origLabel)}</p>`;
      hbeBox.prepend(sealHeader);

      const contentBox = $('.hbe-content', hbeBox);
      if (contentBox && passInput) {
        const unlockBtn = document.createElement('button');
        unlockBtn.type = 'button';
        unlockBtn.className = 'hbe-unlock-btn';
        unlockBtn.innerHTML = '<span>🔓 解开魔法封印</span>';
        unlockBtn.addEventListener('click', () => {
          if (!passInput.value.trim()) {
            passInput.focus();
            toast('🔑 请先输入解锁密码喵～');
            return;
          }
          hbeBox.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 13, which: 13, key: 'Enter', bubbles: true }));
        });
        contentBox.append(unlockBtn);
      }

      if (isPjaxSwap) {
        $$('script[data-pjax], script[src*="hbe.js"]', article).forEach(oldScript => {
          const fresh = document.createElement('script');
          if (oldScript.src) fresh.src = oldScript.src;
          else fresh.textContent = oldScript.textContent;
          oldScript.replaceWith(fresh);
        });
      }
    };
    setupEncryptCard();

    const setupCodeAndMath = () => {
      $$('figure.highlight', article).forEach(figure => {
        if ($('.code-header', figure)) return;
        const pre = $('.code pre', figure) || $('pre', figure);
        const rawCode = pre?.textContent || '';
        const lang = [...figure.classList].find(c => c !== 'highlight')?.toUpperCase() || 'CODE';

        // Wrap lines for line number + hover spotlight support
        if (pre && !pre.dataset.linesWrapped) {
          pre.dataset.linesWrapped = 'true';
          const lines = pre.innerHTML.replace(/\n$/, '').split('\n');
          pre.innerHTML = lines.map((line, i) => `<span class="code-line-row" data-line="${i + 1}">${line || ' '}</span>`).join('\n');
          figure.classList.add('show-line-numbers');
          figure.addEventListener('pointerenter', () => figure.classList.add('has-spotlight'));
          figure.addEventListener('pointerleave', () => figure.classList.remove('has-spotlight'));
        }

        const header = document.createElement('div');
        header.className = 'code-header';

        const left = document.createElement('div');
        left.className = 'code-mac-left';
        const dots = document.createElement('span');
        dots.className = 'mac-dots';
        dots.innerHTML = '<i></i><i></i><i></i>';
        const language = document.createElement('span');
        language.textContent = lang;
        left.append(dots, language);

        const complexity = detectComplexity(rawCode);
        if (complexity) {
          const badge = document.createElement('span');
          badge.className = 'code-complexity';
          badge.textContent = `⏱ ${complexity}`;
          badge.title = '算法时间复杂度 / 模块标识';
          left.append(badge);
        }

        const actions = document.createElement('div');
        actions.className = 'code-actions';

        const lineBtn = document.createElement('button');
        lineBtn.className = 'code-linenum-btn active';
        lineBtn.textContent = '# 行号';
        lineBtn.title = '显示/隐藏代码行号';
        lineBtn.addEventListener('click', () => {
          const on = figure.classList.toggle('show-line-numbers');
          lineBtn.classList.toggle('active', on);
        });

        const fsBtn = document.createElement('button');
        fsBtn.className = 'code-fullscreen-btn';
        fsBtn.textContent = '⛶ 全屏';
        fsBtn.title = '全屏专注查看代码（按 ESC 退出）';
        fsBtn.addEventListener('click', () => {
          figure.classList.remove('is-folded');
          const isFs = figure.classList.toggle('is-fullscreen');
          document.body.classList.toggle('has-code-fullscreen', isFs);
          fsBtn.classList.toggle('active', isFs);
          fsBtn.textContent = isFs ? '✕ 退出全屏' : '⛶ 全屏';
          if (isFs) toast('🖥 已进入代码全屏专注视图（按 ESC 可退出）');
        });

        const runBtn = document.createElement('button');
        runBtn.className = 'code-run-btn';
        runBtn.textContent = '▶ 在线运行';
        runBtn.title = '自动复制代码并打开在线 IDE 沙盒运行';
        runBtn.addEventListener('click', async () => {
          try { await copy(rawCode); } catch {}
          const isPy = /PY|PYTHON/i.test(lang) || /import torch|def /i.test(rawCode);
          const sandboxUrl = isPy ? 'https://www.online-python.com/' : 'https://wandbox.org/';
          toast('🚀 代码已复制，正在打开在线编译沙盒（直接 Ctrl+V 即可运行）');
          window.open(sandboxUrl, '_blank', 'noopener,noreferrer');
        });

        const foldBtn = document.createElement('button');
        foldBtn.className = 'code-fold';
        foldBtn.textContent = '折叠';
        foldBtn.addEventListener('click', () => {
          if (figure.classList.contains('is-fullscreen')) return;
          const folded = figure.classList.toggle('is-folded');
          foldBtn.textContent = folded ? '展开' : '折叠';
        });

        const copyBtn = document.createElement('button');
        copyBtn.className = 'code-copy';
        copyBtn.textContent = '复制代码';
        copyBtn.addEventListener('click', async () => {
          try {
            await copy(rawCode);
            copyBtn.textContent = '已复制 ✓';
            toast('📋 代码已复制到剪贴板');
            setTimeout(() => copyBtn.textContent = '复制代码', 2000);
          } catch {
            toast('请手动选中代码复制');
          }
        });

        actions.append(lineBtn, fsBtn, runBtn, foldBtn, copyBtn);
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
      tocLinks = $$('#article-toc a, .mobile-toc a', viewport);
    };
    setupToc();

    const onDecrypt = () => {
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
      toast('✨ 魔法封印已解开，祝阅读愉快喵！');
    };
    window.addEventListener('hexo-blog-decrypt', onDecrypt);
    onPageCleanup(() => window.removeEventListener('hexo-blog-decrypt', onDecrypt));

    const sizeButton = $('.type-size', viewport);
    let fontSize = storage.get('lumina-font-size', 16);
    const applySize = () => document.documentElement.style.setProperty('--article-size', fontSize + 'px');
    applySize();
    sizeButton?.addEventListener('click', () => {
      fontSize = fontSize >= 20 ? 16 : fontSize + 2;
      applySize();
      storage.set('lumina-font-size', fontSize);
      toast(`正文字号：${fontSize}px`);
    });

    $('.focus-toggle', viewport)?.addEventListener('click', event => {
      const active = document.body.classList.toggle('focus-mode');
      event.currentTarget.setAttribute('aria-pressed', String(active));
      toast(active ? '已开启专注阅读模式' : '已退出专注阅读模式');
    });

    const bookmark = $('.bookmark-toggle', viewport);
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

    $('.share-button', viewport)?.addEventListener('click', async () => {
      try {
        await copy(location.origin + location.pathname);
        toast('文章链接已复制');
      } catch {
        toast('请直接从地址栏复制链接');
      }
    });

    // Emoji Reactions
    const reactionsBox = $('#article-reactions', viewport);
    if (reactionsBox) {
      const pathKey = 'lumina-reactions:' + location.pathname;
      let seedHash = 0;
      for (let i = 0; i < location.pathname.length; i++) seedHash = (seedHash * 31 + location.pathname.charCodeAt(i)) & 0xffff;
      const defaultState = {
        counts: {
          rocket: 3 + (seedHash % 6),
          heart: 5 + ((seedHash >> 2) % 8),
          fire: 2 + ((seedHash >> 4) % 5),
          cat: 4 + ((seedHash >> 6) % 7)
        },
        active: {}
      };
      const state = storage.get(pathKey, defaultState);
      $$('.reaction-pill', reactionsBox).forEach(btn => {
        const key = btn.dataset.reaction;
        const countEl = $('.reaction-count', btn);
        const syncBtn = () => {
          if (countEl) countEl.textContent = String(state.counts[key] || 0);
          btn.classList.toggle('is-active', Boolean(state.active[key]));
        };
        syncBtn();
        btn.addEventListener('click', () => {
          if (state.active[key]) {
            state.active[key] = false;
            state.counts[key] = Math.max(0, (state.counts[key] || 1) - 1);
          } else {
            state.active[key] = true;
            state.counts[key] = (state.counts[key] || 0) + 1;
            btn.classList.remove('bump');
            void btn.offsetWidth;
            btn.classList.add('bump');
            toast(`✨ 感谢你的「${$('.reaction-text', btn)?.textContent || '点赞'}」印记喵！`);
          }
          storage.set(pathKey, state);
          syncBtn();
        });
      });
    }

    // GitHub Comments (Utterances + Giscus)
    const commentsMount = $('#comments-mount', viewport);
    if (commentsMount) {
      const repo = commentsMount.dataset.repo || 'Nuoziy/Nuoziy.github.io';
      let currentEngine = storage.get('lumina-comment-engine', 'utterances');
      const mountComments = engine => {
        currentEngine = engine;
        storage.set('lumina-comment-engine', engine);
        $$('.comment-engine-btn', viewport).forEach(b => b.classList.toggle('active', b.dataset.engine === engine));
        commentsMount.replaceChildren();
        const isDark = document.documentElement.dataset.theme === 'dark';
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        if (engine === 'giscus') {
          script.src = 'https://giscus.app/client.js';
          script.setAttribute('data-repo', repo);
          script.setAttribute('data-mapping', 'pathname');
          script.setAttribute('data-strict', '0');
          script.setAttribute('data-reactions-enabled', '1');
          script.setAttribute('data-emit-metadata', '0');
          script.setAttribute('data-input-position', 'top');
          script.setAttribute('data-theme', isDark ? 'transparent_dark' : 'light');
          script.setAttribute('data-lang', 'zh-CN');
        } else {
          script.src = 'https://utteranc.es/client.js';
          script.setAttribute('repo', repo);
          script.setAttribute('issue-term', 'pathname');
          script.setAttribute('label', '💬 博客评论');
          script.setAttribute('theme', isDark ? 'github-dark' : 'github-light');
        }
        commentsMount.append(script);
      };
      $$('.comment-engine-btn', viewport).forEach(btn => btn.addEventListener('click', () => mountComments(btn.dataset.engine)));
      mountComments(currentEngine);
      onThemeChangeHook = () => setTimeout(() => mountComments(currentEngine), 50);
    }

    // Reading Progress + Reading Position Auto-Memory
    const posKey = 'lumina-read-pos:' + location.pathname;
    const savedY = storage.get(posKey, 0);
    if (!location.hash && savedY > 340) {
      requestAnimationFrame(() => {
        const maxScroll = document.documentElement.scrollHeight - innerHeight - 160;
        if (savedY < maxScroll) {
          window.scrollTo({ top: savedY, behavior: 'instant' });
          toast('📖 已为你自动定位到上次阅读的位置');
        }
      });
    }

    let tick = false, savePosTimer = 0;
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
      clearTimeout(savePosTimer);
      savePosTimer = setTimeout(() => {
        storage.set(posKey, progress > 96 ? 0 : Math.round(scrollY));
      }, 280);
      tick = false;
    };
    const onArticleScroll = () => {
      if (!tick) { tick = true; requestAnimationFrame(updateReading); }
    };
    addEventListener('scroll', onArticleScroll, { passive: true });
    addEventListener('resize', updateReading);
    onPageCleanup(() => {
      clearTimeout(savePosTimer);
      removeEventListener('scroll', onArticleScroll);
      removeEventListener('resize', updateReading);
    });
    updateReading();
  };

  // ── 8. Seamless PJAX Router (Music & Wallpaper Never Interrupt) ──
  const pjaxViewport = $('#pjax-viewport');
  const syncNavActive = pathname => {
    $$('[data-nav-href]').forEach(a => {
      const href = a.dataset.navHref;
      const isCurrent = href === '/' ? (pathname === '/' || pathname === '/index.html') : pathname.startsWith(href);
      if (isCurrent) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (mobileNav && !mobileNav.hidden) {
      mobileNav.hidden = true;
      menuToggleBtn?.setAttribute('aria-expanded', 'false');
    }
  };

  let pjaxController = null;
  const navigateTo = async (url, pushState = true) => {
    if (!pjaxViewport) { location.href = url; return; }
    try {
      const target = new URL(url, location.origin);
      if (target.origin !== location.origin) { location.href = url; return; }

      if (pjaxController) pjaxController.abort();
      pjaxController = new AbortController();

      pjaxViewport.classList.add('pjax-leave');
      const res = await fetch(target.href, { signal: pjaxController.signal });
      if (!res.ok) { location.href = url; return; }

      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextViewport = $('#pjax-viewport', doc);
      if (!nextViewport) { location.href = url; return; }

      document.title = doc.title;
      document.body.className = doc.body.className;
      pjaxViewport.innerHTML = nextViewport.innerHTML;
      pjaxViewport.classList.remove('pjax-leave');
      pjaxViewport.classList.add('pjax-enter');
      setTimeout(() => pjaxViewport.classList.remove('pjax-enter'), 300);

      if (pushState) history.pushState({}, '', target.href);
      syncNavActive(target.pathname);

      if (target.hash) {
        const anchor = $(decodeURIComponent(target.hash));
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      initPage(true);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      location.href = url;
    }
  };

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a');
    if (!link || link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-no-pjax')) return;
    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) return;
    const target = new URL(link.href, location.origin);
    if (target.origin !== location.origin) return;
    if (target.pathname === location.pathname && target.hash) return;
    if (/\.(xml|json|mp3|mp4|pdf|zip)$/i.test(target.pathname)) return;
    e.preventDefault();
    navigateTo(target.href, true);
  });

  addEventListener('popstate', () => navigateTo(location.href, false));

  initPage(false);
})();
