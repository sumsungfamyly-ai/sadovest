// Загрузчик: запускается сразу после разметки заставки, до тяжёлых скриптов.
// 1. Плавно показывает заставку, только когда её картинки уже декодированы (без «проявления» по кускам).
// 2. Сразу запрашивает данные магазина — параллельно с загрузкой скрипта Telegram и app.js.
// 3. Показывает настоящий прогресс по этапам, предупреждает о медленной сети, даёт «Повторить» при ошибке.
(function () {
  'use strict';
  var splash = document.getElementById('splash');
  var t0 = (window.performance && performance.now()) || 0;
  var now = function () { return (window.performance && performance.now()) || Date.now(); };
  var reduce = false;
  try { reduce = localStorage.getItem('cs_anim') === '0' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* без настроек */ }

  // ───────── ранний запрос данных ─────────
  // initData лежит в адресе (#tgWebAppData=…) ещё до загрузки telegram-web-app.js — используем его сразу.
  var pre = { boot: null, counters: null };
  try {
    var hash = new URLSearchParams(location.hash.slice(1));
    var init = hash.get('tgWebAppData');
    var dev = new URLSearchParams(location.search).get('uid');
    var headers = { 'Content-Type': 'application/json' };
    if (init) headers['X-Init-Data'] = init; else if (dev) headers['X-Dev-User'] = dev;
    if (init || dev) {
      var get = function (p) {
        return fetch('/api' + p, { headers: headers, cache: 'no-store' })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); })
          .catch(function () { return null; });
      };
      pre.boot = get('/bootstrap');
      pre.counters = get('/counters');
    }
  } catch (e) { /* обычная загрузка из app.js */ }

  // ───────── прогресс ─────────
  // Этап → [доля, подпись]. Полоса плавно догоняет цель и «подползает» к следующей, чтобы не замирать.
  var STAGES = {
    start: [0.08, 'Подключаемся…'],
    art: [0.22, 'Подключаемся…'],
    app: [0.5, 'Загружаем магазин…'],
    data: [0.86, 'Готовим витрину…'],
    done: [1, 'Готово'],
  };
  var target = 0.08, shown = 0, label = STAGES.start[1], finished = false, failed = false, raf = 0, lastPct = -1;
  var $ = function (id) { return document.getElementById(id); };
  var fill = $('spFill'), pct = $('spPct'), txt = $('spTxt'), err = $('spErr');

  function paint() {
    var cap = finished ? 1 : Math.min(0.97, target + 0.08);
    var goal = shown < target ? target : cap;
    var speed = shown < target ? 0.14 : 0.006; // догоняем быстро, «ползём» медленно
    shown += (goal - shown) * speed;
    if (finished && shown > 0.995) shown = 1;
    if (fill) fill.style.transform = 'scaleX(' + shown.toFixed(4) + ')';
    var p = Math.round(shown * 100);
    if (pct && p !== lastPct) { pct.textContent = p + '%'; lastPct = p; if (splash) splash.setAttribute('aria-valuenow', String(p)); }
    if (!failed && (shown < 1 || !finished)) raf = requestAnimationFrame(paint);
  }
  function step(name) {
    var s = STAGES[name]; if (!s || failed) return;
    if (s[0] > target) target = s[0];
    if (s[1] !== label) { label = s[1]; setText(label); }
  }
  function setText(t) {
    if (!txt) return;
    if (reduce) { txt.textContent = t; return; }
    txt.classList.add('swap');
    setTimeout(function () { txt.textContent = t; txt.classList.remove('swap'); }, 160);
  }

  // ───────── снег на заставке (два слоя — дальний и ближний) ─────────
  if (splash && !reduce) {
    var lite = document.documentElement.classList.contains('lite');
    ['back', 'front'].forEach(function (layer) {
      var box = document.createElement('div');
      box.className = 'sp-snow ' + layer;
      var n = layer === 'back' ? (lite ? 14 : 26) : (lite ? 5 : 12);
      for (var i = 0; i < n; i++) {
        var f = document.createElement('i');
        var size = layer === 'back' ? 1.5 + Math.random() * 3 : 4 + Math.random() * 7;
        f.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + size + 'px;height:' + size + 'px;'
          + 'animation-duration:' + ((layer === 'back' ? 7 : 5) + Math.random() * 6) + 's;animation-delay:' + (-Math.random() * 12) + 's;'
          + '--dx:' + ((Math.random() - 0.5) * 60) + 'px;opacity:' + (layer === 'back' ? 0.35 + Math.random() * 0.4 : 0.5);
        box.appendChild(f);
      }
      if (layer === 'back') splash.insertBefore(box, splash.firstChild); else splash.appendChild(box);
    });
  }

  // ───────── появление заставки ─────────
  function reveal() { if (splash) splash.classList.add('ready'); step('art'); }
  if (splash) {
    var imgs = Array.prototype.slice.call(splash.querySelectorAll('img'));
    var wait = imgs.map(function (im) {
      if (im.decode) return im.decode().catch(function () {});
      if (im.complete) return Promise.resolve();
      return new Promise(function (ok) { im.onload = im.onerror = ok; });
    });
    var revealed = false;
    var go = function () { if (!revealed) { revealed = true; reveal(); } };
    Promise.all(wait).then(go);
    setTimeout(go, 1200); // картинки грузятся долго — показываем без них, они проявятся сами
  }

  // медленная сеть и офлайн
  var slowTimer = setTimeout(function () { if (!finished && !failed) setText(navigator.onLine === false ? 'Нет подключения к интернету…' : 'Медленное соединение — ещё чуть-чуть…'); }, 7000);
  window.addEventListener('offline', function () { if (!finished) setText('Нет подключения к интернету…'); });

  function done(onExit, opts) {
    if (finished || !splash) { if (onExit) onExit(); return; }
    finished = true; failed = false; step('done'); clearTimeout(slowTimer);
    if (err) err.hidden = true;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(paint);
    // минимальное время показа: чтобы заставка не «мигала» на быстрой сети
    var min = (opts && opts.fast) ? 500 : 1100;
    var delay = Math.max(reduce ? 0 : 320, min - (now() - t0));
    setTimeout(function () {
      splash.classList.add('out');
      document.documentElement.classList.add('booted');
      if (onExit) try { onExit(); } catch (e) { /* не мешаем запуску */ }
      setTimeout(function () { cancelAnimationFrame(raf); if (splash.parentNode) splash.parentNode.removeChild(splash); }, 750);
    }, delay);
  }

  function fail(message, retry) {
    if (finished || !splash) return false;
    failed = true; clearTimeout(slowTimer);
    splash.classList.add('ready', 'failed');
    if (!err) return true;
    err.hidden = false;
    var m = err.querySelector('.sp-err-t'), b = err.querySelector('button');
    if (m) m.textContent = message || 'Не удалось загрузить магазин';
    if (b) {
      b.hidden = !retry;
      b.onclick = function () {
        err.hidden = true; failed = false; splash.classList.remove('failed');
        setText('Пробуем ещё раз…'); cancelAnimationFrame(raf); raf = requestAnimationFrame(paint);
        retry();
      };
    }
    return true;
  }

  raf = requestAnimationFrame(paint);
  window.__boot = { step: step, done: done, fail: fail, pre: pre };
})();
