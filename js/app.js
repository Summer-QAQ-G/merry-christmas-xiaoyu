/*
 * app.js — 小嵛儿，圣诞快乐
 * 原生 JS，零依赖。模块：密码门 / 雪 / 音乐 / 滚动节奏 / 制作手记 / 圣诞树 / 打字机情书 / 相册与灯箱 / 终章烟花
 */
(function () {
  'use strict';

  var auth = window.XyAuth || null;
  var PHOTOS = Array.isArray(window.PHOTO_DATA) ? window.PHOTO_DATA.slice() : [];
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduceMotion = !!(mqReduce && mqReduce.matches);
  var reduceListeners = [];

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opt) { if (el) { el.addEventListener(ev, fn, opt || false); } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function scrollY() { return window.pageYOffset || document.documentElement.scrollTop || 0; }

  function formatDate(iso) {
    if (!iso) { return ''; }
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    return m ? (m[1] + '.' + m[2] + '.' + m[3]) : iso;
  }
  // 制作手记「照片清单」用的小缩略图（由 tools/photos.ps1 -Mode build 生成）
  function thumbFile(i) { return 'photos/thumbs/' + pad2(i + 1) + '.jpg'; }

  function onReduceChange(fn) {
    reduceListeners.push(fn);
    if (mqReduce && mqReduce.addEventListener) {
      if (!onReduceChange._bound) {
        onReduceChange._bound = true;
        mqReduce.addEventListener('change', function (e) {
          reduceMotion = e.matches;
          reduceListeners.forEach(function (f) { try { f(reduceMotion); } catch (err) {} });
        });
      }
    }
  }

  /* ---------- 会话存储（关掉标签页就要重新输密码） ---------- */
  var memStore = {};
  function storeGet(k) {
    try { return window.sessionStorage.getItem(k); } catch (e) { return memStore[k] || null; }
  }
  function storeSet(k, v) {
    try { window.sessionStorage.setItem(k, v); } catch (e) { memStore[k] = v; }
  }

  var STORAGE_KEY = (auth && auth.STORAGE_KEY) || 'xy_unlocked';
  var body = document.body;
  var state = { unlocked: false, storyReady: false };

  /* ========================================================================
   * 雪
   * ====================================================================== */
  function setupSnow() {
    var canvas = $('#snow');
    if (!canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, DPR = 1;
    var flakes = [];
    var rafId = 0, last = 0, running = false, resizeTimer = 0;

    function newFlake(anywhere) {
      var depth = Math.random();
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -12,
        // 雪落得慢一点，把今晚拉长一点
        r: 0.8 + depth * 2.3,
        vy: 14 + depth * 44,
        sway: 8 + depth * 24,
        swaySpeed: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.32 + depth * 0.5
      };
    }
    function buildFlakes() {
      var count = Math.round(clamp((W * H) / 15000, 34, 110));
      flakes = [];
      for (var i = 0; i < count; i++) { flakes.push(newFlake(true)); }
    }
    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildFlakes();
      if (!running) { drawStatic(); }
    }
    function drawFlake(f, t) {
      var x = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.sway;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + f.alpha.toFixed(3) + ')';
      ctx.fill();
    }
    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) { drawFlake(flakes[i], 0); }
    }
    function frame(now) {
      if (!running) { return; }
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      ctx.clearRect(0, 0, W, H);
      var t = now / 1000;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += Math.cos(t * f.swaySpeed * 0.6 + f.phase) * f.sway * dt;
        if (f.x < -24) { f.x = W + 24; } else if (f.x > W + 24) { f.x = -24; }
        if (f.y - f.r > H + 8) { flakes[i] = newFlake(false); }
        else { drawFlake(flakes[i], t); }
      }
      rafId = window.requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduceMotion) { return; }
      running = true;
      last = (window.performance && performance.now) ? performance.now() : Date.now();
      rafId = window.requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
    }

    on(window, 'resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    on(document, 'visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });
    onReduceChange(function (nowReduce) {
      if (nowReduce) { stop(); drawStatic(); }
      else if (!document.hidden) { start(); }
    });

    resize();
    if (reduceMotion) { drawStatic(); } else { start(); }
  }

  /* ========================================================================
   * 音乐
   * ====================================================================== */
  var music = (function () {
    var audio = null, btn = null, tip = null;
    var available = false;
    var userPaused = false;
    var tipTimer = 0;

    function setPlaying(isOn) {
      if (!btn) { return; }
      btn.classList.toggle('playing', !!isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.setAttribute('aria-label', isOn ? '暂停背景音乐' : '播放背景音乐');
      if (isOn) { hideTip(); }
    }
    function hideTip() {
      if (tip) { tip.classList.remove('show'); }
      if (btn) { btn.classList.remove('paused-tip'); }
    }
    function showTip(text, ms) {
      if (!tip || !available) { return; }
      tip.textContent = text;
      tip.hidden = false;
      void tip.offsetWidth;
      tip.classList.add('show');
      if (btn) { btn.classList.add('paused-tip'); }
      clearTimeout(tipTimer);
      tipTimer = setTimeout(hideTip, ms || 7000);
    }
    function doPlay() {
      if (!available || !audio) { return; }
      try {
        var p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(function () { setPlaying(true); }).catch(function () { setPlaying(false); });
        }
      } catch (e) {
        setPlaying(false);
      }
    }
    function toggle() {
      if (!available || !audio) { return; }
      if (audio.paused) {
        userPaused = false;
        doPlay();
      } else {
        userPaused = true;
        audio.pause();
      }
    }
    function markUnavailable() {
      available = false;
      if (btn) { btn.hidden = true; }
      hideTip();
    }
    function init() {
      audio = $('#bgm');
      btn = $('#musicBtn');
      tip = $('#musicTip');
      if (!audio || !btn) { return; }
      if (audio.error || audio.networkState === 3) { markUnavailable(); return; }
      available = true;
      audio.volume = 0.85;
      on(audio, 'play', function () { setPlaying(true); });
      on(audio, 'pause', function () { setPlaying(false); });
      on(audio, 'error', markUnavailable);
      on(btn, 'click', toggle);
      btn.hidden = false;
      // 微信：桥接就绪后再尝试一次
      on(document, 'WeixinJSBridgeReady', function () {
        if (state.unlocked && available && audio.paused && !userPaused) { startFromGesture(); }
      });
    }
    function startFromGesture() {
      if (!available || !audio) { return; }
      userPaused = false;
      var isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');
      doPlay();
      if (isWeChat && window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === 'function') {
        try {
          window.WeixinJSBridge.invoke('getNetworkType', {}, function () {
            if (audio.paused && !userPaused) { doPlay(); }
          });
        } catch (e) {}
      }
    }
    function tryResumeOnLoad() {
      if (!available || !audio) { return; }
      doPlay();
      setTimeout(function () {
        if (available && audio.paused && !userPaused) {
          showTip('点这里，听圣诞歌', 8000);
        }
      }, 800);
    }
    return { init: init, startFromGesture: startFromGesture, tryResumeOnLoad: tryResumeOnLoad };
  })();

  /* ========================================================================
   * 可见性工具
   * ====================================================================== */
  function observeOnce(els, options, cb) {
    els = Array.isArray(els) ? els : [els];
    els = els.filter(Boolean);
    if (!els.length) { return; }
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { cb(el); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          obs.unobserve(en.target);
          cb(en.target);
        }
      });
    }, options || {});
    els.forEach(function (el) { obs.observe(el); });
  }

  /* ========================================================================
   * 滚动浮现（终章的文字改由滚动节奏在入场时点亮）
   * ====================================================================== */
  function revealFinale() {
    $all('#scene-finale .reveal').forEach(function (el) { el.classList.add('in'); });
  }

  function setupReveal() {
    var all = $all('.reveal');
    if (!all.length) { return; }
    var els = all.filter(function (el) {
      return !(el.closest && el.closest('#scene-finale'));
    });
    function showAll() { all.forEach(function (el) { el.classList.add('in'); }); }
    if (reduceMotion) { showAll(); return; }
    observeOnce(els, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }, function (el) {
      el.classList.add('in');
    });
    // 终章兜底：万一某款手机浏览器没法让滚动锁在终章触发，只要终章几乎整屏露出来了，也把文字点亮
    var fin = $('#scene-finale');
    if (fin && 'IntersectionObserver' in window) {
      var finObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { finObs.disconnect(); revealFinale(); }
        });
      }, { threshold: 0.9 });
      finObs.observe(fin);
    }
    onReduceChange(function (nowReduce) { if (nowReduce) { showAll(); } });
  }

  /* 只给「在视野里」的场景播放常驻小动画（离开视野就暂停，省电） */
  function setupInView() {
    var els = $all('.scene-open, .scene-tree');
    if (!els.length) { return; }
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('in-view', en.isIntersecting); });
    }, { threshold: 0.05 });
    els.forEach(function (el) { obs.observe(el); });
  }

  /* ========================================================================
   * 滚动节奏（v5）：一幕一屏、播完解锁 +「↓ 下滑继续」+ 幕次小圆点
   * ====================================================================== */
  var rhythm = (function () {
    var SCENES = [
      { id: 'scene-open',    lock: 'open',   ms: 2000, cue: 'unlock' },
      { id: 'scene-journal', lock: null,              cue: 'end' },
      { id: 'scene-tree',    lock: 'tree',            cue: 'unlock' },
      { id: 'scene-letter',  lock: 'letter', ms: 1000, cue: 'unlock' },
      { id: 'scene-gallery', lock: 'exhibit',          cue: 'unlock' },
      { id: 'scene-finale',  lock: 'finale', ms: 1900, cue: 'never' }
    ];
    var els = [];
    var state = [];
    var current = -1;
    var locked = false;
    var lockedIdx = -1;
    var lockY = 0;
    var cueEl = null;
    var cueVisible = false;
    var dots = [];
    var inited = false;
    var exhibitEl = null;   // 「先是你」人像展：第 5 幕的锁挂在它身上（它滚到屏幕顶部才锁）
    var coupleEl = null;    // 「然后是我们」时间轴：解锁后点「下滑继续」先到这里

    function vh() { return window.innerHeight || document.documentElement.clientHeight || 1; }
    function topOf(i) { var r = els[i].getBoundingClientRect(); return r.top + scrollY(); }
    function bottomOf(i) { var r = els[i].getBoundingClientRect(); return r.bottom + scrollY(); }
    // 被锁幕的触发位置：一般就是幕顶；「先是你」的人像展是整屏覆盖层，不用等页面正好滚到它顶部
    //（以前要求滚到容器顶部才开演，可容器本身满屏高、会把竖划手势全吃掉，页面根本滚不过去 —— 死锁），
    // 现在它露出大半屏就开演
    function lockAt(i) {
      if (SCENES[i].lock === 'exhibit' && exhibitEl) {
        var r = exhibitEl.getBoundingClientRect();
        return r.top + scrollY() - vh() * 0.4;
      }
      return topOf(i);
    }

    function lockScroll(idx) {
      if (locked) { return; }
      locked = true;
      lockedIdx = idx;
      lockY = scrollY();
      document.documentElement.classList.add('scroll-locked');
      body.classList.add('scroll-locked');
      body.style.top = (-lockY) + 'px';
      cueHide();
    }
    function unlockScroll() {
      if (!locked) { return; }
      locked = false;
      lockedIdx = -1;
      document.documentElement.classList.remove('scroll-locked');
      body.classList.remove('scroll-locked');
      body.style.top = '';
      window.scrollTo(0, lockY);
    }

    function cueShow() {
      if (!cueEl || cueVisible) { return; }
      cueVisible = true;
      cueEl.hidden = false;
      void cueEl.offsetWidth;
      cueEl.classList.add('show');
    }
    function cueHide() {
      if (!cueEl || !cueVisible) { return; }
      cueVisible = false;
      cueEl.classList.remove('show');
      cueEl.hidden = true;
    }

    function setCurrent(idx) {
      if (idx === current) { return; }
      current = idx;
      dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });
    }

    // 页面已经滚到底（含 2px 容差）。手机浏览器里可视高度可能比终章那一屏的 100svh 高，
    // 这时最后一幕的顶部永远到不了屏幕顶部，只能靠「滚到底」来触发终章的锁
    function atPageEnd() {
      var doc = document.documentElement;
      var maxY = Math.max(doc.scrollHeight, body.scrollHeight) - vh();
      return scrollY() >= maxY - 2;
    }
    function nearEnd(idx) {
      return bottomOf(idx) - (scrollY() + vh()) <= vh() * 0.5;
    }

    function updateCue() {
      var show = false;
      if (current >= 0 && !locked && !(lightbox.isOpen && lightbox.isOpen())) {
        var sc = SCENES[current], st = state[current];
        if (sc.cue === 'unlock') { show = st.unlocked; }
        else if (sc.cue === 'end') { show = nearEnd(current); }
      }
      if (show) { cueShow(); } else { cueHide(); }
    }

    function unlock(idx) {
      var st = state[idx];
      if (!st || st.unlocked) { return; }
      st.unlocked = true;
      clearTimeout(st.timer);
      if (locked && lockedIdx === idx) { unlockScroll(); }
      updateCue();
    }

    function enterLock(idx) {
      var st = state[idx], sc = SCENES[idx];
      if (st.entered) { return; }
      st.entered = true;
      if (reduceMotion) { st.unlocked = true; updateCue(); return; }
      var t = lockAt(idx);
      // 人像展是整屏覆盖层，盖住的位置无所谓，不用先把页面对齐到它（省掉一次没必要的跳动）；
      // 看完一轮收起覆盖层时，会把页面滚到当时那一张的位置
      if (sc.lock !== 'exhibit' && Math.abs(scrollY() - t) > 1) { window.scrollTo(0, t); }
      // a fast scroll can jump past the scene top by more than half a screen, in which case
      // update() has already moved the dot to the next scene; pull it back to the scene we snapped to
      setCurrent(idx);
      lockScroll(idx);
      if (sc.lock === 'finale') { revealFinale(); }
      if (sc.lock === 'exhibit') { gallery.startExhibit(); }
      if (sc.lock !== 'tree' && sc.lock !== 'exhibit') {
        clearTimeout(st.timer);
        st.timer = setTimeout(function () { unlock(idx); }, sc.ms || 0);
      }
    }

    function update() {
      if (locked) { return; }
      var y = scrollY(), v = vh();
      var idx = 0;
      for (var i = 0; i < els.length; i++) {
        if (y + v * 0.5 >= topOf(i)) { idx = i; }
      }
      setCurrent(idx);
      for (var j = 0; j < els.length; j++) {
        var sc = SCENES[j], st = state[j];
        if (!sc.lock || st.entered) { continue; }
        // 最后一幕（终章）：到不了幕顶时（手机动态工具栏）滚到底也算到达
        if (y >= lockAt(j) - 1 || (j === els.length - 1 && atPageEnd())) { enterLock(j); break; }
      }
      updateCue();
    }

    function scrollToY(y) {
      var supportsSmooth = 'scrollBehavior' in document.documentElement.style;
      if (supportsSmooth && !reduceMotion) {
        var startY = scrollY();
        try {
          window.scrollTo({ top: y, behavior: 'smooth' });
          // 有的环境里平滑滚动会被卡住：片刻后如果纹丝不动，就直接跳过去
          if (Math.abs(y - startY) > 2) {
            setTimeout(function () {
              if (!locked && Math.abs(scrollY() - startY) < 2) { window.scrollTo(0, y); }
            }, 700);
          }
          return;
        } catch (e) {}
      }
      window.scrollTo(0, y);
    }
    function goNext() {
      if (locked || current < 0 || current >= els.length - 1) { return; }
      var target = topOf(current + 1);
      if (SCENES[current].lock === 'exhibit' && coupleEl && !coupleEl.hidden) {
        // 人像展看完解锁后，「下滑继续」先带她到「然后是我们」的开头；已经在时间轴里了就照常去下一幕
        var cy = coupleEl.getBoundingClientRect().top + scrollY();
        if (cy > scrollY() + 8) { target = cy; }
      }
      scrollToY(target);
    }

    function lbOpen() { return !!(lightbox.isOpen && lightbox.isOpen()); }
    // 人像展被锁期间，滚轮 / 触摸 / 键盘要留给里面那个整屏吸附滚动容器自己翻页
    function inExhibit(e) {
      if (!locked || !exhibitEl || !SCENES[lockedIdx] || SCENES[lockedIdx].lock !== 'exhibit') { return false; }
      var t = e.target;
      return !!(t && (t === exhibitEl || (t.closest && exhibitEl.contains(t))));
    }
    function onWheel(e) { if (locked && !inExhibit(e)) { e.preventDefault(); } }
    function onTouchMove(e) { if (locked && !inExhibit(e)) { e.preventDefault(); } }
    function onKey(e) {
      if (!locked || lbOpen()) { return; }
      if (inExhibit(e)) { return; }
      var k = e.key;
      var keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Up', 'Down', 'Left', 'Right', ' ', 'Spacebar', 'PageUp', 'PageDown', 'Home', 'End'];
      if (keys.indexOf(k) === -1) { return; }
      var t = e.target;
      if ((k === ' ' || k === 'Spacebar') && t && t.closest && t.closest('button, a, input, textarea, select, [contenteditable]')) { return; }
      e.preventDefault();
    }

    function init() {
      if (inited) { return; }
      inited = true;
      els = SCENES.map(function (s) { return document.getElementById(s.id); });
      exhibitEl = $('#exhibitSolo');
      if (exhibitEl && !exhibitEl.children.length) { exhibitEl = null; }
      if (!exhibitEl) {
        // 没有人像展（没有单人照）时，第 5 幕回到不锁的自由滚动
        SCENES.forEach(function (s) { if (s.lock === 'exhibit') { s.lock = null; s.cue = 'end'; } });
      }
      coupleEl = $('#chapterCouple');
      state = SCENES.map(function (s) { return { unlocked: !s.lock || reduceMotion, entered: false, timer: 0 }; });
      cueEl = $('#nextCue');
      dots = $all('#sceneDots .scene-dot');
      if (cueEl) { on(cueEl, 'click', goNext); }
      on(window, 'scroll', update, { passive: true });
      on(window, 'resize', update);
      on(window, 'wheel', onWheel, { passive: false });
      on(document, 'touchmove', onTouchMove, { passive: false });
      on(window, 'keydown', onKey);
      onReduceChange(function (nowReduce) {
        if (!nowReduce) { return; }
        state.forEach(function (st) { st.unlocked = true; clearTimeout(st.timer); });
        if (locked) { unlockScroll(); }
        updateCue();
      });
      setCurrent(0);
      if (reduceMotion) { state[0].unlocked = true; updateCue(); }
      else { enterLock(0); }
    }

    function treeUnlocked() { return !!(state[2] && state[2].unlocked); }
    function unlockTree() { unlock(2); }
    function unlockExhibit() { unlock(4); }

    return {
      init: init, treeUnlocked: treeUnlocked, unlockTree: unlockTree, unlockExhibit: unlockExhibit, goNext: goNext, scrollToY: scrollToY
    };
  })();

  /* ========================================================================
   * 制作手记（v5）：照片清单缩略图 + 代码卡片「点一下翻译」
   * ====================================================================== */
  function setupJournal() {
    var grid = $('#deskPhotos');
    if (grid && !grid.childNodes.length) {
      PHOTOS.forEach(function (p, i) {
        var cell = document.createElement('span');
        cell.className = 'desk-photo';
        var im = document.createElement('img');
        im.alt = '';
        im.loading = 'lazy';
        im.decoding = 'async';
        im.draggable = false;
        im.src = thumbFile(i);
        // 缩略图还没生成时，退回用相册里的压缩图
        on(im, 'error', function () {
          if (im.src.indexOf('photos/thumbs/') !== -1) { im.src = p.file; }
        });
        cell.appendChild(im);
        grid.appendChild(cell);
      });
    }
    $all('.code-card').forEach(function (card) {
      var front = $('.code-front', card);
      var back = $('.code-back', card);
      function sync() {
        var flipped = card.getAttribute('aria-pressed') === 'true';
        card.classList.toggle('flipped', flipped);
        if (front) { front.setAttribute('aria-hidden', flipped ? 'true' : 'false'); }
        if (back) { back.setAttribute('aria-hidden', flipped ? 'false' : 'true'); }
      }
      on(card, 'click', function () {
        card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        sync();
      });
      sync();
    });
  }

  /* 制作手记里的三张截图：点一下全屏查看（可拖动看细节），再点一下关闭 */
  function setupWorkShots() {
    var viewer = $('#shotViewer');
    var vimg = $('#shotViewerImg');
    var shots = $all('.work-shot');
    if (!viewer || !vimg || !shots.length) { return; }
    function close() {
      viewer.hidden = true;
      vimg.removeAttribute('src');
      document.documentElement.classList.remove('shot-open');
    }
    shots.forEach(function (btn) {
      on(btn, 'click', function () {
        var im = $('img', btn);
        if (!im) { return; }
        if (im.getAttribute('width')) { vimg.setAttribute('width', im.getAttribute('width')); }
        if (im.getAttribute('height')) { vimg.setAttribute('height', im.getAttribute('height')); }
        vimg.src = im.getAttribute('src');
        viewer.hidden = false;
        viewer.scrollTop = 0;
        viewer.scrollLeft = 0;
        document.documentElement.classList.add('shot-open');
      });
    });
    on(viewer, 'click', close);
    on(document, 'keydown', function (e) {
      if (!viewer.hidden && (e.key === 'Escape' || e.key === 'Esc')) { close(); }
    });
  }

  /* ========================================================================
   * 圣诞树
   * ====================================================================== */
  // 17 颗灯，一颗都不能少
  var TREE_LIGHTS = 17;
  var BULB_STEP_MS = 90;
  var LIGHT_MS = TREE_LIGHTS * BULB_STEP_MS + 150 + 1100; // 17 颗灯依次亮完 + 树顶星星
  // 相册顺序第 01、12、13、22、33、41 张（从 0 开始的下标）
  var TREE_PHOTO_INDEXES = [0, 11, 12, 21, 32, 40];

  function setupTree() {
    var btn = $('#treeBtn');
    var section = $('#scene-tree');
    var msg = $('#treeMsg');
    var subtip = $('#treeSubtip');
    if (!btn) { return; }
    var msgTimer = 0;
    var extrasTimer = 0;
    var unlockTimer = 0;
    var litDelay = reduceMotion ? 0 : LIGHT_MS;

    function buildPhotos() {
      var wrap = $('#treePhotos');
      if (!wrap || wrap.childNodes.length) { return; }
      TREE_PHOTO_INDEXES.forEach(function (idx) {
        var p = PHOTOS[idx];
        if (!p) { return; }
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tree-photo';
        b.setAttribute('data-index', String(idx));
        b.setAttribute('aria-label', '树上的小照片：' + (p.caption || '我们的照片'));
        var im = document.createElement('img');
        im.alt = '';
        im.loading = 'lazy';
        im.decoding = 'async';
        im.draggable = false;
        if (p.w) { im.width = p.w; }
        if (p.h) { im.height = p.h; }
        im.src = p.file;
        b.appendChild(im);
        on(b, 'click', function (e) {
          if (e && e.stopPropagation) { e.stopPropagation(); }
          lightbox.open(idx, b);
        });
        wrap.appendChild(b);
      });
    }
    buildPhotos();

    function render() {
      var lit = btn.classList.contains('is-lit');
      btn.setAttribute('aria-pressed', lit ? 'true' : 'false');
      btn.setAttribute('aria-label', lit ? '熄灭圣诞树' : '点亮圣诞树');
      if (section) { section.classList.toggle('lit', lit); }
      if (subtip) { subtip.classList.toggle('show', lit); }
      if (msg) {
        clearTimeout(msgTimer);
        msg.classList.remove('show');
        msgTimer = setTimeout(function () {
          msg.textContent = lit
            ? '灯亮了。愿望我已经替你悄悄记下了。'
            : '灯暗下来了。想再看一次的话，再轻轻点一下它。';
          msg.classList.add('show');
        }, lit ? (reduceMotion ? 200 : 1900) : (reduceMotion ? 60 : 550));
      }
    }

    on(btn, 'click', function () {
      var willBeLit = !btn.classList.contains('is-lit');
      btn.classList.toggle('is-lit', willBeLit);
      clearTimeout(extrasTimer);
      clearTimeout(unlockTimer);
      if (!willBeLit) {
        if (section) { section.classList.remove('lit-extras'); }
      } else {
        // 灯串亮完后约 0.5 秒，照片挂饰 / 祝福词 / 礼物盒一张张出现
        extrasTimer = setTimeout(function () {
          if (btn.classList.contains('is-lit') && section) { section.classList.add('lit-extras'); }
        }, litDelay);
        // 第一次点亮：等 17 颗灯和树顶星星都亮完才解锁滚动
        if (!rhythm.treeUnlocked()) {
          unlockTimer = setTimeout(function () {
            if (btn.classList.contains('is-lit')) { rhythm.unlockTree(); }
          }, litDelay);
        }
      }
      render();
    });
  }

  /* ========================================================================
   * 情书 · 打字机
   * ====================================================================== */
  var LETTER_HEAD = [
    '亲爱的小嵛儿：',
    '圣诞快乐。'
  ];
  var LETTER_BODY = [
    '这是一封只写给你一个人的信，藏在只有我们知道的暗号后面——那个对你很特别的日子。刚才你输对的那一刻，这份礼物才真正被拆开，就像你出现在我生活里的那天一样，从那以后，很多东西都不一样了。',
    '遇见你之后我才发现，原来冬天可以这么暖。风是凉的，雪是冷的，可你一回头，我心里就亮起一整条街的灯。你笑起来的样子，比十二月的雪、比平安夜的星光、比所有亮着的圣诞树都要好看。',
    '如果圣诞老人问我想要什么，我想了很久，发现我什么都不缺，只想要一个名字。我想要的从来不是什么了不起的礼物，只是往后的每一个冬天，都能光明正大地把我的手放进你的口袋里；希望你累的时候有人抱，委屈的时候有人哄，想吃的东西都能吃到，想去的地方都有人陪——而那个人，最好每一次都是我。',
    '谢谢你愿意走进我的世界，把普普通通的日子过成了值得纪念的节日。有你在的冬天，连冷空气都是甜的。',
    '如果圣诞老人真的存在，我想悄悄拜托他一件事：把以后每一年的圣诞，还有每一个普通的日子，都安排在能让我陪你过的地方。',
    '我爱你，比昨天多一点，比明天少一点。'
  ];

  function setupLetter() {
    var letter = $('#letter');
    var bodyEl = $('#letterBody');
    var hint = $('#letterHint');
    var signEl = $('#letterSign');
    var wrap = $('.letter-wrap');
    if (!letter || !bodyEl) { return; }

    var paras = [];
    var seq = [];
    var pos = 0, timer = 0;
    var started = false, done = false, fast = false;

    function build() {
      bodyEl.innerHTML = '';
      paras = [];
      seq = [];
      var all = LETTER_HEAD.concat(LETTER_BODY);
      all.forEach(function (text, idx) {
        var p = document.createElement('p');
        p.className = 'letter-p' + (idx < LETTER_HEAD.length ? ' salute' : '');
        var node = document.createTextNode('');
        p.appendChild(node);
        bodyEl.appendChild(p);
        var item = { el: p, node: node, text: text };
        paras.push(item);
        for (var i = 0; i < text.length; i++) { seq.push({ p: item, ch: text.charAt(i) }); }
      });
    }

    var caret = document.createElement('span');
    caret.className = 'letter-caret';
    caret.setAttribute('aria-hidden', 'true');

    function placeCaret(p) {
      if (caret.parentNode !== p.el) { p.el.appendChild(caret); }
    }

    function typeOne() {
      if (done) { return; }
      if (pos >= seq.length) { finish(); return; }
      var item = seq[pos++];
      var len = (item.p.node.nodeValue || '').length;
      item.p.node.nodeValue = item.p.text.slice(0, len + 1);
      placeCaret(item.p);
      var delay = fast ? 9 : 42;
      if (!fast) {
        // 她说话时，遇到句号也会这样换口气
        if ('。！？'.indexOf(item.ch) >= 0) { delay = 250; }
        else if ('，、；：'.indexOf(item.ch) >= 0) { delay = 120; }
        else if (item.ch === '—') { delay = 55; }
      }
      timer = setTimeout(typeOne, delay);
    }

    function finish() {
      if (done) { return; }
      done = true;
      clearTimeout(timer);
      paras.forEach(function (p) { p.node.nodeValue = p.text; });
      if (caret.parentNode) { caret.parentNode.removeChild(caret); }
      if (signEl) { signEl.classList.add('show'); }
      if (hint) { hint.classList.add('done'); }
      letter.classList.add('stamped');
    }

    function start() {
      if (started) { return; }
      started = true;
      if (reduceMotion) { finish(); return; }
      timer = setTimeout(function () {
        placeCaret(paras[0]);
        typeOne();
      }, 450);
    }

    function onTap() {
      if (!started || done) { return; }
      if (!fast) {
        fast = true;
        if (hint) { hint.textContent = '再点一次，直接看完'; }
        return;
      }
      finish();
    }

    build();
    on(letter, 'click', onTap);
    on(letter, 'keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        onTap();
      }
    });
    onReduceChange(function (nowReduce) {
      if (nowReduce && started && !done) { finish(); }
    });

    observeOnce(wrap || letter, { threshold: 0.25 }, start);
  }

  /* ========================================================================
   * 灯箱
   * ====================================================================== */
  var lightbox = (function () {
    var root, img, cap, dateEl, counter, figure;
    var current = -1, lastFocus = null, isOpen = false, swapTimer = 0;

    function preload(i) {
      if (!PHOTOS.length) { return; }
      var p = PHOTOS[(i + PHOTOS.length) % PHOTOS.length];
      if (p) { var im = new Image(); im.src = p.file; }
    }
    function render(i) {
      var p = PHOTOS[i];
      if (!p) { return; }
      current = i;
      img.src = p.file;
      img.alt = p.caption || '我们的照片';
      if (cap) { cap.textContent = p.caption || ''; }
      if (dateEl) { dateEl.textContent = p.date ? formatDate(p.date) : ''; }
      if (counter) { counter.textContent = pad2(i + 1) + ' / ' + pad2(PHOTOS.length); }
      preload(i + 1);
      preload(i - 1);
    }
    function show(i, animate) {
      if (!PHOTOS.length) { return; }
      // update the logical index right away so rapid taps during the swap fade still advance correctly
      current = (i + PHOTOS.length) % PHOTOS.length;
      if (animate && root.classList.contains('open')) {
        root.classList.add('swapping');
        clearTimeout(swapTimer);
        swapTimer = setTimeout(function () {
          render(current);
          root.classList.remove('swapping');
        }, 170);
      } else {
        render(current);
      }
    }
    function open(i, fromEl) {
      if (!root || !PHOTOS.length) { return; }
      lastFocus = fromEl || document.activeElement;
      isOpen = true;
      root.hidden = false;
      render((i + PHOTOS.length) % PHOTOS.length);
      void root.offsetWidth;
      root.classList.add('open');
      body.classList.add('no-scroll');
      var closeBtn = $('#lbClose');
      if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); } }
    }
    function close() {
      if (!isOpen) { return; }
      isOpen = false;
      root.classList.remove('open', 'swapping');
      clearTimeout(swapTimer);
      body.classList.remove('no-scroll');
      setTimeout(function () {
        if (!isOpen) {
          root.hidden = true;
          img.removeAttribute('src');
        }
      }, 280);
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
      }
    }
    function next() { show(current + 1, true); }
    function prev() { show(current - 1, true); }

    function init() {
      root = $('#lightbox');
      img = $('#lbImg');
      cap = $('#lbCaption');
      dateEl = $('#lbDate');
      counter = $('#lbCounter');
      figure = $('#lbFigure');
      if (!root || !img) { return; }

      on($('#lbClose'), 'click', close);
      on($('#lbPrev'), 'click', function (e) { e.stopPropagation(); prev(); });
      on($('#lbNext'), 'click', function (e) { e.stopPropagation(); next(); });
      on(root, 'click', function (e) {
        if (e.target && e.target.classList && e.target.classList.contains('lb-backdrop')) { close(); }
      });
      on(document, 'keydown', function (e) {
        if (!isOpen) { return; }
        var k = e.key;
        if (k === 'Escape' || k === 'Esc') { close(); }
        else if (k === 'ArrowLeft' || k === 'Left') { prev(); }
        else if (k === 'ArrowRight' || k === 'Right') { next(); }
      });

      // 触摸滑动切换
      var tx = 0, ty = 0, tt = 0, tracking = false;
      on(figure, 'touchstart', function (e) {
        if (e.touches.length !== 1) { tracking = false; return; }
        tracking = true;
        tx = e.touches[0].clientX;
        ty = e.touches[0].clientY;
        tt = Date.now();
      }, { passive: true });
      on(figure, 'touchend', function (e) {
        if (!tracking) { return; }
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) { return; }
        var dx = t.clientX - tx, dy = t.clientY - ty, dt = Date.now() - tt;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 800) {
          if (dx < 0) { next(); } else { prev(); }
        }
      }, { passive: true });
    }

    return { init: init, open: open, close: close, isOpen: function () { return isOpen; } };
  })();

  /* ========================================================================
   * 相册（v5）：单人照「人像展」+ 合照「时间轴」+ 其他（隐藏章节）
   * ====================================================================== */
  var gallery = (function () {
    var groups = { solo: [], couple: [], other: [] };
    var inited = false;
    var CLUSTER_DAYS = 10;

    // 「先是你」人像展的锁 + 自动翻页：滑到展览顶部就锁住整页，11 张慢慢自己翻；
    // 翻到过的每一张都算数（自动翻、手动翻、直接跳到某张都算），翻到第 11 张（放完一轮）立刻解锁
    var EX_DWELL_MS = 4200;    // 自动翻页：每张停留多久
    var EX_SETTLE_MS = 160;    // 滚动停下多久算「停稳在某一张上」
    var ex = {
      el: null, hint: null, total: 0, cur: 0, seen: [], seenCount: 0,
      active: false, done: false, pausedByLb: false, autoTimer: 0, settleTimer: 0
    };

    function makePolaroid(item, extraClass) {
      var d = item.data;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'polaroid pending' + (extraClass ? ' ' + extraClass : '');
      btn.setAttribute('data-index', String(item.index));
      btn.setAttribute('aria-label', '查看大图' + (d.caption ? '：' + d.caption : ''));

      var ph = document.createElement('span');
      ph.className = 'polaroid-photo';
      if (d.w && d.h) { ph.style.aspectRatio = d.w + ' / ' + d.h; }

      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      if (d.w) { img.width = d.w; }
      if (d.h) { img.height = d.h; }
      img.draggable = false;

      function markLoaded() { ph.classList.add('loaded'); }
      on(img, 'load', markLoaded);
      on(img, 'error', markLoaded);
      img.src = d.file;
      if (img.complete && img.naturalWidth) { markLoaded(); }
      ph.appendChild(img);
      btn.appendChild(ph);

      if (d.caption || d.date) {
        var capEl = document.createElement('span');
        capEl.className = 'polaroid-cap';
        if (d.caption) {
          var t = document.createElement('span');
          t.className = 'polaroid-text';
          t.textContent = d.caption;
          capEl.appendChild(t);
        }
        if (d.date) {
          var dt = document.createElement('span');
          dt.className = 'polaroid-date';
          dt.textContent = formatDate(d.date);
          capEl.appendChild(dt);
        }
        btn.appendChild(capEl);
      }

      on(btn, 'click', function () { lightbox.open(item.index, btn); });
      return btn;
    }

    function makeExhibitSlide(item, n, total) {
      var d = item.data;
      var fig = document.createElement('figure');
      fig.className = 'exhibit-slide';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'exhibit-btn';
      btn.setAttribute('data-index', String(item.index));
      btn.setAttribute('aria-label', '查看大图' + (d.caption ? '：' + d.caption : ''));
      // 照片框按这张照片的长宽比留高度，配文就紧跟在照片下面（没有 w/h 的照片退回「占满剩余高度」）
      if (d.w && d.h) {
        btn.style.aspectRatio = d.w + ' / ' + d.h;
        btn.classList.add('has-ratio');
      }

      var ph = document.createElement('span');
      ph.className = 'exhibit-photo pending';

      var img = document.createElement('img');
      img.alt = '';
      img.loading = item.index === 0 ? 'eager' : 'lazy';
      img.decoding = 'async';
      if (d.w) { img.width = d.w; }
      if (d.h) { img.height = d.h; }
      img.draggable = false;
      function markLoaded() { ph.classList.add('loaded'); }
      on(img, 'load', markLoaded);
      on(img, 'error', markLoaded);
      img.src = d.file;
      if (img.complete && img.naturalWidth) { markLoaded(); }
      ph.appendChild(img);
      btn.appendChild(ph);
      on(btn, 'click', function () { lightbox.open(item.index, btn); });
      fig.appendChild(btn);

      var cap = document.createElement('figcaption');
      cap.className = 'exhibit-cap';
      if (d.caption) {
        var t = document.createElement('span');
        t.className = 'exhibit-text';
        t.textContent = d.caption;
        cap.appendChild(t);
      }
      if (d.date) {
        var dt = document.createElement('span');
        dt.className = 'exhibit-date';
        dt.textContent = formatDate(d.date);
        cap.appendChild(dt);
      }
      fig.appendChild(cap);

      var no = document.createElement('span');
      no.className = 'exhibit-no';
      no.setAttribute('aria-hidden', 'true');
      no.textContent = pad2(n) + ' / ' + pad2(total);
      fig.appendChild(no);
      return fig;
    }

    function observeExhibit(root) {
      var photos = $all('.exhibit-photo.pending', root);
      if (!photos.length) { return; }
      if (!('IntersectionObserver' in window)) {
        photos.forEach(function (ph) { ph.classList.add('in'); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { root: root, threshold: 0.2 });
      photos.forEach(function (ph) { io.observe(ph); });
    }

    function exHeight() { return (ex.el && ex.el.clientHeight) || window.innerHeight || 1; }
    function exIndexAt() {
      return clamp(Math.round(ex.el.scrollTop / exHeight()), 0, Math.max(0, ex.total - 1));
    }
    function exClearTimers() {
      clearTimeout(ex.autoTimer); clearTimeout(ex.settleTimer);
      ex.autoTimer = 0; ex.settleTimer = 0;
    }
    function exHint(show) {
      if (!ex.hint) { return; }
      if (show) {
        ex.hint.hidden = false;
        void ex.hint.offsetWidth;
        ex.hint.classList.add('show');
      } else {
        ex.hint.classList.remove('show');
        ex.hint.hidden = true;
      }
    }
    function exSchedule(delay) {
      clearTimeout(ex.autoTimer);
      if (!ex.active || ex.done) { return; }
      ex.autoTimer = setTimeout(exStep, delay || EX_DWELL_MS);
    }
    function exMarkSeen(i) {
      if (i < 0 || i >= ex.total || ex.seen[i]) { return; }
      ex.seen[i] = true;
      ex.seenCount++;
      // 记在 DOM 上：data-seen 是每张是否翻到过的 0/1 串，方便端到端检查核对
      ex.el.setAttribute('data-seen', ex.seen.map(function (s) { return s ? '1' : '0'; }).join(''));
    }
    // 从第 a 张翻到第 b 张：中间经过的每一张都算翻到过；11 张全翻到了（放完一轮）就解锁
    function exMarkBetween(a, b) {
      var lo = Math.min(a, b), hi = Math.max(a, b);
      for (var k = lo; k <= hi; k++) { exMarkSeen(k); }
      if (ex.seenCount >= ex.total) { exComplete(); }
    }
    // 翻到第 i 张（从 0 起）：相邻一张用平滑滚动；隔了好几张（绕回去补看）就直接跳，不一路滑过去
    function exGo(i, smooth) {
      var top = i * exHeight();
      if (Math.abs(ex.el.scrollTop - top) < 2) { exSettle(); return; }
      if (!smooth || reduceMotion) {
        ex.el.scrollTop = top;
        return;
      }
      try {
        ex.el.scrollTo({ top: top, behavior: 'smooth' });
      } catch (e) {
        ex.el.scrollTop = top;
      }
    }
    function exStep() {
      clearTimeout(ex.autoTimer);
      if (!ex.active || ex.done) { return; }
      // 灯箱开着、或标签页在后台时先不翻，等她回来
      if (lightbox.isOpen && lightbox.isOpen()) { ex.pausedByLb = true; exSchedule(400); return; }
      // 灯箱刚关：重新给一整段停留时间，不刚关上就翻走
      if (ex.pausedByLb) { ex.pausedByLb = false; exSchedule(EX_DWELL_MS); return; }
      if (document.hidden) { exSchedule(600); return; }
      var next = -1;
      if (ex.cur < ex.total - 1) {
        next = ex.cur + 1;
      } else {
        // 保底：停在最后一张时还有没翻到过的（正常流程到不了这里，翻到最后一张就已经在 exSettle 里解锁了）
        for (var i = 0; i < ex.total; i++) { if (!ex.seen[i]) { next = i; break; } }
        if (next === -1) { exComplete(); return; }
      }
      exGo(next, next === ex.cur + 1);
    }
    // 滚动停稳：记下翻到了第几张，翻到过的每一张都算数；翻到第 11 张就立刻解锁（手动翻的也算，不等自动播放）；
    // 还没翻到头就接着排下一次自动翻页
    function exSettle() {
      clearTimeout(ex.settleTimer);
      if (!ex.active || ex.done) { return; }
      var i = exIndexAt(), h = exHeight();
      if (Math.abs(ex.el.scrollTop - i * h) > Math.max(4, h * 0.2)) {
        ex.settleTimer = setTimeout(exSettle, 120);
        return;
      }
      var prev = ex.cur;
      ex.cur = i;
      exMarkBetween(prev, i);
      if (!ex.active || ex.done) { return; }
      exSchedule(EX_DWELL_MS);
    }
    // 手动翻（或自动翻的途中）：停稳之前不计时，也不自动翻 —— 手动翻完接着按新的位置计时
    function exOnScroll() {
      if (!ex.active || ex.done) { return; }
      ex.pausedByLb = false;
      clearTimeout(ex.autoTimer);
      clearTimeout(ex.settleTimer);
      ex.settleTimer = setTimeout(exSettle, EX_SETTLE_MS);
    }
    // 收起整屏覆盖层：人像展变回普通页面内容（没有内部滚动和吸附，也就不会再把翻页手势吃掉）
    function exToPageMode() {
      if (!ex.el || ex.el.classList.contains('done')) { return; }
      if (document.activeElement === ex.el) { try { ex.el.blur(); } catch (e) {} }
      ex.el.classList.remove('playing');
      ex.el.classList.add('done');
      ex.el.removeAttribute('tabindex');
      ex.el.scrollTop = 0;
    }
    // 覆盖层落回页面里：把页面滚到刚才看的那一张上，看起来就是原地留下，不会凭空跳一段
    function exScrollToSlide(i) {
      var slide = ex.el && ex.el.children[i];
      if (!slide) { return; }
      var r = slide.getBoundingClientRect();
      var v = window.innerHeight || document.documentElement.clientHeight || 1;
      var y = r.top + scrollY() + r.height / 2 - v / 2;
      window.scrollTo(0, Math.max(0, Math.round(y)));
    }
    function exComplete() {
      if (ex.done) { return; }
      var keep = ex.cur;
      ex.done = true;
      ex.active = false;
      exClearTimers();
      exHint(false);
      // 先变回页面内容（页面高度恢复），再解锁滚动，最后把页面对到那一张上
      exToPageMode();
      if (rhythm.unlockExhibit) { rhythm.unlockExhibit(); }
      exScrollToSlide(keep);
    }
    function stopExhibit() {
      ex.active = false;
      ex.done = true;
      exClearTimers();
      exHint(false);
      exToPageMode();
    }
    function startExhibit() {
      if (!ex.el || !ex.total || ex.active || ex.done) { return; }
      ex.active = true;
      ex.seen = [];
      for (var i = 0; i < ex.total; i++) { ex.seen.push(false); }
      ex.seenCount = 0;
      ex.pausedByLb = false;
      ex.el.setAttribute('data-seen', '');
      // 先铺开整屏覆盖层，再从第 1 张开始放（开演前她可能已经手动翻过几张）
      ex.el.classList.add('playing');
      ex.el.scrollTop = 0;
      ex.cur = exIndexAt();
      exHint(true);
      // 键盘（方向键 / 空格 / PageDown）也能翻：把焦点交给展览容器，rhythm 的按键拦截会让路
      try { ex.el.focus({ preventScroll: true }); } catch (e) { try { ex.el.focus(); } catch (e2) {} }
      exClearTimers();
      exSettle();
    }

    function dayMs(iso) {
      if (!iso) { return null; }
      var t = Date.parse(iso + 'T00:00:00');
      return isNaN(t) ? null : t;
    }
    function buildClusters(items) {
      var clusters = [];
      var cur = null;
      items.forEach(function (item) {
        var t = dayMs(item.data.date);
        var join = false;
        if (cur) {
          if (t !== null && cur.lastT !== null) {
            var gap = (t - cur.lastT) / 86400000;
            if (gap >= 0 && gap <= CLUSTER_DAYS) { join = true; }
          } else if (t === null && cur.lastT === null) {
            join = true;
          }
        }
        if (!join) {
          cur = { items: [], firstDate: item.data.date || '', lastDate: item.data.date || '', lastT: t };
          clusters.push(cur);
        }
        cur.items.push(item);
        if (t !== null) {
          if (!cur.firstDate) { cur.firstDate = item.data.date; }
          cur.lastDate = item.data.date;
          cur.lastT = t;
        }
      });
      // 相邻两簇如果标签一样（同一个月，比如 11 月 8 日那张和 11 月 26–27 日那两张都写「2026年11月」），
      // 就并成一簇：同一个月只出现一个节点（2026-12-22 用户要求把 11 月 8 日的「偷亲+n」放进 11 月节点）
      var merged = [];
      clusters.forEach(function (c) {
        var last = merged[merged.length - 1];
        var label = clusterLabel(c);
        if (last && label && clusterLabel(last) === label) {
          last.items = last.items.concat(c.items);
          last.lastDate = c.lastDate;
          last.lastT = c.lastT;
        } else {
          merged.push(c);
        }
      });
      return merged;
    }
    // 时间轴只写到「某年某月」，不显示具体日期
    function clusterLabel(c) {
      if (!c.firstDate) { return ''; }
      var a = c.firstDate, b = c.lastDate || c.firstDate;
      var ya = a.slice(0, 4), ma = parseInt(a.slice(5, 7), 10);
      var yb = b.slice(0, 4), mb = parseInt(b.slice(5, 7), 10);
      if (ya === yb && ma === mb) { return ya + '年' + ma + '月'; }
      if (ya === yb) { return ya + '年' + ma + '月 — ' + mb + '月'; }
      return ya + '年' + ma + '月 — ' + yb + '年' + mb + '月';
    }

    function renderTimeline(items, root) {
      root.innerHTML = '';
      var clusters = buildClusters(items);
      clusters.forEach(function (c) {
        var cl = document.createElement('div');
        cl.className = 'tl-cluster';
        var head = document.createElement('div');
        head.className = 'tl-head';
        var dot = document.createElement('span');
        dot.className = 'tl-dot';
        dot.setAttribute('aria-hidden', 'true');
        head.appendChild(dot);
        var range = document.createElement('span');
        range.className = 'tl-range';
        range.textContent = clusterLabel(c);
        head.appendChild(range);
        cl.appendChild(head);
        var cards = document.createElement('div');
        cards.className = 'tl-cards';
        c.items.forEach(function (item) { cards.appendChild(makePolaroid(item, 'tl-card')); });
        cl.appendChild(cards);
        root.appendChild(cl);
      });
      root.setAttribute('data-clusters', String(clusters.length));
    }

    function observeCards() {
      var cards = $all('.polaroid.pending');
      if (!cards.length) { return; }
      if (reduceMotion) {
        cards.forEach(function (c) { c.classList.remove('pending'); });
        return;
      }
      observeOnce(cards, { threshold: 0.06, rootMargin: '0px 0px -4% 0px' }, function (el) {
        el.classList.add('in');
        var cleaned = false;
        function clean() {
          if (cleaned) { return; }
          cleaned = true;
          el.classList.remove('pending', 'in');
          el.removeEventListener('transitionend', clean);
        }
        el.addEventListener('transitionend', clean);
        setTimeout(clean, 1500);
      });
    }

    function init() {
      if (inited) { return; }
      inited = true;
      var exhibitEl = $('#exhibitSolo');
      var timelineEl = $('#timelineCouple');
      var otherEl = $('#gridOther');
      var chSolo = $('#chapterSolo'), chCouple = $('#chapterCouple'), chOther = $('#chapterOther');

      PHOTOS.forEach(function (p, i) {
        var key = (p.cat === 'solo' || p.cat === 'couple') ? p.cat : 'other';
        groups[key].push({ data: p, index: i });
      });

      if (chSolo) { chSolo.hidden = !groups.solo.length; }
      if (chCouple) { chCouple.hidden = !groups.couple.length; }
      if (chOther) { chOther.hidden = !groups.other.length; }

      if (exhibitEl && groups.solo.length) {
        var total = groups.solo.length;
        groups.solo.forEach(function (item, k) {
          exhibitEl.appendChild(makeExhibitSlide(item, k + 1, total));
        });
        observeExhibit(exhibitEl);
        ex.el = exhibitEl;
        ex.hint = $('#exhibitHint');
        ex.total = total;
        // 用户要求「减少动态效果」时不播展览，直接按普通页面内容排版（不留整屏吸附容器挡着翻页）
        if (reduceMotion) { ex.done = true; exToPageMode(); }
        on(exhibitEl, 'scroll', exOnScroll, { passive: true });
        on(document, 'visibilitychange', function () {
          if (ex.active && !ex.done && !document.hidden) { exSettle(); }
        });
      }
      if (timelineEl && groups.couple.length) { renderTimeline(groups.couple, timelineEl); }
      if (otherEl && groups.other.length) {
        groups.other.forEach(function (item) { otherEl.appendChild(makePolaroid(item, 'other-card')); });
      }
      observeCards();

      onReduceChange(function (nowReduce) {
        if (nowReduce) {
          $all('.polaroid.pending').forEach(function (c) { c.classList.remove('pending', 'in'); });
          $all('.exhibit-photo.pending').forEach(function (p) { p.classList.add('in'); });
          stopExhibit();
        }
      });
    }

    return { init: init, startExhibit: startExhibit };
  })();

  /* ========================================================================
   * 终章 · 烟花 / 爱心 / 光点
   * ====================================================================== */
  function setupFinale() {
    var section = $('#scene-finale');
    var canvas = $('#fx');
    if (!section || !canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, DPR = 1;
    var particles = [], rockets = [];
    var rafId = 0, last = 0, running = false, visible = false;
    var launchTimer = 0, resizeTimer = 0;
    var COLORS = ['#ffd27a', '#ff9f6e', '#ff8fa3', '#ff6b6b', '#fff1c9', '#9fd8ff', '#c9a7ff'];
    var CAP = 820;

    function mxCap() { return W < 520 ? 460 : CAP; }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = section.clientWidth || window.innerWidth;
      H = section.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function mkParticle(x, y, vx, vy, color, decay, gravity, life, size) {
      return {
        x: x, y: y, vx: vx, vy: vy, color: color,
        decay: decay, g: gravity, life: life, max: life,
        size: size, flick: Math.random() * 6.28
      };
    }

    function explodeHeart(x, y, color, n, s, life, size) {
      for (var i = 0; i < n; i++) {
        var t = (i / n) * Math.PI * 2;
        var hx = 16 * Math.pow(Math.sin(t), 3);
        var hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        var sp = 0.92 + Math.random() * 0.16;
        particles.push(mkParticle(x, y, hx * s * sp, hy * s * sp, color, 0.14, 14, life + Math.random() * 0.25, size));
      }
    }

    function explode(x, y, color, type) {
      if (particles.length > mxCap()) { return; }
      var small = W < 520;
      var i, n, ang, sp, s, color2, m;

      if (type === 'heart') {
        explodeHeart(x, y, color, small ? 34 : 46, clamp(W / 130, 4.0, 7.5), 1.1, 1.8);
        return;
      }

      n = type === 'willow' ? (small ? 48 : 70) : (small ? 38 : 54);
      var base = rand(95, 165);
      for (i = 0; i < n; i++) {
        ang = Math.random() * Math.PI * 2;
        sp = type === 'willow' ? base * rand(0.5, 1.1) : base * rand(0.22, 1.05);
        particles.push(type === 'willow'
          ? mkParticle(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, color, 0.42, 82, 1.6 + Math.random() * 0.6, 2.4)
          : mkParticle(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, color, 0.16, 46, 0.85 + Math.random() * 0.5, 1.6));
      }
      color2 = pick(COLORS);
      m = Math.floor(n / 3);
      for (i = 0; i < m; i++) {
        ang = Math.random() * Math.PI * 2;
        sp = base * rand(0.2, 0.75);
        particles.push(mkParticle(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, color2, 0.16, 40, 0.7 + Math.random() * 0.4, 1.3));
      }
    }

    // v5 彩蛋：连点落款五下炸出的大爱心烟花
    function bigHeart() {
      if (!running) { return; }
      var small = W < 520;
      var cx = W * 0.5, cy = H * 0.3;
      explodeHeart(cx, cy, '#ff8fa3', small ? 72 : 96, clamp(W / 30, 12, 22), 1.35, 2.2);
      explodeHeart(cx, cy, '#ffd27a', small ? 36 : 48, clamp(W / 62, 6, 10.5), 0.95, 1.7);
      for (var i = 0; i < 20; i++) {
        var a = Math.random() * Math.PI * 2, sp = rand(40, 140);
        particles.push(mkParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pick(COLORS), 0.2, 30, 0.9 + Math.random() * 0.5, 1.6));
      }
    }

    function launch(tx, ty) {
      var sx = (tx === null || tx === undefined) ? W * rand(0.12, 0.88) : clamp(tx + rand(-30, 30), W * 0.08, W * 0.92);
      var sy = H + 10;
      var targetX = (tx === null || tx === undefined) ? sx + rand(-0.06, 0.06) * W : clamp(tx, W * 0.1, W * 0.9);
      var targetY = (ty === null || ty === undefined) ? H * rand(0.12, 0.4) : clamp(ty, H * 0.08, H * 0.62);
      var angle = Math.atan2(targetY - sy, targetX - sx);
      var speed = clamp(Math.abs(targetY - sy) / 0.72, 420, 780);
      var r = Math.random();
      // 每一朵烟花，只在这个晚上为她放
      var type = r < 0.2 ? 'heart' : (r < 0.5 ? 'willow' : 'ring');
      rockets.push({
        x: sx, y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        targetY: targetY,
        color: pick(COLORS),
        type: type
      });
    }

    function frame(now) {
      if (!running) { return; }
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      // 上升的烟花
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 140 * dt;
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.vx * 0.024, r.y - r.vy * 0.024);
        ctx.stroke();
        if (r.y <= r.targetY || r.vy >= -15) {
          explode(r.x, r.y, r.color, r.type);
          rockets.splice(i, 1);
        }
      }

      // 烟花粒子
      for (var j = particles.length - 1; j >= 0; j--) {
        var p = particles[j];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(j, 1); continue; }
        var k = Math.pow(p.decay, dt);
        p.vx *= k;
        p.vy *= k;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        var a = p.life / p.max;
        var tw = 0.65 + 0.35 * Math.sin(p.flick + now * 0.02);
        ctx.globalAlpha = Math.max(0, Math.min(1, a * tw));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * a), 0, 6.2832);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(frame);
    }

    function scheduleLaunch() {
      clearTimeout(launchTimer);
      if (!visible || reduceMotion) { return; }
      launchTimer = setTimeout(function () {
        if (!visible || reduceMotion) { return; }
        launch();
        if (Math.random() < 0.32) {
          setTimeout(function () { if (visible && !reduceMotion) { launch(); } }, 200 + Math.random() * 220);
        }
        scheduleLaunch();
      }, rand(760, 1500));
    }

    function start() {
      if (running || reduceMotion) { return; }
      resize();
      running = true;
      last = (window.performance && performance.now) ? performance.now() : Date.now();
      rafId = window.requestAnimationFrame(frame);
      launch(rand(W * 0.25, W * 0.75), H * rand(0.16, 0.3));
      scheduleLaunch();
    }
    function stop() {
      running = false;
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      clearTimeout(launchTimer);
      rockets.length = 0;
      particles.length = 0;
      ctx.clearRect(0, 0, W, H);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible && !document.hidden) { start(); } else { stop(); }
        });
      }, { threshold: 0.25 }).observe(section);
    }

    on(section, 'click', function (e) {
      if (!running || reduceMotion) { return; }
      if (e.target && e.target.closest && e.target.closest('button, a')) { return; }
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      if (y > 0 && y < H * 0.8) { launch(x, y); }
      else { launch(); }
    });

    // 彩蛋：连点落款「浪漫蘑菇头」五下
    var signEl = $('#finaleSign');
    var taps = 0, tapTimer = 0;
    function triggerHeartEgg() {
      section.classList.remove('heart-burst');
      void section.offsetWidth;
      section.classList.add('heart-burst');
      section.setAttribute('data-egg', 'heart');
      bigHeart();
      setTimeout(function () { if (running) { bigHeart(); } }, 420);
    }
    on(signEl, 'click', function () {
      taps++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () { taps = 0; }, 1400);
      if (taps >= 5) {
        taps = 0;
        clearTimeout(tapTimer);
        triggerHeartEgg();
      }
    });

    on(window, 'resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (running) { resize(); } }, 200);
    });
    on(document, 'visibilitychange', function () {
      if (document.hidden) { stop(); } else if (visible) { start(); }
    });
    onReduceChange(function (nowReduce) {
      if (nowReduce) { stop(); } else if (visible && !document.hidden) { start(); }
    });
  }

  /* ========================================================================
   * 回到开头
   * ====================================================================== */
  function setupBackTop() {
    var btn = $('#backTop');
    on(btn, 'click', function () { rhythm.scrollToY(0); });
  }

  /* ========================================================================
   * 进入故事
   * ====================================================================== */
  function initStory() {
    if (state.storyReady) { return; }
    state.storyReady = true;
    lightbox.init();
    setupReveal();
    setupInView();
    setupJournal();
    setupWorkShots();
    setupTree();
    setupLetter();
    gallery.init();
    setupFinale();
    setupBackTop();
    rhythm.init();
  }

  function showStory(opts) {
    opts = opts || {};
    state.unlocked = true;
    body.classList.remove('locked');
    var story = $('#story');
    if (story) { story.removeAttribute('aria-hidden'); }
    var gate = $('#gate');
    if (gate) {
      gate.setAttribute('aria-hidden', 'true');
      if (opts.instant) {
        gate.hidden = true;
      } else {
        gate.classList.add('opening');
        setTimeout(function () { gate.hidden = true; }, 950);
      }
    }
    window.scrollTo(0, 0);
    initStory();
    window.scrollTo(0, 0);
  }

  /* ========================================================================
   * 密码门
   * ====================================================================== */
  function setupGate() {
    var gate = $('#gate');
    var form = $('#gateForm');
    var input = $('#pw');
    var hint = $('#gateHint');
    if (!gate || !form || !input) { return; }
    var defaultHint = hint ? hint.textContent : '';
    var busy = false;
    var shakeTimer = 0;

    function clearError() {
      if (hint) {
        hint.textContent = defaultHint;
        hint.classList.remove('error');
      }
      input.removeAttribute('aria-invalid');
    }
    function fail(message) {
      if (hint) {
        hint.textContent = message;
        hint.classList.add('error');
      }
      input.setAttribute('aria-invalid', 'true');
      gate.classList.remove('shake');
      void gate.offsetWidth;
      gate.classList.add('shake');
      clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () { gate.classList.remove('shake'); }, 600);
      try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      if (input.value) { try { input.select(); } catch (e2) {} }
    }

    on(input, 'input', clearError);

    on(form, 'submit', function (e) {
      e.preventDefault();
      if (busy) { return; }
      var raw = input.value || '';
      if (!auth || !auth.normalizePassword(raw)) {
        fail('暗号还没输入哦。提示：我们 + 你的生日');
        return;
      }
      if (auth.verifyPassword(raw)) {
        busy = true;
        clearError();
        storeSet(STORAGE_KEY, '1');
        music.startFromGesture();   // 必须在用户点击的手势里调用
        showStory({ fromGesture: true });
      } else {
        fail('再想想？提示：我们 + 你的生日');
      }
    });
  }

  /* ========================================================================
   * 启动
   * ====================================================================== */
  function boot() {
    setupSnow();
    music.init();

    if (auth && storeGet(STORAGE_KEY) === '1') {
      showStory({ instant: true });
      setTimeout(function () { music.tryResumeOnLoad(); }, 350);
      return;
    }

    setupGate();
    var input = $('#pw');
    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    if (input && canHover) {
      setTimeout(function () {
        try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      }, 450);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
