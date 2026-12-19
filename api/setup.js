import {botCommands} from '../lib/menu.js';
import { tg } from '../lib/core.js';
// Открыть один раз: https://ВАШ-САЙТ.vercel.app/api/setup?key=WEBHOOK_SECRET
export default async function handler(req, res) {
  if (!process.env.WEBHOOK_SECRET || req.query.key !== process.env.WEBHOOK_SECRET) return res.status(401).send('Неверный ключ');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const hook = await tg('setWebhook', { url: `https://${host}/api/bot`, secret_token: process.env.WEBHOOK_SECRET, allowed_updates: ['message','callback_query'] });
  await tg('setMyCommands', { commands: botCommands });
  await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Садовест', web_app: { url: `https://${host}` } } });
  res.json({ webhook: hook });
}
