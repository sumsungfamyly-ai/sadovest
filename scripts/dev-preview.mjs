import {certificates,makeCertificate} from '../lib/certificates.js';
import {readPages} from '../lib/documents.js';
import {participant,leaderboard,visit,editProfile,guestEdit,guestNow} from '../lib/ranking.js';
import { updateWatering } from '../lib/watering.js';
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENC, FREE } from '../lib/enc.js';
import { LESSONS, SOON } from '../lib/lessons.js';
import { TESTS, pickQs, shuffle, testSize } from '../lib/tests.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicRoot = resolve(root, 'public');
const port = Number(process.env.PORT) || 4173;
const DAY = 864e5;
const pdfs = JSON.parse(await readFile(resolve(root, 'lib/pdf/index.json'), 'utf8'));
const events = new Set();
const MODE_KEYS = ['all', 'news', 'lessons', 'garden', 'calendar', 'tests', 'enc', 'board', 'files', 'support', 'weather', 'moon', 'hacks', 'dict'];
const ACTION_MODE = { news: 'news', news_badge: 'news', lessons: 'lessons', lesson: 'lessons', done: 'lessons', tests: 'tests', test: 'tests', test_done: 'tests', enc_get: 'enc', files: 'files', pdf: 'files', pdf_pages:'files', certificate:'lessons', lb: 'board', tickets: 'support', ticket_new: 'support' };
const closedModes = () => Object.fromEntries(Object.entries(demo.modes).filter(([, x]) => x.off).map(([k, x]) => [k, { off: true, msg: x.msg || 'Технические работы. Скоро вернёмся!' }]));
let guests=[];
const neighbors=['Северный сад','Росток','Мята','Лесная поляна','Груша'].map((gardenNick,i)=>({gardenNick,id:String(12+i),progress:Array.from({length:[42,31,24,12,1][i]},(_,k)=>k+1),joined:Date.now()-(100+i)*86400000,runDay:Math.floor((Date.now()+10800000)/86400000),runDays:14+i}));
const demo = {
  joined: Date.now()-86400000*32,
  modes: {},
  id: 100000001,
  name: 'Демо-садовод',
  profile: { place: ['Дача'], level: 'Любитель', city: 'Москва' },
  progress: new Set([1, 2, 3, 4, 5]),diplomas:{},
  plants: [
    { id: 1, added: Date.now()-24*DAY, name: 'Томат', every: 3, last: Date.now() - 3 * DAY },
    { id: 2, added: Date.now()-8*DAY, name: 'Огурец', every: 2, last: Date.now() - 2 * DAY },
  ],
  tests: {},
  bookmarks: [],
  notify: true,
  tickets: [],
  newsSeen: 0,
  newsImgs: {},
  news: [{ id: 1, title: 'Добро пожаловать в Садовест!', emoji: '🎉', text: 'Это демо-новость локального предпросмотра.\nДобавляйте свои новости в админ-панели.', pin: true, created: Date.now() - DAY }],
  promos: [{ code: 'DEMO10', type: 'discount', value: 10, limit: 0, expires: 0, active: true, used: 0, created: Date.now() }],
  run: null,
};

const json = (res, status, value) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(value));
};

async function readBody(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4_000_000) throw Object.assign(new Error('Запрос слишком большой'), { status: 413 });
  }
  try {
    return JSON.parse(text || '{}');
  } catch {
    throw Object.assign(new Error('Некорректный JSON'), { status: 400 });
  }
}

function me(req) {
  const vip = req.headers['x-preview-vip'] === '1';
  return {
    plants: demo.plants,
    id: demo.id,
    name: demo.name,
    vip,
    bookmarks: demo.bookmarks,
    profile: demo.profile,
    vip_until: vip ? Date.now() + 30 * DAY : 0,
    done: demo.progress.size,certificates:certificates(demo),
    total: LESSONS.length,
    ach: [...(demo.progress.size ? ['first'] : []),...(demo.progress.size>=5?['five']:[]), ...(demo.plants.length >= 3 ? ['garden'] : [])],
    notify: demo.notify,
    admin: req.headers['x-preview-admin'] === '1',
    discount: null,
    cfg: { buy: '' },
    modes: closedModes(),
  };
}

