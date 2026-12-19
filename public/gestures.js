(()=>{
 const tg=window.Telegram?.WebApp;
 try{if(!tg?.isVersionAtLeast||tg.isVersionAtLeast('7.7'))tg?.disableVerticalSwipes?.()}catch{}
 const active={passive:false,capture:true};
 const stop=e=>{if(e.cancelable)e.preventDefault()};
 for(const event of ['gesturestart','gesturechange','gestureend'])document.addEventListener(event,stop,active);
 document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)stop(e)},active);
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&['+','=','-','0','_'].includes(e.key))stop(e)
 },active);
 let x=0,y=0;
 document.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)return stop(e);
  x=e.touches[0].clientX;y=e.touches[0].clientY;
 },active);
 document.addEventListener('touchmove',e=>{
  if(e.touches.length!==1)return stop(e);
  const t=e.touches[0],dx=t.clientX-x,dy=t.clientY-y;
  x=t.clientX;y=t.clientY;
  if(!dy||Math.abs(dx)>Math.abs(dy))return;
  // Respect scrollable dialogs, long notes and nested readers before checking the page.
  for(let el=e.target;el&&el!==document.body;el=el.parentElement){
   if(el.scrollHeight>el.clientHeight&&/auto|scroll/.test(getComputedStyle(el).overflowY)){
    if(dy>0?el.scrollTop>0:el.scrollTop+el.clientHeight<el.scrollHeight-1)return;
    if(el.closest('dialog[open]'))return stop(e)
   }
  }
  const root=document.scrollingElement;
  if(root&&(dy>0?root.scrollTop<=0:root.scrollTop+root.clientHeight>=root.scrollHeight-1))stop(e)
 },active);
})();
