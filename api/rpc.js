import { updateWatering } from '../lib/watering.js';
import { r, getJ, setJ } from '../lib/db.js';
import { listNews, saveNews } from '../lib/news.js';
import fs from 'fs';
import path from 'path';
import { SOON } from '../lib/lessons.js';
import { TESTS, pickQs, testSize, shuffle } from '../lib/tests.js';
import { ENC, FREE } from '../lib/enc.js';
import { certificates } from '../lib/certificates.js';
import {sendGuide,readPages,issueCertificate} from '../lib/documents.js';
import { tg, botCfg, greet, say, sendFile, verify, getUser, save, isVip, activate, achieve, LESSONS, admins, newPromo, listPromos, stats, newTicket, replyTicket, grantVip, loadUsers, withLock } from '../lib/core.js';

const NEWS_STYLES = ['plain', 'emerald', 'gold', 'rainbow', 'sunset', 'ocean', 'night'];
const USER_CAP = 20000; // сколько пользователей максимум загружаем для сводки и поиска

// ---- Режимы: админ может закрыть раздел (или всё приложение) с сообщением, например «Технические работы» ----
const MODE_KEYS = ['all', 'news', 'lessons', 'garden', 'calendar', 'tests', 'enc', 'board', 'files', 'support', 'weather', 'moon', 'hacks', 'dict'];
const ACTION_MODE = { news: 'news', news_badge: 'news', lessons: 'lessons', lesson: 'lessons', done: 'lessons', tests: 'tests', test: 'tests', test_done: 'tests', enc_get: 'enc', files: 'files', pdf: 'files', pdf_pages:'files', certificate:'lessons', lb: 'board', tickets: 'support', ticket_new: 'support' };
const DEFAULT_MODE_MSG = 'Технические работы. Скоро вернёмся!';
let modesCache = { at: 0, v: {} };
async function getModes(fresh = false) {
  if (!fresh && Date.now() - modesCache.at < 3000) return modesCache.v;
  let v = {}; try { v = (await getJ('cfg:modes')) || {}; } catch { v = modesCache.v; }
  modesCache = { at: Date.now(), v }; return v;
}
const closedOnly = m => Object.fromEntries(Object.entries(m).filter(([k, x]) => MODE_KEYS.includes(k) && x && x.off).map(([k, x]) => [k, { off: true, msg: x.msg || DEFAULT_MODE_MSG }]));
const deny = (m = 'Нет доступа', code = 403) => { const e = new Error(m); e.code = code; throw e; };
const needAdmin = a => { if (!a) deny(); };