function requireAdmin(admin) {
  if (!admin) throw Object.assign(new Error('Нет доступа в демо-режиме'), { status: 403 });
}

async function api(req, body) {
  if (!body || typeof body.action !== 'string') {
    throw Object.assign(new Error('Не указано действие'), { status: 400 });
  }
  const admin = req.headers['x-preview-admin'] === '1';
  const vip = req.headers['x-preview-vip'] === '1';
  const user = me(req);

  if (body.action.startsWith('admin_')) requireAdmin(admin);
  if (!admin && !['me', 'onboard'].includes(body.action)) {
    const sec = demo.modes.all?.off ? 'all' : ACTION_MODE[body.action];
    if (sec && demo.modes[sec]?.off) throw Object.assign(new Error(demo.modes[sec].msg || 'Технические работы. Скоро вернёмся!'), { status: 503, extra: { closed: true, sec, modes: closedModes() } });
  }

  switch (body.action) {
    case 'me':return {...user,newVisit:visit(demo),garden:participant(demo)};
    case 'garden_profile':{
      const u=[demo,...neighbors].find(v=>String(v.id)===String(body.uid||demo.id));
      if(u!==demo||body.visibility!==undefined)requireAdmin(admin);
      editProfile(u,body,admin&&body.visibility!==undefined);return {ok:1}
    }
    case 'admin_guest':guests=guestEdit(guests,body,LESSONS.length);return {ok:1};
    case 'admin_guests':return {items:guests.map(guestNow)};
    case 'onboard':
      demo.profile = { place: body.place || ['Дача'], level: body.level || 'Любитель', city: body.city || 'Москва' };
      return { ok: 1 };
    case 'plants': return { items: demo.plants };
    case 'plant_add': {
      const name = String(body.name || '').trim();
      if (!name) throw Object.assign(new Error('Введите название растения'), { status: 400 });
      if (name.length > 40) throw Object.assign(new Error('Название растения: максимум 40 символов'), { status: 400 });
      const rawEvery = String(body.every ?? '');
      const every = Number(rawEvery);
      if (!/^\d{1,2}$/.test(rawEvery) || !Number.isInteger(every) || every < 1 || every > 60) {
        throw Object.assign(new Error('Интервал полива: целое число от 1 до 60 дней'), { status: 400 });
      }
      if (demo.plants.length >= 30) throw Object.assign(new Error('Максимум 30 растений'), { status: 400 });
      demo.plants.push({ id: Date.now(), name, every, added: Date.now(), last: Date.now() });
      return { items: demo.plants };
    }
    case 'plant_interval': {
      const plant = demo.plants.find(item => item.id === Number(body.id));
      if (!plant) throw Object.assign(new Error('Растение не найдено'), { status: 404 });
      const rawEvery = String(body.every ?? '');
      const every = Number(rawEvery);
      if (!/^\d{1,2}$/.test(rawEvery) || !Number.isInteger(every) || every < 1 || every > 60) {
        throw Object.assign(new Error('Интервал полива: целое число от 1 до 60 дней'), { status: 400 });
      }
      plant.every = every;
      return { items: demo.plants };
    }
    case 'plant_water':
    case 'plant_undo': {
      const plant = updateWatering(demo.plants, body);
      return { items: demo.plants, plant };
    }
    case 'plant_del':
      demo.plants = demo.plants.filter(item => item.id !== Number(body.id));
      return { items: demo.plants };
    case 'notify':
      demo.notify = !!body.on;
      return { notify: demo.notify };
    case 'lessons':
      return { items: LESSONS.map(item => ({ id: item.id, title: item.title, free: item.free, level: item.level, done: demo.progress.has(item.id), locked: !item.free && !vip })), soon: SOON };
    case 'lesson': {
      const lesson = LESSONS.find(item => item.id === Number(body.id));
      if (!lesson) throw Object.assign(new Error('Урок не найден'), { status: 404 });
      if (!lesson.free && !vip) throw Object.assign(new Error('Урок доступен с VIP'), { status: 403 });
      return {
        id: lesson.id,
        title: lesson.title,
        intro: lesson.intro, exercise:lesson.exercise,
        sections: lesson.sections,
        tip: lesson.tip,
        fact: lesson.fact,
        words: lesson.words || [],
        done: demo.progress.has(lesson.id),
        quiz: lesson.quiz.map(([q, ...options]) => ({ q, o: shuffle(options) })),
      };
    }
    case 'done': {
      const lesson = LESSONS.find(item => item.id === Number(body.id));
      if (!lesson) throw Object.assign(new Error('Урок не найден'), { status: 404 });
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const review = lesson.quiz.map(([q, right], i) => ({ q, right, mine: answers[i], ok: answers[i] === right }));
      const score = review.filter(item => item.ok).length;
      const first = score >= 2 && !demo.progress.has(lesson.id);
      if (first) {
        demo.progress.add(lesson.id);
      }
      return { passed: score >= 2, score, total: review.length, review, repeat: !first };
    }
    case 'tests':
      return { items: TESTS.map(test => ({ id: test.id, num: test.num || null, gen: !!test.gen, title: test.title, level: test.level, section: test.section, n: testSize(test), best: demo.tests[test.id] ?? null })) };
    case 'test': {
      const test = TESTS.find(item => item.id === Number(body.id));
      if (!test) throw Object.assign(new Error('Тест не найден'), { status: 404 });
      const questions = pickQs(test);
      demo.run = { id: test.id, keys: questions.map(([q, right]) => [q, right]) };
      return { id: test.id, title: test.title, questions: questions.map(([q, ...options]) => ({ q, o: shuffle(options) })) };
    }
    case 'test_done': {
      if (!demo.run) throw Object.assign(new Error('Начните тест заново'), { status: 400 });
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const review = demo.run.keys.map(([q, right], i) => ({ q, right, mine: answers[i], ok: answers[i] === right }));
      const score = review.filter(item => item.ok).length;
      const old = demo.tests[demo.run.id] || 0;
      demo.tests[demo.run.id] = Math.max(old, score);
      demo.run = null;
      return { score, total: review.length, review, improved:score>old };
    }
    case 'enc_get': {
      const type = body.t === 'd' ? 'd' : 'p';
      const index = Number(body.i);
      if (!Number.isInteger(index) || index < 0 || index >= ENC[type].length) throw Object.assign(new Error('Запись не найдена'), { status: 404 });
      if (!FREE[type].includes(index) && !vip) throw Object.assign(new Error('Запись доступна с VIP'), { status: 403 });
      return { item: ENC[type][index] };
    }
    case 'files': return { items: pdfs };
    case 'pdf_pages': return readPages(body.id,vip);
    case 'certificate': {
      const cert=makeCertificate(demo,body.id,body.name,Date.now(),true);
      demo.diplomas[body.id]={date:cert.date};
      return {demoPDF:cert.pdf.toString('base64'),date:cert.date,serial:cert.serial}
    }
    case 'pdf': {
      const file=pdfs.find(f=>f.id===body.id);
      if(!file || (file.vip&&!vip))throw Object.assign(new Error('Материал недоступен'),{status:403});
      const data=await readFile(resolve(root,'lib/pdf',file.id+'.pdf'));
      return {demoPDF:data.toString('base64')};
    }
    case 'tickets': return { items: demo.tickets };
    case 'ticket_new': {
      const ticket = { id: demo.tickets.length + 1, uid: demo.id, name: demo.name, text: String(body.text || ''), created: Date.now(), status: 'open', reply: '', photo: !!body.photo };
      demo.tickets.push(ticket);
      return { ok: 1 };
    }
    case 'promo': return { msg: `Демо-промокод ${String(body.code || '').toUpperCase()} принят` };
    case 'bookmark': {
      const key = String(body.key || '');
      demo.bookmarks = demo.bookmarks.includes(key) ? demo.bookmarks.filter(item => item !== key) : [...demo.bookmarks, key].slice(-100);
      return { bookmarks: demo.bookmarks };
    }
    case 'lb': return leaderboard([...neighbors.map(participant),...guests.map(guestNow)],demo,admin);

    case 'news': {
      const items = [...demo.news].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.created - a.created).map(n => ({ ...n, fresh: n.created > demo.newsSeen }));
      const unread = items.filter(n => n.fresh).length;
      demo.newsSeen = Math.max(demo.newsSeen, ...demo.news.map(n => n.created), 0);
      return { items, unread };
    }
    case 'news_badge': {
      const last = [...demo.news].sort((a, b) => b.created - a.created)[0];
      return { unread: demo.news.filter(n => n.created > demo.newsSeen).length, latest: last ? { id: last.id, title: last.title, emoji: last.emoji, created: last.created } : null };
    }
    case 'admin_news': return { items: [...demo.news].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.created - a.created) };
    case 'admin_news_save': {
      const title = String(body.title || '').trim(), text = String(body.text || '').trim();
      if (title.length < 3 || title.length > 100) throw Object.assign(new Error('Заголовок: от 3 до 100 символов'), { status: 400 });
      if (text.length < 3 || text.length > 4000) throw Object.assign(new Error('Текст: от 3 до 4000 символов'), { status: 400 });
      const emoji = String(body.emoji || '').trim().slice(0, 8) || '📰', id = Number(body.id);
      const style = ['plain', 'emerald', 'gold', 'rainbow', 'sunset', 'ocean', 'night'].includes(body.style) ? body.style : 'plain', layout = body.layout === 'bg' ? 'bg' : 'top', anim = body.anim !== false;
      let n;
      if (id) { n = demo.news.find(x => x.id === id); if (!n) throw Object.assign(new Error('Новость не найдена'), { status: 404 }); Object.assign(n, { title, text, emoji, pin: !!body.pin, style, layout, anim, edited: Date.now() }); }
      else { n = { id: Date.now(), title, text, emoji, pin: !!body.pin, style, layout, anim, img: false, created: Date.now() }; demo.news.push(n); }
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.img || ''));
      if (body.img && (!m || m[1].length > 600000)) throw Object.assign(new Error('Фото не подходит'), { status: 400 });
      if (m) { demo.newsImgs[n.id] = m[1]; n.img = true; n.imgv = Date.now(); }
      else if (body.delimg && n.img) { delete demo.newsImgs[n.id]; n.img = false; }
      return { items: demo.news };
    }
    case 'admin_news_pin': { const n = demo.news.find(x => x.id === Number(body.id)); if (n) n.pin = !n.pin; return { items: demo.news }; }
    case 'admin_news_del': demo.news = demo.news.filter(x => x.id !== Number(body.id)); return { items: demo.news };
    case 'admin_stats': return { users: 1, vip: vip ? 1 : 0, tickets: demo.tickets.length, promos: demo.promos.length };
    case 'admin_overview': return { users: 1, vip: vip ? 1 : 0, tickets: demo.tickets.length, promos: demo.promos.length, active: 1, active7: 1, new7: 1, lessonsDone: demo.progress.size, testsDone: Object.keys(demo.tests).length, top: [] };
    case 'admin_users': return { total: 1, items: [{ garden:participant(demo), id: demo.id, name: demo.name, vip_until: vip ? Date.now() + 30 * DAY : 0, done: demo.progress.size,certificates:certificates(demo), joined: Date.now() }] };
    case 'admin_promos': return { items: demo.promos };
    case 'admin_promo_new': {
      const promo = { ...body, used: 0, active: true, created: Date.now(), expires: 0 };
      demo.promos.unshift(promo);
      return { items: demo.promos };
    }
    case 'admin_promo_toggle': {
      const promo = demo.promos.find(item => item.code === body.code);
      if (promo) promo.active = !promo.active;
      return { items: demo.promos };
    }
    case 'admin_promo_del':
      demo.promos = demo.promos.filter(item => item.code !== body.code);
      return { items: demo.promos };
    case 'admin_tickets': return { items: demo.tickets };
    case 'admin_reply': {
      const ticket = demo.tickets.find(item => item.id === Number(body.id));
      if (ticket) { ticket.reply = body.text; ticket.status = 'closed'; }
      return { ok: 1 };
    }
    case 'admin_grant':
    case 'admin_user_act':
    case 'admin_broadcast':
      return body.action === 'admin_broadcast' ? { sent: 1, failed: 0, total: 1, next: null } : { ok: 1 };
    case 'admin_modes_get':
    case 'admin_modes_set':
    case 'admin_modes_open_all': {
      if (body.action === 'admin_modes_open_all') demo.modes = {};
      if (body.action === 'admin_modes_set') {
        if (!MODE_KEYS.includes(body.key)) throw Object.assign(new Error('Неизвестный раздел'), { status: 400 });
        demo.modes[body.key] = { off: !!body.off, msg: String(body.msg || '').trim().slice(0, 300) };
      }
      return { modes: Object.fromEntries(MODE_KEYS.map(k => [k, { off: !!demo.modes[k]?.off, msg: demo.modes[k]?.msg || '' }])), def: 'Технические работы. Скоро вернёмся!' };
    }
    case 'admin_bot_get': return { greeting: 'Привет, {name}! 🌿 Это локальный предпросмотр.', button: '🌱 Открыть Садовест' };
    case 'admin_bot_set':
    case 'admin_bot_reset':
    case 'admin_bot_test':
      return { ok: 1 };
    default:
      throw Object.assign(new Error('Неизвестное действие'), { status: 404 });
  }
}

