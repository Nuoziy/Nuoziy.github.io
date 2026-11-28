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

  // ── 1. Multi-Mode Wallpaper Switcher (Celestial Sky vs Wallpaper Engine Video) ──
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
      if (announce) toast('已切换至动态视频壁纸');
    } else {
      wallpaperVideo.pause();
      if (announce) toast('已切换至《云与海》静态画卷');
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

  // ── 2. Gentle Ambient Snow Canvas ──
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
      const count = Math.max(18, Math.min(48, Math.round(w * h / 32000)));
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

  // ── 3. Floating Glass Music Player Capsule ──
  const audio = $('#bgm-audio'), capsule = $('#music-capsule'), playBtn = $('#music-play-btn');
  const musicBar = $('#music-bar'), musicFill = $('#music-bar-fill'), musicTime = $('#music-time');
  const collapseBtn = $('#music-collapse');
  const formatTime = sec => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };
  if (audio && capsule) {
    if (storage.get('lumina-music-collapsed', false)) capsule.classList.add('is-collapsed');
    const toggleAudio = () => {
      if (audio.paused) {
        audio.volume = 0.75;
        audio.play().then(() => {
          capsule.classList.add('is-playing');
        }).catch(() => toast('音频加载中或被浏览器拦截，请再点一次'));
      } else {
        audio.pause();
        capsule.classList.remove('is-playing');
      }
    };
    playBtn?.addEventListener('click', toggleAudio);
    $$('.music-quick-toggle').forEach(btn => btn.addEventListener('click', () => {
      capsule.classList.remove('is-collapsed');
      toggleAudio();
    }));
    audio.addEventListener('play', () => capsule.classList.add('is-playing'));
    audio.addEventListener('pause', () => capsule.classList.remove('is-playing'));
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

  // ── 4. Theme Toggle & Mobile Menu ──
  const themeToggle = $('.theme-toggle');
  const syncThemeLabel = () => themeToggle?.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? '切换为浅色主题' : '切换为深色主题');
  syncThemeLabel();
  themeToggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lumina-theme', theme); } catch {}
    syncThemeLabel();
    toast(theme === 'dark' ? '已开启深色夜读模式' : '已切换至浅色晴空模式');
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

  // ── 5. Article Lists, Filtering & View Switcher ──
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

  // ── 6. Instant Search Modal ──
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

  // ── 7. Image Lightbox ──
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

  // ── 8. Contribution Heatmap & Interactive Snake ──
  const uploadData = $('#upload-data');
  if (uploadData) {
    const records = JSON.parse(uploadData.textContent), yearSelect = $('#upload-year'), grid = $('.contribution-grid'), months = $('.contribution-months'), status = $('#upload-status'), detail = $('#upload-detail');
    const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(date));
    const today = localDate(new Date()), currentYear = Number(today.slice(0, 4));
    const years = [...new Set([currentYear, ...records.map(record => Number(localDate(record.date).slice(0, 4)))])].sort((a, b) => b - a);
    years.forEach(year => { const option = document.createElement('option'); option.value = year; option.textContent = year; yearSelect.append(option); });
    const byDay = new Map();
    records.forEach(record => { const day = localDate(record.date); if (!byDay.has(day)) byDay.set(day, []); byDay.get(day).push(record); });
    const describe = day => `${day.replace(/-/g, '.')} · ${(byDay.get(day) || []).length} 次提交`;
    const showDay = button => {
      const day = button.dataset.day, entries = byDay.get(day) || [];
      status.textContent = describe(day);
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
        if (day > today) {
          button.classList.add('future');
          button.disabled = true;
        } else {
          button.addEventListener('click', () => showDay(button));
          button.addEventListener('pointerenter', () => status.textContent = describe(day));
        }
        grid.append(button);
      }
      const squares = $$('.contribution-day:not(:disabled)', grid), latest = squares.filter(button => Number(button.dataset.level) > 0).at(-1) || squares.at(-1);
      if (latest) latest.tabIndex = 0;
      restartSnake();
      requestAnimationFrame(() => {
        const scroller = $('.contribution-scroll');
        scroller.scrollLeft = Math.max(0, (latest?.offsetLeft || 0) - scroller.clientWidth * 0.65);
      });
    };
    yearSelect.addEventListener('change', renderYear);
    renderYear();

    const snakeLayer = document.createElement('div');
    snakeLayer.className = 'contribution-snake';
    snakeLayer.setAttribute('aria-hidden', 'true');
    grid.append(snakeLayer);
    const legend = $('.contribution-legend'), toggle = document.createElement('button');
    toggle.className = 'snake-toggle';
    toggle.setAttribute('aria-label', '暂停小蛇');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.innerHTML = '<svg width="20" height="14" viewBox="0 0 28 18" fill="currentColor" aria-hidden="true"><rect x="2" y="10" width="5" height="5" rx="1" opacity=".35"/><rect x="8" y="10" width="5" height="5" rx="1" opacity=".55"/><rect x="14" y="10" width="5" height="5" rx="1" opacity=".7"/><rect x="18" y="2" width="9" height="9" rx="1.5"/></svg>';
    legend.prepend(toggle);
    let cells = [], snake = [], direction = [1, 0], timer = 0, hover = false, manualPause = false, inView = true, step = 0;
    const indexAt = (column, row) => cells.findIndex(cell => cell.col === column && cell.row === row);
    const paintSnake = () => {
      const positions = new Map(snake.map((index, i) => [index, i]));
      cells.forEach((cell, index) => {
        const position = positions.get(index), active = position !== undefined;
        cell.block.classList.toggle('active', active);
        cell.block.classList.toggle('head', position === 0);
        if (!active) { cell.block.style.setProperty('--block-scale', '.45'); cell.block.style.opacity = '0'; return; }
        const strength = 1 - position / Math.max(1, snake.length);
        cell.block.style.backgroundColor = `rgba(41, 121, 184, ${0.35 + strength * 0.6})`;
        cell.block.style.opacity = String(0.35 + strength * 0.6);
        cell.block.style.setProperty('--block-scale', position === 0 ? '1.35' : String(0.85 + strength * 0.25));
      });
    };
    const measureSnake = () => {
      snakeLayer.replaceChildren();
      const children = [...grid.children];
      cells = $$('.contribution-day[data-day]', grid).map(button => {
        const i = children.indexOf(button), block = document.createElement('span');
        block.className = 'snake-block';
        block.style.left = (button.offsetLeft + button.offsetWidth / 2) + 'px';
        block.style.top = (button.offsetTop + button.offsetHeight / 2) + 'px';
        block.style.width = button.offsetWidth + 'px';
        block.style.height = button.offsetHeight + 'px';
        snakeLayer.append(block);
        return { col: Math.floor(i / 7), row: i % 7, block };
      });
      const startColumn = Math.min(38, Math.floor(Number(grid.style.getPropertyValue('--weeks')) * 0.7));
      snake = Array.from({ length: 8 }, (_, i) => indexAt(startColumn - i, 3)).filter(i => i >= 0);
      direction = [1, 0];
      step = 0;
      paintSnake();
    };
    const advanceSnake = () => {
      const head = cells[snake[0]];
      if (!head) return;
      const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const available = directions.map(d => ({ d, i: indexAt(head.col + d[0], head.row + d[1]) })).filter(choice => choice.i >= 0 && !snake.slice(0, -1).includes(choice.i));
      const straight = available.find(choice => choice.d[0] === direction[0] && choice.d[1] === direction[1]);
      const next = straight && Math.random() > 0.3 ? straight : available[Math.floor(Math.random() * available.length)];
      if (!next) { snake.reverse(); direction = [-direction[0], -direction[1]]; paintSnake(); return; }
      snake.unshift(next.i);
      if (snake.length > 8) snake.pop();
      direction = next.d;
      step++;
      paintSnake();
    };
    const syncSnake = () => {
      clearInterval(timer);
      if (!document.hidden && !reducedMotion.matches && !hover && !manualPause && inView) timer = setInterval(advanceSnake, 480);
    };
    restartSnake = () => { if (!snakeLayer.isConnected) grid.append(snakeLayer); measureSnake(); syncSnake(); };
    restartSnake();
    toggle.addEventListener('click', () => { manualPause = !manualPause; toggle.setAttribute('aria-pressed', String(manualPause)); syncSnake(); });
    $('.contribution-container')?.addEventListener('pointerenter', () => { hover = true; syncSnake(); });
    $('.contribution-container')?.addEventListener('pointerleave', () => { hover = false; syncSnake(); });
    addEventListener('resize', restartSnake);
  }

  // ── 9. Article Reading Enhancements (Code Copy, TOC, Progress) ──
  const article = $('.article-body');
  if (!article) return;

  const setupCode = () => {
    $$('figure.highlight', article).forEach(figure => {
      if ($('.code-header', figure)) return;
      const header = document.createElement('div');
      header.className = 'code-header';
      const language = document.createElement('span');
      language.textContent = [...figure.classList].find(c => c !== 'highlight')?.toUpperCase() || 'CODE';
      const button = document.createElement('button');
      button.className = 'code-copy';
      button.textContent = '复制代码';
      button.addEventListener('click', async () => {
        try {
          await copy($('.code pre', figure)?.textContent || $('pre', figure)?.textContent || '');
          button.textContent = '已复制 ✓';
          toast('代码已复制到剪贴板');
          setTimeout(() => button.textContent = '复制代码', 2000);
        } catch {
          toast('请手动选中代码复制');
        }
      });
      header.append(language, button);
      figure.prepend(header);
    });
    $$('img', article).forEach(img => {
      if (img.dataset.zoomReady) return;
      img.dataset.zoomReady = 'true';
      img.addEventListener('click', () => showImage(img.src, img.alt));
    });
  };
  setupCode();

  let headings = [], tocLinks = [];
  const setupToc = () => {
    headings = $$('h1[id],h2[id],h3[id]', article);
    tocLinks = $$('#article-toc a, .mobile-toc a');
  };
  setupToc();

  window.addEventListener('hexo-blog-decrypt', () => {
    setupCode();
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
