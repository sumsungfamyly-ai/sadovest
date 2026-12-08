// Заставка по сезону. Зима: winter.webp. Весна, лето, осень: положите в /img/splash/ файлы
// spring.webp, summer.webp, autumn.webp (вертикальные, 9:16). Пока файла нет, показывается прежняя заставка.
(function(){
  var s=document.getElementById('splash');if(!s)return;
  var q=/[?&]season=(winter|spring|summer|autumn)/.exec(location.search),m=new Date().getMonth();
  var season=q?q[1]:['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][m];
  var dir='/img/splash/';
  function show(){
    var w=season==='winter',h='';
    if(w){
      h='<i class="ss-win"></i><img class="ss-bf one" src="'+dir+'winter-bf1.webp" alt=""><img class="ss-bf two" src="'+dir+'winter-bf2.webp" alt=""><div class="ss-bar"><div id="spFill"></div></div>';
    }
    var snow='';if(w)for(var i=0;i<45;i++){var z=Math.random();snow+='<b class="ss-flake" style="left:'+Math.random()*100+'%;width:'+(3+z*5)+'px;height:'+(3+z*5)+'px;animation-duration:'+(9-z*4)+'s;animation-delay:-'+Math.random()*9+'s"></b>'}
    s.className='season';
    s.innerHTML='<div class="ss-blur" style="background-image:url('+dir+season+'.webp?v=2)"></div><div class="ss-art"><img class="ss-img" src="'+dir+season+'.webp?v=2" alt="Садовест">'+h+'</div>'+snow+(w?'':'<div class="ss-bar low"><div id="spFill"></div></div>');
  }
  document.head.insertAdjacentHTML('beforeend','<style>'
  +'#splash.season{background:#8db8e0}.ss-blur{position:absolute;inset:-30px;background-size:cover;background-position:center;filter:blur(18px)}'
  +'.ss-art{position:absolute;left:50%;top:50%;width:max(100vw,56.28vh);aspect-ratio:941/1672;transform:translate(-50%,-50%);animation:ssZoom 9s ease-out both}'
  +'@media(min-aspect-ratio:2/3){.ss-art{width:56.28vh}}'
  +'@keyframes ssZoom{from{transform:translate(-50%,-50%) scale(1.09)}to{transform:translate(-50%,-50%) scale(1)}}'
  +'.ss-art>*{position:absolute}.ss-img{inset:0;width:100%;height:100%}'
  +'.ss-bf{transform-origin:50% 60%}.ss-bf.one{left:76.09%;top:3.47%;width:15.09%;animation:ssFly 3.8s ease-in-out infinite,ssFlap .42s ease-in-out infinite alternate}'
  +'.ss-bf.two{left:65.57%;top:32.6%;width:12.43%;animation:ssFly 3.1s ease-in-out -1.4s infinite,ssFlap .36s ease-in-out infinite alternate}'
  +'@keyframes ssFly{33%{translate:-22% -18%;rotate:-8deg}66%{translate:12% -30%;rotate:7deg}}@keyframes ssFlap{to{scale:.55 1}}'
  +'.ss-win{left:84.5%;top:37.6%;width:11%;height:6.2%;border-radius:30%;background:radial-gradient(closest-side,rgba(255,196,80,.85),transparent);mix-blend-mode:screen;animation:ssGlow 2.4s ease-in-out infinite}'
  +'@keyframes ssGlow{50%{opacity:.25;transform:scale(1.35)}}'
  +'.ss-bar{left:15.9%;top:84%;width:67.6%;height:3.6%;padding:3px;border-radius:99px;background:#1d2420;box-shadow:0 0 0 2px #b9f27c}'
  +'.ss-bar.low{position:absolute;left:12%;width:76%;top:auto;bottom:9%;height:16px}'
  +'#splash.season #spFill{height:100%;width:0;border-radius:99px;background:repeating-linear-gradient(115deg,#8be32f 0 14px,#b6f65a 14px 28px);background-size:62px 100%;box-shadow:0 0 14px #a6ef4a;animation:ssStripe 1s linear infinite}'
  +'@keyframes ssStripe{to{background-position:62px 0}}'
  +'.ss-flake{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;opacity:.85;pointer-events:none;animation:ssFall linear infinite}'
  +'@keyframes ssFall{to{transform:translate(40px,105vh)}}'
  +'</style>');
  if(season==='winter')show();else{var t=new Image();t.onload=function(){if(document.body.contains(s)&&!s.classList.contains('hide'))show()};t.src=dir+season+'.webp?v=2'}
})();