function devScripts() {
  return `<script>
window.Telegram = { WebApp: {
  initData: 'local-preview',
  ready() {}, expand() {}, openLink(url) { window.open(url, '_blank', 'noopener'); },
  openTelegramLink(url) { window.open(url, '_blank', 'noopener'); },
  BackButton: { show() {}, hide() {}, onClick() {} }
} };
const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  if (url.pathname === '/api/rpc') {
    const headers = new Headers(init.headers || {});
    const params = new URLSearchParams(location.search);
    headers.set('x-preview-vip', params.get('vip') === '1' ? '1' : '0');
    headers.set('x-preview-admin', params.get('admin') === '1' ? '1' : '0');
    return nativeFetch(input, { ...init, headers });
  }
  if (url.hostname === 'geocoding-api.open-meteo.com') {
    return Promise.resolve(new Response(JSON.stringify({ results: [{ name: 'Москва', latitude: 55.75, longitude: 37.62 }] }), { headers: { 'content-type': 'application/json' } }));
  }
  if (url.hostname === 'api.open-meteo.com') {
    const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * 86400000).toISOString().slice(0, 10));
    const daily = {
      time: dates, weather_code: [1, 3, 45, 61, 71, 95, 2], temperature_2m_max: [20, 19, 17, 15, 1, 12, 20],
      temperature_2m_min: [11, 10, 9, 8, -4, 2, 11], apparent_temperature_max: [20, 18, 16, 14, 0, 10, 20],
      apparent_temperature_min: [10, 9, 8, 7, -6, 1, 10], precipitation_sum: [0, 0, 1.2, 4, 2, 8, 0],
      precipitation_probability_max: [5, 10, 25, 70, 80, 90, 5], wind_speed_10m_max: [3, 4, 5, 6, 3, 2, 3],
      wind_gusts_10m_max: [7, 8, 9, 12, 7, 5, 6], sunrise: dates.map(d => d + 'T04:30'), sunset: dates.map(d => d + 'T20:30'),
      sunshine_duration: [36000, 32400, 28800, 18000, 28800, 36000, 32400], uv_index_max: [4, 4, 3, 2, 3, 5, 4]
    };
    const hourly = { temperature_2m: Array.from({ length: 168 }, (_, i) => Math.round(daily.temperature_2m_min[Math.floor(i/24)] + (daily.temperature_2m_max[Math.floor(i/24)]-daily.temperature_2m_min[Math.floor(i/24)])*(1+Math.sin((i % 24 - 8)*Math.PI/12))/2)), precipitation_probability: Array.from({length:168},(_,i)=>daily.precipitation_probability_max[Math.floor(i/24)]) };
    const value = url.searchParams.has('current')
      ? { current: { temperature_2m: 18, relative_humidity_2m: 58, wind_speed_10m: 3, weather_code: 1 } }
      : { daily, hourly };
    return Promise.resolve(new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } }));
  }
  return nativeFetch(input, init);
};
new EventSource('/__events').addEventListener('message', () => location.reload());
</script>`;
}

