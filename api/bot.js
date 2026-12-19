import {verifyAward} from '../lib/documents.js';
import {menu,pages,botCommands} from '../lib/menu.js';
import { botCfg, tg, getUser, say, esc, admins, activate, newPromo, stats, newTicket, replyTicket, grantVip, withLock, LESSONS } from '../lib/core.js';

// Проверяем подписку только у уже настроенного вебхука СадоВеста.
let nextCheck = 0;
async function ensureButtons(host) {
  if (Date.now() < nextCheck) return;
  nextCheck = Date.now() + 30000;
  try {
    const info = await tg('getWebhookInfo', {});
    if (!info.ok || !info.result) throw Error();
    const hook = info.result;
    if (hook.url !== 'https://' + host + '/api/bot' || hook.has_custom_certificate) {
      console.warn('buttons: nonstandard webhook, unchanged');
      return;
    }
    const types = hook.allowed_updates;
    if (types?.length && !types.includes('callback_query')) {
      const result = await tg('setWebhook', {
        url: hook.url, secret_token: process.env.WEBHOOK_SECRET,
        allowed_updates: [...new Set([...types, 'message', 'callback_query'])],
        max_connections: hook.max_connections, drop_pending_updates: false
      });
      if (!result.ok) throw Error();
      console.info('buttons: callback_query enabled');
    }
    await tg('setMyCommands',{commands:botCommands});
    nextCheck = Date.now() + 600000;
  } catch { console.warn('buttons: webhook check failed'); }
}

async function press(cb, host) {
  const chat = cb.message?.chat;
  const page = typeof cb.data === 'string' && cb.data.startsWith('sv:') ? cb.data.slice(3) : '';
  const valid = chat?.type === 'private' && chat.id === cb.from?.id && pages.includes(page);
  const ack = tg('answerCallbackQuery', {
    callback_query_id: cb.id, ...(!valid ? {text:'Откройте новое меню командой /start'} : {})
  }).then(r => { if (!r.ok) console.warn('buttons: ack', r.error_code); })
    .catch(() => console.warn('buttons: ack failed'));
  try {
    if (!valid) return;
    const [u,cfg] = await Promise.all([
      withLock(cb.from.id, () => getUser(cb.from)), botCfg()
    ]);
    const payload = menu(page,u,cfg,host,admins().includes(String(u.id)));
    const result = await tg('editMessageText', {
      chat_id:chat.id, message_id:cb.message.message_id, parse_mode:'HTML', ...payload
    });
    if (result.ok || /not modified/i.test(result.description || '')) return;
    console.warn('buttons: edit failed',result.error_code);
    if (result.error_code === 400) {
      const sent = await say(chat.id,payload.text,{reply_markup:payload.reply_markup});
      if (sent.ok) return;
      if (sent.error_code === 400) await say(chat.id,payload.text.replace(/<[^>]*>/g,''),{parse_mode:undefined});
    }
  } catch {
    console.error('buttons: menu unavailable');
    await say(chat.id,'Не удалось открыть раздел. Попробуйте /start через минуту.');
  } finally { await ack; }
}

export default async function handler(req, res) {
  if (!process.env.WEBHOOK_SECRET || req.headers['x-telegram-bot-api-secret-token'] !== process.env.WEBHOOK_SECRET) return res.status(401).end();
  const cb=req.body?.callback_query;
  if (cb) {
    await press(cb,req.headers['x-forwarded-host']||req.headers.host);
    return res.json({ok:1});
  }
  const m = req.body?.message;
  try {
    if (m?.text && m.from) {
      if (m.chat.type === 'private' && /^\/start(?:@\w+)?(?:\s|$)/i.test(m.text.trim())) {
        await ensureButtons(req.headers['x-forwarded-host'] || req.headers.host);
      }
      await withLock(m.from.id, async () => {
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const cfg = await botCfg();
        const [cmd0, ...rest] = m.text.trim().split(/\s+/);
        const cmd = cmd0.split('@')[0].toLowerCase(), arg = rest.join(' ');
        const u = await getUser(m.from), chat = m.chat.id, adm = admins().includes(String(u.id));
        try {
          const page=cmd==='/support'&&!arg?'contact':cmd.slice(1);
          if(cmd.startsWith('/')&&pages.includes(page)){
            const payload=menu(page,u,cfg,host,adm);
            await say(chat,payload.text,m.chat.type==='private'?{reply_markup:payload.reply_markup}:{});
          }
          else if (cmd === '/verify') await say(chat,m.chat.type==='private'?await verifyAward(arg):'Проверяйте сертификат в личном чате с ботом.');
          else if (cmd === '/promo') { if (!arg) await say(chat, 'Использование: /promo КОД'); else await activate(u, arg); }
          else if (cmd === '/support') { await newTicket(u, arg); await say(chat, '✅ Тикет создан. Ответ в течение 1–2 часов.'); }
          else if (adm && cmd === '/grant') {
            const [id, d] = rest;
            if (!/^\d+$/.test(id || '')) throw new Error('Использование: /grant ID дни');
            await grantVip(id, d === undefined ? 30 : Number(d)); await say(chat, '✅ VIP выдан');
          }
          else if (adm && cmd === '/newpromo') { const [code, type, value, limit, days] = rest; await newPromo({ code, type, value, limit, days }); await say(chat, `✅ Промокод ${esc(code.toUpperCase())} создан`); }
          else if (adm && cmd === '/stats') { const s = await stats(); await say(chat, `👥 Пользователи: ${s.users}\n👑 VIP: ${s.vip}\n🎫 Тикеты: ${s.tickets}\n🏷 Промокоды: ${s.promos}`); }
          else if (adm && cmd === '/reply') {
            const [id, ...t] = rest;
            await replyTicket(id, t.join(' ')); await say(chat, '✅ Отправлено');
          }
        } catch (e) { await say(chat, '⚠️ ' + esc(e.message)); }
      });
    }
  } catch (e) { console.error(e); if (m?.chat?.id) await say(m.chat.id, '⚠️ Ошибка сервера: ' + esc(e.message)); }
  res.json({ ok: 1 });
}
