import {menu,pages} from '../lib/menu.js';
import { listNews } from '../lib/news.js';
import { botCfg, tg, getUser, say, esc, admins, activate, newPromo, stats, newTicket, replyTicket, grantVip, withLock, LESSONS } from '../lib/core.js';

export default async function handler(req, res) {
  if (!process.env.WEBHOOK_SECRET || req.headers['x-telegram-bot-api-secret-token'] !== process.env.WEBHOOK_SECRET) return res.status(401).end();
  const cb=req.body?.callback_query;
  if(cb){
    const chat=cb.message?.chat,page=String(cb.data||'').slice(3);
    await tg('answerCallbackQuery',{callback_query_id:cb.id}).catch(()=>{});
    if(chat?.type==='private'&&chat.id===cb.from.id&&cb.data?.startsWith('sv:')&&pages.includes(page)){
      try{
        const host=req.headers['x-forwarded-host']||req.headers.host;
        const [u,cfg,items]=await Promise.all([withLock(cb.from.id,()=>getUser(cb.from)),botCfg(),page==='news'?listNews():[]]);
        const payload=menu(page,u,cfg,host,items,admins().includes(String(u.id)));
        const result=await tg('editMessageText',{chat_id:chat.id,message_id:cb.message.message_id,parse_mode:'HTML',...payload});
        if(!result.ok&&!/not modified/.test(result.description||'')){
          if(/can't be edited|message to edit not found/i.test(result.description||''))await say(chat.id,payload.text,{reply_markup:payload.reply_markup});
          else console.error(result.description);
        }
      }catch(e){console.error(e)}
    }
    return res.json({ok:1});
  }
  const m = req.body?.message;
  try {
    if (m?.text && m.from) {
      await withLock(m.from.id, async () => {
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const cfg = await botCfg();
        const [cmd0, ...rest] = m.text.trim().split(/\s+/);
        const cmd = cmd0.split('@')[0].toLowerCase(), arg = rest.join(' ');
        const u = await getUser(m.from), chat = m.chat.id, adm = admins().includes(String(u.id));
        try {
          const page=cmd==='/support'&&!arg?'contact':cmd.slice(1);
          if(cmd.startsWith('/')&&pages.includes(page)){
            const payload=menu(page,u,cfg,host,page==='news'?await listNews():[],adm);
            await say(chat,payload.text,m.chat.type==='private'?{reply_markup:payload.reply_markup}:{});
          }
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