const pdfs = () => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'lib', 'pdf', 'index.json'), 'utf8'));
import {participant,leaderboard,visit,editProfile,guestEdit,guestNow} from '../lib/ranking.js';
let rankCache;
async function board(u){
  if(!rankCache||rankCache.until<Date.now()){
    const entry={until:Date.now()+60000};
    entry.rows=(async()=>{
      const ids=await r('SMEMBERS','users')||[], rows=[];
      for(let i=0;i<ids.length;i+=400){
        const users=await loadUsers(ids.slice(i,i+400));
        rows.push(...users.map(participant).filter(x=>x.score||x.visibility==='show'));
      }
      rows.push(...(await getJ('board:guests')||[]).map(guestNow));
      return rows;
    })().catch(e=>{if(rankCache===entry)rankCache=null;throw e});
    rankCache=entry;
  }
  return leaderboard(await rankCache.rows,u,admins().includes(String(u.id)));
}
const sleep = ms => new Promise(res => setTimeout(res, ms));
// Рассылка без parse_mode: текст уходит как есть (раньше он ошибочно экранировался и пользователи видели &amp;)
async function sendPlain(chat_id, text, tries = 2) {
  try {
    const j = await (await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text }) })).json();
    if (!j.ok && j.error_code === 429 && tries > 1) { await sleep(Math.min(5, j.parameters?.retry_after || 1) * 1000); return sendPlain(chat_id, text, tries - 1); }
    return !!j.ok;
  } catch { return false; }
}
const H = {
  async me({ u, admin }) {
    const newVisit=visit(u);
    if(newVisit)await save(u);
    return { garden:participant(u), newVisit, plants: u.plants, id: u.id, name: u.name, certificates:certificates(u), vip: isVip(u), bookmarks: u.bookmarks, profile: u.profile, vip_until: u.vip_until, done: u.progress.length, total: LESSONS.length, ach: (u.ach || []).filter(k => !/^s\d+$/.test(k) && k !== 'week'), notify: u.notify, admin, discount: u.discount || null, modes: closedOnly(await getModes(true)),
      cfg: { buy: process.env.BUY_URL || '' } };
  },
  async lessons({ u }) {
    return { items: LESSONS.map(l => ({ id: l.id, title: l.title, free: l.free, level: l.level, done: u.progress.includes(l.id), locked: !l.free && !isVip(u) })), soon: SOON };
  },
  async lesson({ u, b }) {
    const l = LESSONS.find(x => x.id === Number(b.id)); if (!l) deny('Урок не найден', 404);
    if (!l.free && !isVip(u)) deny('Урок доступен с VIP');
    if (u.reading?.id !== l.id) { u.reading = { id: l.id, at: Date.now() }; await save(u); }
    const mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    return { id: l.id, title: l.title, intro: l.intro, exercise:l.exercise, sections: l.sections, tip: l.tip, fact: l.fact, words: l.words || [], done: u.progress.includes(l.id), quiz: l.quiz.map(([q, ...o]) => ({ q, o: mix(o) })) };
  },
  async done({ u, b }) {
    const l = LESSONS.find(x => x.id === Number(b.id)); if (!l) deny('Урок не найден', 404);
    if (!l.free && !isVip(u)) deny('Урок доступен с VIP');
    if (!u.reading || u.reading.id !== l.id) deny('Откройте урок заново', 400);
    const wait = Math.ceil(((l.sections.length + 2) * 3000 - (Date.now() - u.reading.at)) / 1000);
    if (wait > 0) deny(`До проверки ответов осталось ${wait} сек.`, 400);
    const a = Array.isArray(b.answers) ? b.answers : [];
    const review = l.quiz.map(([q, right], i) => ({ q, right, mine: a[i], ok: a[i] === right })), score = review.filter(x => x.ok).length;
    u.reading = null;
    if (score < 2) { await save(u); return { passed: false, score, total: review.length, review }; }
    const first = !u.progress.includes(l.id); if (first) { u.progress.push(l.id); }
    achieve(u); await save(u); return { passed: true, score, total: review.length, review, repeat: !first };
  },
  async promo({ u, b }) { return { msg: await activate(u, b.code) }; },
  async tickets({ u }) {
    const ids = (await r('LRANGE', 'ut:' + u.id, 0, 19)) || [];
    return { items: (await Promise.all(ids.map(i => getJ('ticket:' + i)))).filter(Boolean) };
  },
  async ticket_new({ u, b }) { await newTicket(u, b.text, b.photo); return { ok: 1 }; },
  async plants({ u }) { return { items: u.plants }; },
  async plant_add({ u, b }) {
    const name = String(b.name || '').trim(), rawEvery = String(b.every ?? '');
    const every = Number(rawEvery);
    if (!name) deny('Введите название растения', 400);
    if (name.length > 40) deny('Название растения: максимум 40 символов', 400);
    if (!/^\d{1,2}$/.test(rawEvery) || !Number.isInteger(every) || every < 1 || every > 60) deny('Интервал полива: целое число от 1 до 60 дней', 400);
    if (u.plants.length >= 30) deny('Максимум 30 растений', 400);
    u.plants.push({ id: Date.now(), name, every, added: Date.now(), last: Date.now() }); achieve(u); await save(u); return { items: u.plants };
  },
  async plant_interval({ u, b }) {
    const plant = u.plants.find(x => x.id === Number(b.id));
    if (!plant) deny('Растение не найдено', 404);
    const rawEvery = String(b.every ?? '');
    const every = Number(rawEvery);
    if (!/^\d{1,2}$/.test(rawEvery) || !Number.isInteger(every) || every < 1 || every > 60) deny('Интервал полива: целое число от 1 до 60 дней', 400);
    plant.every = every;
    await save(u);
    return { items: u.plants };
  },
  async plant_water({ u, b }) {
    const plant = updateWatering(u.plants, b);
    await save(u);
    return { items: u.plants, plant };
  },
  async plant_undo(ctx) { return H.plant_water(ctx); },
  async plant_del({ u, b }) { u.plants = u.plants.filter(x => x.id !== Number(b.id)); await save(u); return { items: u.plants }; },
  async notify({ u, b }) { u.notify = !!b.on; await save(u); return { notify: u.notify }; },
  async admin_overview({ admin }) {
    needAdmin(admin);
    const st = await stats(), ids = (await r('SMEMBERS', 'users')) || [], us = await loadUsers(ids.slice(0, USER_CAP));
    const today = new Date().toISOString().slice(0, 10), w = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10), now = Date.now(), cnt = {};
    let done = 0, tests = 0;
    for (const u of us) { done += (u.progress || []).length; tests += Object.keys(u.tests || {}).length; (u.progress || []).forEach(i => { cnt[i] = (cnt[i] || 0) + 1; }); }
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ title: (LESSONS.find(l => l.id == id) || {}).title || 'Урок ' + id, n }));
    return { ...st, vip: us.filter(u => isVip(u)).length, users: ids.length, active: us.filter(u => u.lastDay === today).length, active7: us.filter(u => (u.lastDay || '') >= w).length, new7: us.filter(u => (u.joined || 0) > now - 7 * 864e5).length, lessonsDone: done, testsDone: tests, top };
  },
  async garden_profile({u,b,admin}){
    const uid=String(b.uid||u.id);
    if(uid!==String(u.id)||b.visibility!==undefined)needAdmin(admin);
    if(!/^\d+$/.test(uid))deny('Проверьте ID',400);
    return withLock(uid,async()=>{
      const target=uid===String(u.id)?u:await getJ('user:'+uid);
      if(!target)deny('Участник не найден',404);
      editProfile(target,b,admin&&b.visibility!==undefined);
      await save(target);rankCache=null;return {ok:1}
    })
  },
  async admin_guests({admin}){
    needAdmin(admin);
    return {items:((await getJ('board:guests'))||[]).map(guestNow)}
  },
  async admin_guest({admin,b}){
    needAdmin(admin);
    return withLock('board:guests',async()=>{
      const list=guestEdit(await getJ('board:guests')||[],b,LESSONS.length);
      await setJ('board:guests',list);rankCache=null;return {ok:1}
    })
  },
  async admin_users({ admin, b }) {
    needAdmin(admin);
    const q = String(b.q || '').trim().toLowerCase(), ids = (await r('SMEMBERS', 'users')) || [];
    let list;
    if (/^\d+$/.test(q)) { const u = await getJ('user:' + q); list = u ? [u] : []; }
    else { const us = await loadUsers(ids.slice(0, USER_CAP)); list = q ? us.filter(u => [u.name,participant(u).nick].some(v=>String(v).toLowerCase().includes(q))) : us.sort((a, c) => (c.joined || 0) - (a.joined || 0)); }
    return { total: ids.length, items: list.slice(0, 15).map(u => ({ garden:participant(u), id: u.id, name: u.name, vip_until: u.vip_until || 0, done: (u.progress || []).length, joined: u.joined || 0 })) };
  },
  async admin_user_act({ admin, b }) {
    needAdmin(admin);
    const id = String(b.uid || '');
    if (b.act === 'vip+') { await grantVip(id, Math.min(3650, Number(b.value) || 30)); return { ok: 1 }; }
    await withLock(id, async () => {
      const u = await getJ('user:' + id); if (!u) deny('Пользователь не найден', 404);
      if (b.act === 'vip-') { u.vip_until = 0; await save(u); }
      else deny('Неизвестное действие', 400);
    });
    return { ok: 1 };
  },
  async admin_broadcast({ admin, b }) {
    needAdmin(admin);
    const text = String(b.text || '').trim().slice(0, 1000); if (text.length < 3) deny('Введите текст сообщения', 400);
    const ids = ((await r('SMEMBERS', 'users')) || []).sort(), off = Math.max(0, Number(b.offset) || 0), part = ids.slice(off, off + 300);
    const us = await loadUsers(part), pick = us.filter(u => b.target === 'vip' ? isVip(u) : b.target === 'free' ? !isVip(u) : true);
    let sent = 0, failed = 0;
    for (let i = 0; i < pick.length; i += 20) {
      const res = await Promise.all(pick.slice(i, i + 20).map(u => sendPlain(u.id, text)));
      res.forEach(ok => (ok ? sent++ : failed++));
      if (i + 20 < pick.length) await sleep(700);
    }
    return { sent, failed, total: ids.length, next: off + 300 < ids.length ? off + 300 : null };
  },
  async admin_bot_get({ admin }) { needAdmin(admin); return await botCfg(); },
  async admin_bot_set({ admin, b }) {
    needAdmin(admin);
    const g = String(b.greeting || '').trim(), bt = String(b.button || '').trim();
    if (g.length < 3 || g.length > 1000) deny('Приветствие: от 3 до 1000 символов', 400);
    if (bt.length < 2 || bt.length > 40) deny('Текст кнопки: от 2 до 40 символов', 400);
    await setJ('cfg:greeting', g); await setJ('cfg:button', bt); return { ok: 1 };
  },
  async admin_bot_reset({ admin }) { needAdmin(admin); await r('DEL', 'cfg:greeting', 'cfg:button'); return await botCfg(); },
  async admin_bot_test({ admin, u, host, b }) {
    needAdmin(admin);
    const c = await botCfg();
    // проверка черновика: показываем присланный текст, ничего не сохраняя
    const g = String(b.greeting || '').trim() || c.greeting, bt = String(b.button || '').trim() || c.button;
    if (g.length > 1000 || bt.length > 40) deny('Слишком длинный текст', 400);
    await say(u.id, greet(g, u.name), { reply_markup: { inline_keyboard: [[{ text: bt, web_app: { url: `https://${host}` } }]] } });
    return { ok: 1 };
  },
  async news({ u }) {
    const items = await listNews(), seen = u.newsSeen || 0;
    const out = { items: items.map(n => ({ ...n, fresh: n.created > seen })), unread: items.filter(n => n.created > seen).length };
    const latest = items.reduce((m, n) => Math.max(m, n.created), 0);
    if (latest > seen) { u.newsSeen = latest; await save(u); }
    return out;
  },
  async news_badge({ u }) {
    const items = await listNews(), seen = u.newsSeen || 0, last = [...items].sort((a, c) => c.created - a.created)[0];
    return { unread: items.filter(n => n.created > seen).length, latest: last ? { id: last.id, title: last.title, emoji: last.emoji, created: last.created } : null };
  },
  async admin_modes_get({ admin }) { needAdmin(admin); const m = await getModes(true); return { modes: Object.fromEntries(MODE_KEYS.map(k => [k, { off: !!(m[k] && m[k].off), msg: (m[k] && m[k].msg) || '' }])), def: DEFAULT_MODE_MSG }; },
  async admin_modes_set({ admin, b }) {
    needAdmin(admin);
    const key = String(b.key || ''); if (!MODE_KEYS.includes(key)) deny('Неизвестный раздел', 400);
    const msg = String(b.msg || '').trim().slice(0, 300), m = { ...(await getModes(true)) };
    m[key] = { off: !!b.off, msg, at: Date.now() };
    await setJ('cfg:modes', m); modesCache = { at: Date.now(), v: m };
    return await H.admin_modes_get({ admin });
  },
  async admin_modes_open_all({ admin }) { needAdmin(admin); await setJ('cfg:modes', {}); modesCache = { at: Date.now(), v: {} }; return await H.admin_modes_get({ admin }); },
  async admin_news({ admin }) { needAdmin(admin); return { items: await listNews() }; },
  async admin_news_save({ admin, b }) {
    needAdmin(admin);
    const title = String(b.title || '').trim(), text = String(b.text || '').trim(), emoji = String(b.emoji || '').trim().slice(0, 8) || '📰';
    if (title.length < 3 || title.length > 100) deny('Заголовок: от 3 до 100 символов', 400);
    if (text.length < 3 || text.length > 4000) deny('Текст: от 3 до 4000 символов', 400);
    const style = NEWS_STYLES.includes(b.style) ? b.style : 'plain', layout = b.layout === 'bg' ? 'bg' : 'top', anim = b.anim !== false;
    let imgB64 = '';
    if (b.img) {
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img));
      if (!m || m[1].length > 600000) deny('Фото не подходит или слишком большое (после сжатия до 450 КБ)', 400);
      imgB64 = m[1];
    }
    const list = await listNews(), id = Number(b.id);
    let n;
    if (id) {
      n = list.find(x => x.id === id); if (!n) deny('Новость не найдена', 404);
      Object.assign(n, { title, text, emoji, pin: !!b.pin, style, layout, anim, edited: Date.now() });
    } else {
      if (list.length >= 100) deny('Максимум 100 новостей: удалите старые', 400);
      n = { id: Date.now(), title, text, emoji, pin: !!b.pin, style, layout, anim, img: false, created: Date.now() };
      list.push(n);
    }
    if (imgB64) { await r('SET', 'news:img:' + n.id, imgB64); n.img = true; n.imgv = Date.now(); }
    else if (b.delimg && n.img) { await r('DEL', 'news:img:' + n.id); n.img = false; delete n.imgv; }
    await saveNews(list);
    return { items: await listNews() };
  },
  async admin_news_pin({ admin, b }) {
    needAdmin(admin);
    const list = await listNews(), n = list.find(x => x.id === Number(b.id)); if (!n) deny('Новость не найдена', 404);
    n.pin = !n.pin; await saveNews(list); return { items: await listNews() };
  },
  async admin_news_del({ admin, b }) {
    needAdmin(admin);
    await saveNews((await listNews()).filter(x => x.id !== Number(b.id)));
    await r('DEL', 'news:img:' + Number(b.id));
    return { items: await listNews() };
  },
  async bookmark({ u, b }) {
    const k = String(b.key || '').slice(0, 10); if (!/^[lpdh]:\d+$/.test(k)) deny('Ошибка', 400);
    u.bookmarks = u.bookmarks.includes(k) ? u.bookmarks.filter(x => x !== k) : [...u.bookmarks, k].slice(-100); await save(u); return { bookmarks: u.bookmarks };
  },
  async onboard({ u, b }) {
    const city = String(b.city || '').trim().slice(0, 40), place = (Array.isArray(b.place) ? b.place : []).filter(x => ['Дача', 'Теплица', 'Балкон', 'Огород во дворе', 'Подоконник'].includes(x));
    if (!place.length || !['Новичок', 'Любитель', 'Опытный'].includes(b.level) || !city) deny('Ответьте на все три вопроса', 400);
    u.profile = { place, level: b.level, city }; await save(u); return { ok: 1 };
  },
  async tests({ u }) { return { items: TESTS.map(t => ({ id: t.id, num: t.num || null, gen: !!t.gen, title: t.title, level: t.level, section: t.section, n: testSize(t), best: (u.tests || {})[t.id] ?? null })) }; },
  async test({ u, b }) {
    const t = TESTS.find(x => x.id === Number(b.id)); if (!t) deny('Тест не найден', 404);
    const qs = pickQs(t); u.run = { id: t.id, keys: qs.map(([q, r]) => [q, r]) }; await save(u);
    return { id: t.id, title: t.title, questions: qs.map(([q, ...o]) => ({ q, o: shuffle(o) })) };
  },
  async test_done({ u, b }) {
    if (!u.run) deny('Начните тест заново', 400);
    const a = Array.isArray(b.answers) ? b.answers : [], keys = u.run.keys, id = u.run.id;
    const review = keys.map(([q, right], i) => ({ q, right, mine: a[i], ok: a[i] === right })), score = review.filter(x => x.ok).length;
    u.tests = u.tests || {}; const old = u.tests[id] || 0;
    const need = Math.ceil(keys.length / 2);
    if (score > old) u.tests[id] = score; u.run = null; await save(u);
    return { score, total: keys.length, review, improved:score>old };
  },
  async lb({ u }) { return board(u); },
  async enc_get({ u, b }) {
    const t = b.t === 'd' ? 'd' : 'p', i = Number(b.i), list = ENC[t];
    if (!Number.isInteger(i) || i < 0 || i >= list.length) deny('Запись не найдена', 404);
    if (!FREE[t].includes(i) && !isVip(u)) deny('Запись доступна с VIP');
    return { item: list[i] };
  },
  async files() { return { items: pdfs() }; },
  async pdf({u,b}) { return sendGuide(u,b.id); },
  async pdf_pages({u,b}) { return readPages(b.id,isVip(u)); },
  async certificate({u,b}) { return issueCertificate(u,b); },
  async admin_stats({ admin }) { needAdmin(admin); return await stats(); },
  async admin_promos({ admin }) { needAdmin(admin); return { items: await listPromos() }; },
  async admin_promo_new({ admin, b }) { needAdmin(admin); await newPromo(b); return { items: await listPromos() }; },
  async admin_promo_toggle({ admin, b }) { needAdmin(admin); const p = await getJ('promo:' + b.code); if (p) { p.active = !p.active; await setJ('promo:' + p.code, p); } return { items: await listPromos() }; },
  async admin_promo_del({ admin, b }) { needAdmin(admin); await r('DEL', 'promo:' + b.code, 'used:' + b.code); await r('SREM', 'promos', b.code); return { items: await listPromos() }; },
  async admin_grant({ admin, b }) { needAdmin(admin); await grantVip(String(b.uid), Math.min(3650, Number(b.days) || 30)); return { ok: 1 }; },
  async admin_tickets({ admin }) {
    needAdmin(admin);
    const ids = (await r('LRANGE', 'tickets', 0, 29)) || [];
    return { items: (await Promise.all(ids.map(i => getJ('ticket:' + i)))).filter(Boolean) };
  },
  async admin_reply({ admin, b }) { needAdmin(admin); await replyTicket(b.id, b.text); return { ok: 1 }; },
};

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const tu = verify(req.headers['x-init'] || '');
    if (!tu) return res.status(401).json({ error: 'Откройте приложение через Telegram' });
    const b = req.body || {};
    const fn = typeof b.action === 'string' && Object.hasOwn(H, b.action) ? H[b.action] : null;
    if (!fn) deny('Неизвестное действие', 400);
    // закрытые разделы: админам доступны всегда, остальным — ответ 503 с сообщением
    if (!admins().includes(String(tu.id)) && !['me', 'onboard'].includes(b.action)) {
      const modes = await getModes(), sec = modes.all && modes.all.off ? 'all' : ACTION_MODE[b.action];
      if (sec && modes[sec] && modes[sec].off) return res.status(503).json({ error: modes[sec].msg || DEFAULT_MODE_MSG, closed: true, sec, modes: closedOnly(modes) });
    }
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    // запросы одного пользователя идут по очереди — без потери данных при параллельных вызовах
    const out = await withLock(tu.id, async () => {
      const u = await getUser(tu);
      if (!u.profile && !['me', 'onboard'].includes(b.action)) deny('Сначала ответьте на вопросы', 400);
      return fn({ u, b, admin: admins().includes(String(u.id)), host });
    });
    res.json(out);
  } catch (e) {
    // обычные ошибки пользователя («промокод не найден») — 400, неожиданные сбои (файлы, база, баги) — 500 и запись в лог
    const unexpected = typeof e.code === 'string' || e.constructor !== Error || /^DB:/.test(e.message);
    const code = Number.isInteger(e.code) && e.code >= 400 && e.code < 600 ? e.code : unexpected ? 500 : 400;
    if (unexpected) console.error(e);
    res.status(code).json({ error: e.message });
  }
}
