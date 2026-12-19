import {greet,esc,fmt,isVip,LESSONS} from './core.js';
const button=(text,action,style)=>({text,callback_data:'sv:'+action,...(style?{style}:{})});
export const pages=['start','begin','faq','help','profile','vip','news','contact'];
export function menu(page,u,cfg,host,news=[],admin=false){
 const open={text:cfg.button,web_app:{url:'https://'+host},style:'success'};
 const back=button('‹ Назад в меню','start','primary');
 const texts={
  start:greet(cfg.greeting,u.name)+'\n\n<b>Куда заглянем?</b>',
  begin:'🌱 <b>С чего начать?</b>\n\n1. Откройте СадоВест и укажите город, чтобы видеть местную погоду.\n\n2. В «Грядках» выберите культуру из каталога и укажите интервал полива.\n\n3. В «Уроках» нажмите «Доступные». После чтения ответьте на три вопроса.\n\n4. Сохраните полезные материалы звёздочкой. Они появятся в «Ещё → Избранное».',
  faq:'💬 <b>Часто задаваемые вопросы</b>\n\n<b>Что доступно без VIP?</b>\n25 уроков, включая 10 видеоуроков, грядки, календарь и открытые материалы.\n\n<b>Как изменить город?</b>\nНастройки → Город.\n\n<b>Как отменить полив?</b>\nГрядки → История поливов → Отменить последний полив.\n\n<b>Как пройти урок?</b>\nОтветьте правильно минимум на два вопроса из трёх. Повтор учитывается только один раз.\n\n<b>Куда ввести код?</b>\nВ профиле или командой /promo КОД.',
  profile:'👤 <b>'+esc(u.name)+'</b>\n\n'+(isVip(u)?'VIP до '+fmt(u.vip_until):'Базовый доступ')+'\nПройдено уроков — '+u.progress.length+' из '+LESSONS.length+'\nРастений — '+u.plants.length+'\nВ избранном — '+u.bookmarks.length,
  vip:'👑 <b>VIP-клуб</b>\n\n'+(isVip(u)?'Доступ активен до '+fmt(u.vip_until)+'\n\n':'')+'Все '+LESSONS.length+' уроков, полная энциклопедия, материалы PDF и помощь экспертов с фотографиями.\n\nОткройте «Ещё → VIP-клуб», чтобы оформить или продлить доступ.',
  news:'📰 <b>Новости СадоВеста</b>\n\n'+(news.length?news.slice(0,5).map(n=>'<b>'+esc(n.title)+'</b>\n'+esc(n.text.slice(0,300))+(n.text.length>300?'…':'')+'\n<i>'+fmt(n.created)+'</i>').join('\n\n'):'Пока публикаций нет.'),
  contact:'🌿 <b>Помощь эксперта</b>\n\nВ приложении откройте «Ещё → Поддержка». Там можно приложить фото и посмотреть ответы. Для отправки вопроса нужен VIP.\n\nВ чате используйте /support и сразу напишите вопрос.',
  help:'🧭 <b>Команды</b>\n/start — меню\n/begin — с чего начать\n/faq — частые вопросы\n/profile — профиль\n/news — новости\n/vip — клуб\n/promo КОД — активация\n/support вопрос — эксперт'+(admin?'\n\n<b>Администратор</b>\n/grant ID дни\n/newpromo КОД тип значение лимит дни\n/stats\n/reply ID текст':'')
 };
 const keys=page==='start'?[[open],[button('🌱 С чего начать?','begin','primary')],[button('💬 Часто задаваемые вопросы','faq','primary')],[button('📰 Новости','news'),button('👤 Профиль','profile')],[button('👑 VIP-клуб','vip','success'),button('🌿 Поддержка','contact')],[button('Все команды','help')]]:[[open],[back]];
 return {text:texts[page],reply_markup:{inline_keyboard:keys}};
}
