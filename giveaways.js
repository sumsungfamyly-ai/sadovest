'use strict';
/**
 * Розыгрыши в Telegram-каналах.
 *
 * Пост с кнопкой «Участвовать» публикуется ботом в выбранных каналах. Нажатие кнопки записывает человека
 * в участники (с проверкой подписки, если она включена). Владелец видит всех участников и шансы,
 * может менять шанс каждого от 0 до 100, подводит итоги, и бот публикует победителей.
 *
 * Шанс участника:
 *   0%   — не может выиграть;
 *   100% — побеждает гарантированно (если таких больше, чем мест, — случайно среди них);
 *   1–99 — «вес»: у кого больше, тот выигрывает чаще. Реальная вероятность победы считается
 *          с учётом всех участников и числа призовых мест и показывается в панели.
 *
 * Участники хранятся отдельно от основной базы: локально — data/giveaways/<id>.json,
 * на Vercel — хэш Redis (одна запись на участника, запись атомарная, база не раздувается).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BTN_STYLES = ['', 'primary', 'success', 'danger'];
const MSG_KEYS = ['joined', 'already', 'notSub', 'closed', 'cancelled'];
const DEFAULTS = {
  title: '',
  text: '',
  photo: '',
  button: '🎁 Участвовать ({count})',
  buttonStyle: 'primary',
  buttonDone: '🏁 Итоги подведены',
  winners: 1,
  chanceDefault: 50,
  endsAt: 0,
  publishTo: [],
  requireSub: [],
  recheck: true,
  msgs: {
    joined: '✅ Вы участвуете! Удачи 🍀',
    already: 'Вы уже участвуете 👌 Итоги объявим в канале.',
    notSub: '❗ Чтобы участвовать, подпишитесь на {channels} и нажмите кнопку ещё раз.',
    closed: 'Этот розыгрыш уже завершён.',
    cancelled: 'Розыгрыш отменён.',
  },
  resultText: '🎉 Итоги розыгрыша «{title}»\n\nПобедители:\n{winners}\n\nПоздравляем! Мы свяжемся с победителями.',
  resultsEdit: true,
  resultsPost: true,
  winnerDm: '🎉 Поздравляем! Вы победили в розыгрыше «{title}». Мы скоро свяжемся с вами.',
};
const DEV_NAMES = ['Алексей', 'Мария', 'Иван', 'Ольга', 'Дмитрий', 'Анна', 'Сергей', 'Екатерина', 'Никита', 'Софья', 'Артём', 'Полина', 'Максим', 'Дарья', 'Кирилл', 'Алина'];

module.exports = function createGiveaways(ctx) {
  const { tgCall, redis, USE_REDIS, REDIS_KEY, DATA_FILE, DEV, hx, bad, text, save, notify, B } = ctx;
  const db = () => ctx.db();
  const list = () => (db().giveaways ||= []);
  const channels = () => (db().channels ||= []);
  const find = (id) => list().find((g) => g.id === Number(id));
  const hasBot = () => Boolean(ctx.hasBot());

  // ───────── хранилище участников ─────────
  // Запись участника: { id, n: имя, u: username, t: время, c: шанс или null (= базовый шанс розыгрыша) }
  const DIR = path.join(path.dirname(DATA_FILE), 'giveaways');
  const key = (gid) => `${REDIS_KEY}:gw:${gid}`;
  const local = new Map();
  const file = (gid) => path.join(DIR, `${Number(gid)}.json`);
  function loc(gid) {
    if (!local.has(gid)) {
      const m = new Map();
      try { for (const r of JSON.parse(fs.readFileSync(file(gid), 'utf8'))) m.set(r.id, r); } catch (_) { /* участников ещё нет */ }
      local.set(gid, m);
    }
    return local.get(gid);
  }
  function locSave(gid) {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = file(gid) + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify([...loc(gid).values()]));
    fs.renameSync(tmp, file(gid));
  }
  const parse = (s) => { try { return JSON.parse(s); } catch (_) { return null; } };
  const store = {
    async add(gid, rec) {
      if (USE_REDIS) return Number(await redis(['HSETNX', key(gid), String(rec.id), JSON.stringify(rec)])) === 1;
      const m = loc(gid); if (m.has(rec.id)) return false;
      m.set(rec.id, rec); locSave(gid); return true;
    },
    async get(gid, uid) {
      if (USE_REDIS) { const v = await redis(['HGET', key(gid), String(uid)]); return v ? parse(v) : null; }
      return loc(gid).get(Number(uid)) || null;
    },
    async has(gid, uid) {
      if (USE_REDIS) return Number(await redis(['HEXISTS', key(gid), String(uid)])) === 1;
      return loc(gid).has(Number(uid));
    },
    async putMany(gid, recs) {
      if (!recs.length) return;
      if (USE_REDIS) {
        for (let i = 0; i < recs.length; i += 400) {
          const args = []; for (const r of recs.slice(i, i + 400)) args.push(String(r.id), JSON.stringify(r));
          await redis(['HSET', key(gid), ...args]);
        }
        return;
      }
      const m = loc(gid); for (const r of recs) m.set(r.id, r); locSave(gid);
    },
    async del(gid, uid) {
      if (USE_REDIS) return redis(['HDEL', key(gid), String(uid)]);
      loc(gid).delete(Number(uid)); locSave(gid);
    },
    async all(gid) {
      if (USE_REDIS) {
        const flat = (await redis(['HGETALL', key(gid)])) || [];
        const out = [];
        if (Array.isArray(flat)) { for (let i = 1; i < flat.length; i += 2) { const r = parse(flat[i]); if (r) out.push(r); } }
        else for (const v of Object.values(flat)) { const r = parse(v); if (r) out.push(r); }
        return out;
      }
      return [...loc(gid).values()];
    },
    async count(gid) {
      if (USE_REDIS) return Number(await redis(['HLEN', key(gid)])) || 0;
      return loc(gid).size;
    },
    async drop(gid) {
      if (USE_REDIS) return redis(['DEL', key(gid)]);
      local.delete(gid); try { fs.unlinkSync(file(gid)); } catch (_) { /* уже удалено */ }
    },
  };

  // ───────── шансы ─────────
  const clampChance = (v) => { if (v === null || v === '' || v === undefined) return null; const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null; };
  const eff = (p, g) => (p.c === null || p.c === undefined ? g.chanceDefault : p.c);
  const rnd = () => crypto.randomInt(1, 2 ** 47) / 2 ** 47; // (0, 1), криптостойкий

  // первые k элементов idx — с наибольшими ключами (quickselect)
  function selectTop(idx, keys, k) {
    let lo = 0, hi = idx.length - 1;
    while (lo < hi) {
      const pivot = keys[idx[(lo + hi) >> 1]];
      let i = lo, j = hi;
      while (i <= j) {
        while (keys[idx[i]] > pivot) i++;
        while (keys[idx[j]] < pivot) j--;
        if (i <= j) { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; i++; j--; }
      }
      if (k - 1 <= j) hi = j; else if (k - 1 >= i) lo = i; else break;
    }
  }

  // Реальная вероятность победы каждого участника: Map(id → 0..1)
  function odds(parts, g) {
    const out = new Map(), k = g.winners;
    parts.forEach((p) => out.set(p.id, 0));
    const w = parts.map((p) => eff(p, g));
    const G = [], R = [];
    w.forEach((x, i) => { if (x >= 100) G.push(i); else if (x > 0) R.push(i); });
    if (!parts.length) return out;
    if (G.length >= k) { G.forEach((i) => out.set(parts[i].id, k / G.length)); return out; }
    G.forEach((i) => out.set(parts[i].id, 1));
    const slots = k - G.length;
    if (R.length <= slots) { R.forEach((i) => out.set(parts[i].id, 1)); return out; }
    const W = R.reduce((a, i) => a + w[i], 0);
    if (slots === 1) { R.forEach((i) => out.set(parts[i].id, w[i] / W)); return out; }
    if (R.every((i) => w[i] === w[R[0]])) { R.forEach((i) => out.set(parts[i].id, slots / R.length)); return out; }
    // несколько призовых мест и разные шансы: точная формула громоздкая, считаем моделированием
    const m = R.length, ww = Float64Array.from(R, (i) => w[i]), keys = new Float64Array(m), idx = new Int32Array(m), hits = new Float64Array(m);
    const iters = Math.max(300, Math.min(4000, Math.floor(3e6 / m)));
    for (let t = 0; t < iters; t++) {
      for (let j = 0; j < m; j++) { keys[j] = Math.log(Math.random() || 1e-12) / ww[j]; idx[j] = j; }
      selectTop(idx, keys, slots);
      for (let j = 0; j < slots; j++) hits[idx[j]] += 1;
    }
    R.forEach((i, j) => out.set(parts[i].id, hits[j] / iters));
    return out;
  }
  const oddsCache = new Map();
  function oddsCached(parts, g) {
    const sig = `${parts.length}|${g.winners}|${g.chanceDefault}|${g.oddsVer || 0}|${parts.reduce((a, p) => (a + (p.id % 1e6)) % 1e12, 0)}`;
    const c = oddsCache.get(g.id);
    if (c && c.sig === sig) return c.od;
    const od = odds(parts, g);
    oddsCache.set(g.id, { sig, od });
    return od;
  }

  // Порядок выбора победителей: сначала «100%» (в случайном порядке), затем взвешенная жеребьёвка
  // (метод Эфраимидиса — Спиракиса: ключ = ln(u) / вес, больше ключ — выше место).
  function rank(parts, g, exclude) {
    const G = [], R = [];
    for (const p of parts) {
      if (exclude.has(p.id)) continue;
      const c = eff(p, g);
      if (c >= 100) G.push(p); else if (c > 0) R.push({ p, k: Math.log(rnd()) / c });
    }
    for (let i = G.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [G[i], G[j]] = [G[j], G[i]]; }
    R.sort((a, b) => b.k - a.k);
    return [...G, ...R.map((x) => x.p)];
  }

  // ───────── каналы и подписка ─────────
  let botId = 0;
  async function getBotId() {
    if (botId) return botId;
    const r = await tgCall('getMe', {});
    if (r && r.ok) botId = r.result.id;
    return botId;
  }
  const chById = (id) => channels().find((c) => c.id === Number(id));
  const chLabel = (id) => { const c = chById(id); return c ? (c.username ? '@' + c.username : `«${c.title}»`) : String(id); };
  const chUrl = (c) => (c && c.username ? `https://t.me/${c.username}` : '');

  async function channelInfo(ref) {
    let r = String(ref || '').trim().replace(/^https?:\/\/t\.me\//i, '').replace(/\/.*$/, '');
    if (!r) throw bad('Впишите @username канала или его ID');
    if (/^-?\d+$/.test(r)) r = Number(r);
    else { r = '@' + r.replace(/^@/, ''); if (!/^@[A-Za-z0-9_]{4,32}$/.test(r)) throw bad('Некорректный @username'); }
    if (!hasBot()) throw bad('Подключение каналов работает только с настроенным BOT_TOKEN');
    const res = await tgCall('getChat', { chat_id: r });
    if (!res || !res.ok) throw bad('Канал не найден. Сначала добавьте бота в канал администратором');
    const c = res.result;
    if (!['channel', 'supergroup', 'group'].includes(c.type)) throw bad('Это не канал и не группа');
    const me = await getBotId();
    const m = me ? await tgCall('getChatMember', { chat_id: c.id, user_id: me }) : null;
    const st = m && m.ok ? m.result : null;
    const isAdm = Boolean(st && ['administrator', 'creator'].includes(st.status));
    const canPost = Boolean(st && (st.status === 'creator' || (st.status === 'administrator' && (c.type !== 'channel' || st.can_post_messages))));
    return { id: c.id, title: c.title || c.username || String(c.id), username: c.username || '', type: c.type, canPost, canCheck: isAdm, left: false, updatedAt: Date.now() };
  }
  function upsertChannel(info) {
    const ex = chById(info.id);
    if (ex) Object.assign(ex, info); else channels().push({ ...info, addedAt: Date.now() });
    save();
    return chById(info.id);
  }
  // Бота добавили в канал (или убрали): подключаем канал сам, если это сделал владелец
  function onMyChatMember(u, isOwner) {
    const c = u && u.chat;
    if (!c || !['channel', 'supergroup', 'group'].includes(c.type)) return;
    const st = u.new_chat_member || {};
    const known = chById(c.id);
    if (['administrator', 'creator'].includes(st.status)) {
      if (!known && !(u.from && isOwner(u.from.id))) return; // чужие каналы не подключаем
      upsertChannel({
        id: c.id, title: c.title || c.username || String(c.id), username: c.username || '', type: c.type,
        canPost: st.status === 'creator' || c.type !== 'channel' || Boolean(st.can_post_messages), canCheck: true, left: false, updatedAt: Date.now(),
      });
      if (!known) notify(`📢 Канал «${c.title || c.username}» подключён для розыгрышей.`);
    } else if (known) {
      Object.assign(known, { canPost: false, canCheck: false, left: ['left', 'kicked'].includes(st.status), updatedAt: Date.now() });
      save();
      notify(`⚠️ Бот больше не администратор в «${known.title}» — розыгрыши там работать не будут.`);
    }
  }
  async function isMember(chatId, uid) {
    const r = await tgCall('getChatMember', { chat_id: chatId, user_id: uid });
    if (!r || !r.ok) return null; // не смогли проверить (нет прав / режим разработки) — не блокируем
    const s = r.result;
    return ['creator', 'administrator', 'member'].includes(s.status) || (s.status === 'restricted' && Boolean(s.is_member));
  }
  async function missingSubs(g, uid) {
    const miss = [];
    for (const id of g.requireSub) if ((await isMember(id, uid)) === false) miss.push(id);
    return miss;
  }

  // ───────── тексты и разметка поста ─────────
  const fmtEnd = (ts) => new Date(ts).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
  const winnersPlain = (g) => (g.result || []).map((w, i) => `${i + 1}. ${w.name}${w.username ? ' @' + w.username : ''}`).join('\n') || '—';
  const winnersHtml = (g) => (g.result || []).map((w, i) => `${i + 1}. ${w.username ? '@' + hx(w.username) : `<a href="tg://user?id=${Number(w.id)}">${hx(w.name || 'Участник')}</a>`}`).join('\n') || '—';
  // Подстановки: {title} {count} {end} {winners} {places} {channels}
  function fill(str, g, count, html, subs) {
    const e = html ? hx : (s) => String(s ?? '');
    const vals = {
      title: e(g.title),
      count: count === null || count === undefined ? '' : String(count),
      end: e(g.endsAt ? fmtEnd(g.endsAt) : 'по решению организатора'),
      winners: html ? winnersHtml(g) : winnersPlain(g),
      places: String(g.winners),
      channels: e((subs || g.requireSub).map(chLabel).join(', ') || 'канал'),
    };
    return e(str).replace(/\{(title|count|end|winners|places|channels)\}/g, (_, k) => vals[k]);
  }
  const cutText = (s, n) => (s.length <= n ? s : s.slice(0, Math.max(0, n - 1)).replace(/&[a-z#0-9]*$/i, '').replace(/<[^>]*$/, '') + '…');
  function postText(g, count, kind) {
    const limit = kind === 'photo' ? 1024 : 4096;
    const body = fill(g.text, g, count, true);
    let tail = '';
    if (g.status === 'finished' && g.resultsEdit) tail = '\n\n' + fill(g.resultText, g, count, true);
    if (g.status === 'cancelled') tail = '\n\n<b>' + hx(g.msgs.cancelled || DEFAULTS.msgs.cancelled) + '</b>';
    if (body.length + tail.length > limit && g.status === 'finished') tail = '\n\n<b>🏁 Итоги подведены</b>' + (g.resultsPost ? ' — победители в сообщении ниже.' : '');
    return cutText(body, limit - tail.length) + tail;
  }
  function markup(g, count) {
    if (g.status === 'active') {
      return { inline_keyboard: [[{ text: fill(g.button, g, count, false).slice(0, 64) || 'Участвовать', callback_data: `gw:${g.id}`, ...(g.buttonStyle ? { style: g.buttonStyle } : {}) }]] };
    }
    if (g.status === 'finished' && g.buttonDone) return { inline_keyboard: [[{ text: fill(g.buttonDone, g, count, false).slice(0, 64), callback_data: `gw:${g.id}` }]] };
    return { inline_keyboard: [] };
  }
  const photoUrl = (g) => `${ctx.publicBase()}api/img/${g.photo}`;
  function tgErr(r) {
    const d = (r && r.description) || 'нет ответа от Telegram';
    if (/chat not found/i.test(d)) return 'бот не добавлен в канал';
    if (/not enough rights|have no rights|CHAT_ADMIN_REQUIRED|need administrator/i.test(d)) return 'у бота нет права публиковать';
    if (/wrong file|failed to get http url|wrong type of the web page/i.test(d)) return 'Telegram не смог загрузить фото (нужен публичный https-адрес сервера)';
    if (/message to edit not found|message can't be edited/i.test(d)) return 'пост удалён или его нельзя изменить';
    return d;
  }

  // ───────── публикация и обновление постов ─────────
  async function publish(g) {
    if (g.status === 'finished' || g.status === 'cancelled') throw bad('Розыгрыш уже завершён');
    if (!hasBot()) { // режим разработки: без Telegram, только запуск
      g.status = 'active'; g.startedAt ||= Date.now(); g.updatedAt = Date.now(); save();
      return { sent: 0, errors: [], dev: true };
    }
    if (!g.publishTo.length) throw bad('Выберите хотя бы один канал для публикации');
    if (g.photo && !ctx.publicBase()) throw bad('Не удалось определить адрес сервера для фото. Задайте переменную APP_URL');
    const prev = g.status, count = await store.count(g.id), errors = [];
    g.status = 'active';
    let sent = 0;
    for (const chatId of g.publishTo) {
      if (g.posts.some((p) => p.chatId === chatId)) continue;
      const kind = g.photo ? 'photo' : 'text';
      const base = { chat_id: chatId, parse_mode: 'HTML', reply_markup: markup(g, count) };
      const r = kind === 'photo'
        ? await tgCall('sendPhoto', { ...base, photo: photoUrl(g), caption: postText(g, count, 'photo') })
        : await tgCall('sendMessage', { ...base, text: postText(g, count, 'text'), link_preview_options: { is_disabled: true } });
      if (r && r.ok) { g.posts.push({ chatId, messageId: r.result.message_id, kind, photo: g.photo || '' }); sent++; }
      else errors.push(`${chLabel(chatId)}: ${tgErr(r)}`);
    }
    if (!g.posts.length) { g.status = prev; save(); throw bad('Не удалось опубликовать — ' + errors.join('; ')); }
    g.startedAt ||= Date.now(); g.updatedAt = Date.now(); g.shown = count;
    save();
    return { sent, errors };
  }

  async function sync(g, { markupOnly = false } = {}) {
    const count = await store.count(g.id), errors = [], notes = new Set();
    for (const p of g.posts) {
      const rm = markup(g, count), at = { chat_id: p.chatId, message_id: p.messageId };
      let r;
      if (markupOnly) r = await tgCall('editMessageReplyMarkup', { ...at, reply_markup: rm });
      else if (p.kind === 'photo') {
        if (g.photo && g.photo !== p.photo && ctx.publicBase()) {
          r = await tgCall('editMessageMedia', { ...at, media: { type: 'photo', media: photoUrl(g), caption: postText(g, count, 'photo'), parse_mode: 'HTML' }, reply_markup: rm });
          if (r && r.ok) p.photo = g.photo;
        } else r = await tgCall('editMessageCaption', { ...at, caption: postText(g, count, 'photo'), parse_mode: 'HTML', reply_markup: rm });
        if (!g.photo) notes.add('Убрать фото из уже опубликованного поста Telegram не позволяет — оно останется.');
      } else {
        r = await tgCall('editMessageText', { ...at, text: postText(g, count, 'text'), parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: rm });
        if (g.photo) notes.add('К уже опубликованному тексту фото добавить нельзя — оно будет в новых публикациях.');
      }
      if (!(r && (r.ok || /not modified/i.test(r.description || '')))) errors.push(`${chLabel(p.chatId)}: ${tgErr(r)}`);
    }
    g.shown = count; save();
    return { errors, notes: [...notes] };
  }

  // Счётчик на кнопке: обновляем не чаще раза в 4 секунды, чтобы не упереться в лимиты Telegram
  const bumpAt = new Map(), bumpTimer = new Map();
  async function bump(g) {
    if (!g.posts.length || g.status !== 'active' || !hasBot()) return;
    const needText = /\{count\}/.test(g.text), needBtn = /\{count\}/.test(g.button);
    if (!needText && !needBtn) return;
    if (USE_REDIS) {
      const ok = await redis(['SET', `${REDIS_KEY}:gwb:${g.id}`, '1', 'NX', 'EX', '4']).catch(() => null);
      if (ok !== 'OK') return;
    } else {
      const last = bumpAt.get(g.id) || 0;
      if (Date.now() - last < 4000) { // локально досылаем последнее значение чуть позже
        if (!bumpTimer.has(g.id)) bumpTimer.set(g.id, setTimeout(() => { bumpTimer.delete(g.id); const x = find(g.id); if (x) bump(x).catch(() => {}); }, 4200 - (Date.now() - last)));
        return;
      }
      bumpAt.set(g.id, Date.now());
    }
    await sync(g, { markupOnly: !needText });
  }

  // ───────── итоги ─────────
  async function pickWinners(g, parts, exclude, need) {
    const order = rank(parts, g, exclude), out = [];
    let checks = 0;
    for (const p of order) {
      if (out.length >= need) break;
      if (g.recheck && g.requireSub.length && hasBot() && checks < 60) { checks++; if ((await missingSubs(g, p.id)).length) continue; }
      out.push({ id: p.id, name: p.n, username: p.u || '' });
    }
    return out;
  }
  async function postResults(g) {
    if (!hasBot()) return;
    const msg = cutText(fill(g.resultText, g, g.total, true), 4096);
    for (const p of g.posts) {
      if (p.resultId) { await tgCall('editMessageText', { chat_id: p.chatId, message_id: p.resultId, text: msg, parse_mode: 'HTML', link_preview_options: { is_disabled: true } }); continue; }
      const r = await tgCall('sendMessage', { chat_id: p.chatId, text: msg, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_parameters: { message_id: p.messageId, allow_sending_without_reply: true } });
      if (r && r.ok) p.resultId = r.result.message_id;
    }
    save();
  }
  async function dmWinners(g, ws) {
    if (!g.winnerDm || !hasBot()) return;
    for (const w of ws) {
      const r = await tgCall('sendMessage', { chat_id: w.id, text: fill(g.winnerDm, g, g.total, false).slice(0, 4000) });
      w.dm = Boolean(r && r.ok); // false — человек ни разу не запускал бота
    }
    save();
  }
  async function finish(g) {
    if (g.status === 'draft') throw bad('Сначала запустите розыгрыш');
    if (g.status !== 'active') throw bad('Розыгрыш уже завершён');
    if (g.finishing && Date.now() - g.finishing < 60000) throw bad('Итоги уже подводятся');
    g.finishing = Date.now();
    try {
      const parts = await store.all(g.id);
      const winners = await pickWinners(g, parts, new Set(), g.winners);
      Object.assign(g, { result: winners, status: 'finished', finishedAt: Date.now(), total: parts.length, updatedAt: Date.now() });
      delete g.finishing;
      save();
      const r = await sync(g);
      if (g.resultsPost) await postResults(g);
      await dmWinners(g, winners);
      notify(`🏁 Итоги розыгрыша «${g.title}»\nУчастников: ${parts.length}\n\nПобедители:\n${winnersPlain(g)}`);
      return { winners, ...r };
    } finally { delete g.finishing; }
  }
  async function reroll(g, uid) {
    if (g.status !== 'finished') throw bad('Итоги ещё не подведены');
    const i = (g.result || []).findIndex((w) => w.id === Number(uid));
    if (i < 0) throw bad('Этого человека нет среди победителей');
    const parts = await store.all(g.id);
    (g.rerolled ||= []).push(Number(uid));
    const ex = new Set([...g.result.map((w) => w.id), ...g.rerolled]);
    const [nw] = await pickWinners(g, parts, ex, 1);
    if (!nw) { g.rerolled.pop(); throw bad('Больше некого выбрать: все подходящие участники уже были победителями'); }
    g.result.splice(i, 1, nw); g.updatedAt = Date.now(); save();
    const r = await sync(g);
    if (g.resultsPost) await postResults(g);
    await dmWinners(g, [nw]);
    return { winner: nw, ...r };
  }
  async function cancel(g) {
    if (g.status === 'finished' || g.status === 'cancelled') throw bad('Розыгрыш уже завершён');
    g.status = 'cancelled'; g.updatedAt = Date.now(); save();
    return sync(g);
  }
  async function remove(g, withPosts) {
    if (withPosts && hasBot()) for (const p of g.posts) {
      await tgCall('deleteMessage', { chat_id: p.chatId, message_id: p.messageId });
      if (p.resultId) await tgCall('deleteMessage', { chat_id: p.chatId, message_id: p.resultId });
    }
    await store.drop(g.id);
    if (g.photo && ctx.imgDel) await ctx.imgDel(g.photo);
    db().giveaways = list().filter((x) => x !== g);
    save();
  }

  // Автоматическое завершение по времени. На Vercel нет фоновых задач, поэтому проверка идёт
  // при любом запросе к серверу и при нажатии кнопки; локально — ещё и по таймеру.
  async function tick() {
    const now = Date.now();
    for (const g of list()) {
      if (g.status === 'active' && g.endsAt && now >= g.endsAt && !g.finishing) {
        try { await finish(g); } catch (e) { console.error('Розыгрыш: автозавершение', e.message); }
      }
    }
  }

  // ───────── нажатие «Участвовать» ─────────
  async function onJoin(q, gid) {
    const g = find(gid);
    const ans = (t) => tgCall('answerCallbackQuery', { callback_query_id: q.id, text: String(t || '').slice(0, 200), show_alert: Boolean(t) });
    const u = q.from;
    if (!g) return ans('Розыгрыш не найден.');
    if (!u || u.is_bot) return ans('');
    if (g.status === 'active' && g.endsAt && Date.now() >= g.endsAt) {
      await ans(fill(g.msgs.closed, g, null, false));
      try { await finish(g); } catch (_) { /* уже подводятся */ }
      return;
    }
    if (g.status === 'cancelled') return ans(fill(g.msgs.cancelled, g, null, false));
    if (g.status !== 'active') return ans(fill(g.msgs.closed, g, null, false));
    if (ctx.isBanned(u.id)) return ans('Участие недоступно.');
    if (await store.has(g.id, u.id)) return ans(fill(g.msgs.already, g, null, false));
    if (g.requireSub.length) {
      const miss = await missingSubs(g, u.id);
      if (miss.length) return ans(fill(g.msgs.notSub, g, null, false, miss));
    }
    const name = [u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 64) || 'Без имени';
    const added = await store.add(g.id, { id: u.id, n: name, u: u.username || '', t: Date.now(), c: null });
    const msg = added ? g.msgs.joined : g.msgs.already;
    await ans(fill(msg, g, /\{count\}/.test(msg) ? await store.count(g.id) : null, false));
    if (added) await bump(g);
  }

  // ───────── проверка полей ─────────
  function parseGw(b, prev) {
    const v = JSON.parse(JSON.stringify({ ...DEFAULTS, ...(prev || {}) }));
    v.msgs = { ...DEFAULTS.msgs, ...((prev && prev.msgs) || {}) };
    if (b.title !== undefined) v.title = text(b.title, 80);
    if (!v.title) throw bad('Назовите розыгрыш');
    if (b.photo !== undefined) v.photo = /^[a-f0-9]{16}$/.test(String(b.photo || '')) ? b.photo : '';
    if (b.text !== undefined) v.text = text(b.text, 3500);
    if (!v.text) throw bad('Напишите текст поста');
    if (v.photo && v.text.length > 900) throw bad('С фото текст поста — до 900 символов (у подписи к фото в Telegram есть лимит)');
    if (b.button !== undefined) v.button = text(b.button, 60) || DEFAULTS.button;
    if (b.buttonStyle !== undefined) v.buttonStyle = BTN_STYLES.includes(b.buttonStyle) ? b.buttonStyle : '';
    if (b.buttonDone !== undefined) v.buttonDone = text(b.buttonDone, 60);
    if (b.winners !== undefined) {
      const n = Math.round(Number(b.winners));
      if (!(n >= 1 && n <= 50)) throw bad('Победителей — от 1 до 50');
      v.winners = n;
    }
    if (b.chanceDefault !== undefined) {
      const c = clampChance(b.chanceDefault);
      if (c === null) throw bad('Базовый шанс — от 0 до 100');
      v.chanceDefault = c;
    }
    if (b.endsAt !== undefined) {
      const t = Math.round(Number(b.endsAt) || 0);
      if (t > 0 && t < Date.now() - 60000 && !(prev && prev.endsAt === t)) throw bad('Время окончания уже прошло');
      v.endsAt = t > 0 ? t : 0;
    }
    const ids = (arr) => [...new Set((Array.isArray(arr) ? arr : []).map(Number).filter((id) => chById(id)))];
    if (b.publishTo !== undefined) v.publishTo = ids(b.publishTo);
    if (b.requireSub !== undefined) v.requireSub = ids(b.requireSub);
    if (b.recheck !== undefined) v.recheck = Boolean(b.recheck);
    if (b.msgs && typeof b.msgs === 'object') for (const k of MSG_KEYS) if (b.msgs[k] !== undefined) v.msgs[k] = text(b.msgs[k], 200) || DEFAULTS.msgs[k];
    if (b.resultText !== undefined) v.resultText = text(b.resultText, 1500) || DEFAULTS.resultText;
    if (b.resultsEdit !== undefined) v.resultsEdit = Boolean(b.resultsEdit);
    if (b.resultsPost !== undefined) v.resultsPost = Boolean(b.resultsPost);
    if (b.winnerDm !== undefined) v.winnerDm = text(b.winnerDm, 1000);
    const out = {};
    for (const k of Object.keys(DEFAULTS)) out[k] = v[k];
    return out;
  }

  // ───────── API админ-панели (только владелец) ─────────
  const ok = (data, code = 200) => ({ code, data });
  const meta = () => ({ channels: channels(), canPublish: hasBot(), dev: Boolean(DEV), defaults: DEFAULTS });

  async function route(method, p, body, q) {
    let m;
    if (p === '/api/admin/giveaways' && method === 'GET') {
      const gs = list(), counts = await Promise.all(gs.map((g) => store.count(g.id)));
      return ok({ giveaways: gs.map((g, i) => ({ ...g, count: counts[i] })), ...meta() });
    }
    if (p === '/api/admin/giveaways' && method === 'POST') {
      if (list().length >= 50) throw bad('Слишком много розыгрышей — удалите старые');
      const g = { id: ++db().seq.giveaway, ...parseGw(body), status: 'draft', posts: [], result: [], oddsVer: 0, createdAt: Date.now(), updatedAt: Date.now() };
      list().unshift(g); save();
      return ok({ giveaway: g }, 201);
    }
    if (p === '/api/admin/channels' && method === 'POST') {
      const c = upsertChannel(await channelInfo(body.ref));
      return ok({ channel: c, channels: channels() }, 201);
    }
    if ((m = p.match(/^\/api\/admin\/channels\/(-?\d+)(\/refresh)?$/))) {
      const c = chById(m[1]);
      if (!c) throw bad('Канал не найден', 404);
      if (m[2] && method === 'POST') { upsertChannel(await channelInfo(c.id)); return ok({ channels: channels() }); }
      if (!m[2] && method === 'DELETE') {
        db().channels = channels().filter((x) => x !== c);
        for (const g of list()) { g.publishTo = g.publishTo.filter((id) => id !== c.id); g.requireSub = g.requireSub.filter((id) => id !== c.id); }
        save();
        return ok({ channels: channels() });
      }
    }

    if (!(m = p.match(/^\/api\/admin\/giveaways\/(\d+)(?:\/(.+))?$/))) return null;
    const g = find(m[1]);
    if (!g) throw bad('Розыгрыш не найден', 404);
    const sub = m[2] || '';

    if (!sub && method === 'GET') {
      const parts = await store.all(g.id);
      if (g.status === 'active' && g.posts.length && parts.length !== g.shown) await bump(g);
      const od = oddsCached(parts, g);
      let rows = parts.map((x) => ({ id: x.id, name: x.n, username: x.u, ts: x.t, chance: x.c ?? null, eff: eff(x, g), odds: od.get(x.id) || 0 }));
      const qq = String(q.get('q') || '').trim().toLowerCase().replace(/^@/, '');
      if (qq) rows = rows.filter((x) => x.name.toLowerCase().includes(qq) || (x.username || '').toLowerCase().includes(qq) || String(x.id).includes(qq));
      const sort = q.get('sort');
      if (sort === 'odds') rows.sort((a, b) => b.odds - a.odds || b.eff - a.eff || a.ts - b.ts);
      else if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      else rows.sort((a, b) => b.ts - a.ts);
      const ws = parts.map((x) => eff(x, g));
      return ok({
        giveaway: g, total: parts.length, found: rows.length, participants: rows.slice(0, 300),
        boosted: parts.filter((x) => x.c !== null && x.c !== undefined).length,
        weights: { sum: ws.filter((x) => x > 0 && x < 100).reduce((a, x) => a + x, 0), g100: ws.filter((x) => x >= 100).length, zero: ws.filter((x) => x <= 0).length },
        ...meta(),
      });
    }
    if (!sub && method === 'PUT') {
      if (g.status === 'cancelled') throw bad('Розыгрыш отменён — создайте новый');
      Object.assign(g, parseGw(body, g), { updatedAt: Date.now() });
      g.oddsVer = (g.oddsVer || 0) + 1;
      save();
      const r = g.posts.length && body.sync !== false ? await sync(g) : null;
      return ok({ giveaway: g, sync: r });
    }
    if (!sub && method === 'DELETE') { await remove(g, q.get('posts') === '1'); return ok({ ok: true }); }

    if (method === 'POST' && sub === 'publish') return ok({ giveaway: g, ...(await publish(g)) });
    if (method === 'POST' && sub === 'sync') { if (!g.posts.length) throw bad('Пост ещё не опубликован'); return ok({ giveaway: g, ...(await sync(g)) }); }
    if (method === 'POST' && sub === 'finish') return ok({ giveaway: g, ...(await finish(g)) });
    if (method === 'POST' && sub === 'cancel') return ok({ giveaway: g, ...(await cancel(g)) });
    if (method === 'POST' && sub === 'reroll') return ok({ giveaway: g, ...(await reroll(g, body.uid)) });
    if (method === 'POST' && sub === 'chances') { // всем одинаковый шанс (null — вернуть базовый)
      const c = body.chance === null ? null : clampChance(body.chance);
      if (body.chance !== null && c === null) throw bad('Шанс — от 0 до 100');
      const parts = await store.all(g.id);
      await store.putMany(g.id, parts.filter((x) => (x.c ?? null) !== c).map((x) => ({ ...x, c })));
      g.oddsVer = (g.oddsVer || 0) + 1; save();
      return ok({ ok: true });
    }
    if (method === 'POST' && sub === 'dev-fill') { // только режим разработки: тестовые участники
      if (!DEV) throw bad('Недоступно', 404);
      const n = Math.max(1, Math.min(50, Math.round(Number(body.n) || 10)));
      const recs = Array.from({ length: n }, (_, i) => {
        const id = 900000000 + crypto.randomInt(0, 99999999);
        const nm = DEV_NAMES[crypto.randomInt(0, DEV_NAMES.length)];
        return { id, n: `${nm} (тест)`, u: i % 3 ? `${'test'}${id % 100000}` : '', t: Date.now() - crypto.randomInt(0, 36e5), c: null };
      });
      await store.putMany(g.id, recs);
      return ok({ added: n });
    }
    if ((m = sub.match(/^participants\/(\d+)$/))) {
      const rec = await store.get(g.id, m[1]);
      if (!rec) throw bad('Участник не найден', 404);
      if (method === 'PATCH') {
        const c = body.chance === null ? null : clampChance(body.chance);
        if (body.chance !== null && c === null) throw bad('Шанс — от 0 до 100');
        rec.c = c;
        await store.putMany(g.id, [rec]);
        g.oddsVer = (g.oddsVer || 0) + 1; save();
        return ok({ participant: rec });
      }
      if (method === 'DELETE') {
        if ((g.result || []).some((w) => w.id === rec.id)) throw bad('Это победитель — сначала замените его');
        await store.del(g.id, rec.id);
        g.oddsVer = (g.oddsVer || 0) + 1; save();
        return ok({ ok: true });
      }
    }
    throw bad('Не найдено', 404);
  }

  // ───────── экраны в боте (админ-панель в чате) ─────────
  const ST_RU = { draft: '⚪ Черновик', active: '🟢 Идёт', finished: '🏁 Завершён', cancelled: '🔴 Отменён' };
  const counts = new Map();
  async function botPrefetch() { await Promise.all(list().slice(0, 10).map(async (g) => counts.set(g.id, await store.count(g.id)))); }
  async function botScreen(d) {
    await botPrefetch();
    const home = B('⬅️ Админ-панель', 'a', 'danger'), toList = B('⬅️ К розыгрышам', 'a:g', 'danger');
    const app = ctx.appUrl() ? [{ text: '🖥 Управлять в приложении', web_app: { url: ctx.appUrl() } }] : [];
    let m;
    if ((m = /^a:g(?:d|f):(\d+)$/.exec(d))) {
      const g = find(m[1]);
      if (!g) return botScreen('a:g');
      const n = counts.get(g.id) ?? 0;
      if (d.startsWith('a:gf:')) {
        return {
          text: `🏁 <b>Подвести итоги?</b>\n\n«${hx(g.title)}»\nУчастников: <b>${n}</b> · мест: <b>${g.winners}</b>\n\nПобедители будут выбраны с учётом шансов и опубликованы в каналах.`,
          rows: [[B('✅ Да, подвести итоги', `a:gfy:${g.id}`, 'primary')], [B('✖ Отмена', `a:gd:${g.id}`, 'danger')]],
        };
      }
      const lines = [
        `🎁 <b>${hx(g.title)}</b>`, '',
        `Статус: ${ST_RU[g.status]}`, `Участников: <b>${n}</b>`, `Призовых мест: <b>${g.winners}</b>`,
        `Окончание: ${g.endsAt ? hx(fmtEnd(g.endsAt)) : 'вручную'}`,
        `Каналы: ${g.posts.length ? hx(g.posts.map((x) => chLabel(x.chatId)).join(', ')) : 'не опубликован'}`,
      ];
      if (g.status === 'finished') lines.push('', '<b>Победители:</b>', winnersHtml(g));
      const rows = [];
      if (g.status === 'active') rows.push([B('🏁 Подвести итоги', `a:gf:${g.id}`, 'primary')]);
      if (g.posts.length && g.status !== 'cancelled') rows.push([B('🔄 Обновить посты', `a:gs:${g.id}`)]);
      if (app.length) rows.push(app);
      rows.push([toList]);
      return { text: lines.join('\n'), rows };
    }
    const gs = list().slice(0, 10);
    return {
      text: `🎁 <b>Розыгрыши</b>${gs.length ? '\n\nВыберите розыгрыш:' : '\n\nПока нет ни одного. Создайте розыгрыш в приложении: Админ → Розыгрыши.'}`,
      rows: [...gs.map((g) => [B(`${ST_RU[g.status].split(' ')[0]} ${g.title} · ${counts.get(g.id) ?? 0} уч.`.slice(0, 60), `a:gd:${g.id}`, g.status === 'active' ? 'primary' : undefined)]), ...(app.length ? [app] : []), [home]],
    };
  }
  // действие из бота → id экрана, который показать после него
  async function botAction(d, chatId) {
    let m;
    const say = (t) => tgCall('sendMessage', { chat_id: chatId, text: t, reply_markup: { inline_keyboard: [[B('✖ Закрыть', 'del', 'danger')]] } });
    if ((m = /^a:gfy:(\d+)$/.exec(d))) {
      const g = find(m[1]);
      if (g) { try { await finish(g); } catch (e) { await say(`⚠️ ${e.message}`); } }
      return `a:gd:${m[1]}`;
    }
    if ((m = /^a:gs:(\d+)$/.exec(d))) {
      const g = find(m[1]);
      if (g && g.posts.length) { const r = await sync(g); if (r.errors.length) await say('⚠️ ' + r.errors.join('\n')); }
      return `a:gd:${m[1]}`;
    }
    return d;
  }

  return { route, onJoin, onMyChatMember, tick, botScreen, botAction, odds, rank, store, parseGw, DEFAULTS };
};