function contentType(file) {
  return ({
    '.mp4':'video/mp4', '.ttf':'font/ttf',
    '.woff2': 'font/woff2',
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
  })[extname(file).toLowerCase()] || 'application/octet-stream';
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname === '/__events' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write(': connected\n\n');
    events.add(res);
    req.on('close', () => events.delete(res));
    return;
  }
  if (url.pathname === '/api/rpc') {
    if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
    try {
      return json(res, 200, await api(req, await readBody(req)));
    } catch (error) {
      return json(res, error.status || 400, { error: error.message || 'Ошибка предпросмотра', ...(error.extra || {}) });
    }
  }
  if (url.pathname === '/api/newsimg') {
    const b64 = demo.newsImgs[url.searchParams.get('id')];
    if (!b64) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'image/jpeg' });
    return res.end(Buffer.from(b64, 'base64'));
  }
  if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Method not allowed' });

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  } catch {
    return json(res, 400, { error: 'Некорректный путь' });
  }
  const file = resolve(publicRoot, `.${pathname}`);
  if (file !== publicRoot && !file.startsWith(`${publicRoot}${sep}`)) return json(res, 403, { error: 'Forbidden' });

  try {
    let data = await readFile(file);
    if (file === resolve(publicRoot, 'index.html')) {
      const html = data.toString('utf8').replace('<script src="https://telegram.org/js/telegram-web-app.js"></script>', '');
      const marker = '<script>\nconst tg=';
      if (!html.includes(marker)) return json(res, 500, { error: 'Не удалось установить локальный preview-режим в index.html' });
      data = Buffer.from(html.replace(marker, `${devScripts()}\n<script>\nconst tg=`));
    }
    if(file.endsWith('.mp4')){
      const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
      const from=m?Number(m[1]):0,to=m&&m[2]?Math.min(+m[2],data.length-1):data.length-1;
      if(from>to){res.writeHead(416,{'content-range':'bytes */'+data.length});return res.end()}
      res.writeHead(m?206:200,{'content-type':'video/mp4','accept-ranges':'bytes','content-length':to-from+1,...(m?{'content-range':'bytes '+from+'-'+to+'/'+data.length}:{})});
      return res.end(req.method==='HEAD'?undefined:data.subarray(from,to+1))
    }
    res.writeHead(200, { 'content-type': contentType(file), 'cache-control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    return res.end(data);
  } catch (error) {
    if (error.code === 'ENOENT') return json(res, 404, { error: 'Файл не найден' });
    console.error('Ошибка предпросмотра:', error);
    return json(res, 500, { error: 'Не удалось прочитать файл предпросмотра' });
  }
});

const watcher = watch(root, { recursive: true }, () => {
  for (const client of events) client.write('data: reload\n\n');
});
watcher.on('error', error => console.error('Ошибка отслеживания файлов:', error));

server.listen(port, '127.0.0.1', () => {
  console.log(`Локальный предпросмотр: http://127.0.0.1:${port}`);
  console.log('Демо-данные, мок API; для VIP и админки добавьте ?vip=1&admin=1');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    watcher.close();
    for (const client of events) client.end();
    server.close(() => process.exit(0));
  });
}
