const $=i=>document.getElementById(i);
const nb=s=>s.replace(/([а-яё])-(?=[а-яё])/giu,'$1\u2011').replace(/(^|[\s«(])(а|в|во|и|к|ко|на|не|ни|но|о|об|от|до|за|из|по|с|со|у|вы|вам|вас|я|же|что|как|под|над|для|без|при)\s/giu,'$1$2\u00a0').replace(/(^|[\s«(])(а|в|и|к|на|не|но|о|от|до|за|из|по|с|у|вы)\s/giu,'$1$2\u00a0');
const KEY='pf-kot-v2',ENDS=Object.keys(STORY).filter(k=>STORY[k].end);
let found=[];try{found=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
let st={k:'start',n:{food:55,nap:60,fun:30,love:60}},side=0;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,shots=[...document.querySelectorAll('.shot')];
// У кадров из PUP герои вынесены в отдельные слои, а сам кадр показывает пустую комнату
const PUP={},DR={ring:1,salat:1,myshi:1,dark:1,santa:1,lap:1},src=k=>`img/${(STORY[k].end||DR[k])&&st.dress?'d_':''}${STORY[k].img||k}${PUP[STORY[k].img||k]?'_bg':''}.jpg`;
let first=1,pt;function show(k){const s=STORY[k],u=src(k),im=shots[side^=1],old=shots[side^1];
 im.onload=()=>{if(st.k!==k)return;romb(k,im);pup(k,im,1);im.classList.add('on');old.classList.remove('on');$('blur').style.backgroundImage=`url(${u})`;
  if(s.zoom){const[x,y,z]=s.zoom;im.style.transformOrigin=`${x}% ${y}%`;setTimeout(()=>{if(st.k===k){const Z=`scale(${innerWidth<760?z*.8:z})`;im.style.transform=Z;$('rombs').style.transform=Z}},still?0:700)}};
 $('rombs').classList.remove('on','in');$('pup').classList.remove('on');im.style.transition=first?'none':'opacity .6s';im.style.transform='none';void im.offsetWidth;if(!first)im.style.transition='';first=0;im.alt=s.h;im.src=u}
// Объёмный ромбик: шестигранная двойная пирамида из 12 треугольников, крутится вокруг своей оси поверх нарисованного
function romb(k,im){const B=$('rombs'),s=STORY[k],L=ROMB[((s.end||DR[k])&&st.dress?'d_':'')+(s.img||k)]||ROMB[s.img||k]||[];B.textContent='';B.style.transition='none';B.style.transform=im.style.transform||'none';B.style.transformOrigin=s.zoom?`${s.zoom[0]}% ${s.zoom[1]}%`:'';void B.offsetWidth;B.style.transition='';
 const W=B.clientWidth,H=B.clientHeight,iw=im.naturalWidth,ih=im.naturalHeight,cs=getComputedStyle(im),[px,py]=cs.objectPosition.split(' ').map(v=>parseFloat(v)/100),f=cs.objectFit==='cover'?Math.max(W/iw,H/ih):Math.min(W/iw,H/ih),ox=(W-iw*f)*px,oy=(H-ih*f)*py;
 for(const[cx,cy,w,h]of L){const R=w/100*iw*f*1.08/1.732,hh=h/100*ih*f*1.08/2,ap=R*.866,sl=Math.hypot(hh,ap),th=Math.atan(ap/hh)*180/Math.PI,e=document.createElement('div'),d=document.createElement('div');
  e.className='romb';e.style.cssText=`left:${ox+cx/100*iw*f}px;top:${oy+cy/100*ih*f}px;--g:${hh*1.5}px`;
  for(let i=0;i<12;i++){const t=i<6,a=i%6,l=[66,54,42,36,46,58][a]-(t?0:9),v=document.createElement('i');
   v.style.cssText=`width:${R}px;height:${sl}px;margin:${t?-sl:0}px 0 0 ${-R/2}px;transform-origin:50% ${t?100:0}%;transform:rotateY(${a*60}deg) translateZ(${ap}px) rotateX(${t?th:-th}deg);clip-path:polygon(${t?'50% 0,100% 100%,0 100%':'0 0,100% 0,50% 100%'});background:hsl(108 92% ${l}%)`;d.append(v)}
  e.append(d);B.append(e)}B.classList.add('on')}
// Марионетка: части героев лежат слоями поверх пустой комнаты и двигаются стилями (вход, покачивание, хвост, голова)
function pup(k,im,build){const P=$('pup'),s=STORY[k];if(!PUP[s.img||k]){P.textContent='';return}
 const B=$('stage'),W=B.clientWidth,H=B.clientHeight,iw=im.naturalWidth,ih=im.naturalHeight,cs=getComputedStyle(im),[px,py]=cs.objectPosition.split(' ').map(v=>parseFloat(v)/100),f=cs.objectFit==='cover'?Math.max(W/iw,H/ih):Math.min(W/iw,H/ih);
 P.style.cssText=`left:${(W-iw*f)*px}px;top:${(H-ih*f)*py}px;width:${iw*f}px;height:${ih*f}px`;if(!build)return;
 const walk=!s.img;
 P.className=walk?'in':'';P.innerHTML=`<div class="pw"><i></i><img src="img/p_w_body.webp" alt=""><img src="img/p_w_head.webp" alt="" class="pwh"></div><div class="pc"><i></i><img src="img/p_c_tail.webp" alt="" class="pct"><img src="img/p_c_body.webp" alt="" class="pcb"><img src="img/p_c_head.webp" alt="" class="pch"></div>`;
 void P.offsetWidth;P.classList.add('on');if(walk)$('rombs').classList.add('in')}
function bars(){$('needs').innerHTML=Object.keys(NEEDS).map(k=>`<div>${NEEDS[k]}<span class="bar"><i style="width:${st.n[k]}%;background:${st.n[k]<35?'#e0a92e':'#4fae3a'}"></i></span></div>`).join('')}
const mood=()=>{const n=st.n,m=Object.keys(n).sort((a,b)=>n[a]-n[b])[0];return n[m]>=60?'Счастлив':{food:'Голоден',nap:'Сонный',fun:'Задумал',love:'Скучает'}[m]};
// Наряд хозяйка выбирает посреди вечера: naryad это обычная сцена сюжета (19:40), в неё ведут кнопки про зеркало, из неё игра идёт к накрытому столу (salat). После выбора платья все дальнейшие кадры идут в платье (файлы d_*)
// Счётчик прохождений: отмечаем в pf-go, какая сцена открыта и из какой в неё пришли. Без имён: только случайная метка браузера, чтобы считать людей, а не нажатия. Считаем только на странице для людей
let pid='';try{pid=localStorage.getItem('pf-kot-id')||'';if(!pid){pid=Math.random().toString(36).slice(2,12);localStorage.setItem('pf-kot-id',pid)}}catch{}
const mark=(k,from)=>{if(location.hostname!=='petflat-pro.github.io')return;try{fetch('https://pf-go.petflat-pro.workers.dev/api/step',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({k,from,id:pid,dress:st.dress}),keepalive:true}).catch(()=>{})}catch{}};
function go(k,d={}){if(k==='start'){st.dress=null;st.fr=0;st.next=null}
 const s=STORY[k];if(!s)return;mark(k,k==='start'?'':st.k);st.k=k;if(innerWidth<760)scrollTo({top:0,behavior:'smooth'});for(const i in d)st.n[i]=Math.max(5,Math.min(100,st.n[i]+d[i]));
 show(k);$('clock').textContent=s.t||(s.end?'00:00':$('clock').textContent||'19:50');$('ttl').textContent=nb(s.h);if(k==='cats3')st.fr=3;if(k==='cats4')st.fr=4;$('txt').textContent=nb((st.note||'')+s.p+(st.fr&&s.g?' '+s.g:'')+(st.fr===4&&s.g5?' '+s.g5:''));$('zvuk').textContent=nb(s.z);st.note='';bars();$('mood').textContent=mood();
 const p=$('push');p.hidden=true;if(s.push){const[i,h,t]=s.push;p.innerHTML=`<img src="img/t_${i}.png" alt=""><div><b>${h}</b>${nb(t)}</div>`;p.classList.remove('min');p.hidden=false;clearTimeout(pt);pt=setTimeout(()=>innerWidth<760&&p.classList.add('min'),5000)}
 const A=$('acts');A.textContent='';const add=(t,f,c)=>{const b=document.createElement('button');b.textContent=nb(t);b.onclick=f;if(c)b.className=c;A.append(b)};
 if(s.end){if(!found.includes(k)){found.push(k);try{localStorage.setItem(KEY,JSON.stringify(found))}catch{}}
  if(s.wish)add('Загадать желание',openMail,'main');add('Сыграть ещё раз',()=>{st.n={food:55,nap:60,fun:30,love:60};go('start')})}
 else for(const[t,to,x,n]of s.a){if(to[0]==='@'){add(t,()=>{st.dress=to==='@dress'?1:0;st.note=st.dress?'Хозяйка переоделась в платье и накрыла стол. ':'Хозяйка осталась в пижаме и накрыла стол. ';go('salat',x)});new Image().src='img/salat.jpg';new Image().src='img/d_salat.jpg'}else{add(t,()=>{st.note=n||'';go(to,x)});new Image().src=src(to)}}
 fit()}
// На телефоне первые две кнопки стоят рядом: если подпись не входит в две строки, кегль кнопок уменьшается (не ниже 13)
const fit=()=>{$('stage').style.bottom='';const A=$('acts'),B=[...A.children].slice(0,2);A.style.fontSize='';if(innerWidth>=760||B.length<2)return;for(let f=16;f>=13;f--){A.style.fontSize=f+'px';if(B.every(b=>b.scrollHeight<=Math.max(46,f*2.4+19)))break}};addEventListener('resize',()=>{fit();const im=shots[side];if(im.naturalWidth){romb(st.k,im);pup(st.k,im)}});document.fonts?.ready.then(fit);
$('push').onclick=()=>$('push').classList.toggle('min');
// Письмо
// У каждого гостя свой документ wishes/<id> со списком желаний: чужие он не видит, владелец страницы видит все
let db=null,me=null,busy=0;(async()=>{try{const u=await self.claude?.use?.('user');me=u?await u.id():null;db=me?await self.claude.use('db'):null}catch{}})();
async function save(w){const d=db.doc('wishes/'+me),s=await d.get(),items=s.exists?[...(s.data().items||[])]:[];items.push({text:w,ending:st.k,at:new Date().toISOString()});await d.set({items:items.slice(-50)})}
function openMail(){$('mail').hidden=false;$('letter').hidden=false;$('env').hidden=true;$('mh').textContent='Письмо Деду Морозу';$('mn').textContent='';$('mp').textContent=nb('Куранты бьют, самое время. Чего вы хотите в новом году?');
 for(const i of['wish','send','mn'])$(i).hidden=false;$('wish').focus()}
$('close').onclick=()=>$('mail').hidden=true;addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)$('mail').hidden=true});
$('letter').onsubmit=async e=>{e.preventDefault();const w=$('wish').value.trim();if(!w){$('wish').focus();return}if(busy)return;busy=1;$('send').textContent='Запечатываем…';let ok=false;
 // Желание уходит в общий список pf-go (его читает команда на /wishes); внутри Claude, где внешние адреса закрыты, запасной путь в базу страницы
 for(let i=0;i<2&&!ok;i++){if(i)await new Promise(r=>setTimeout(r,900));try{const r=await fetch('https://pf-go.petflat-pro.workers.dev/api/wish',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({text:w,ending:st.k}),signal:AbortSignal.timeout(10000)});ok=r.ok}catch{}}
 if(!ok)try{if(db&&me){await Promise.race([save(w),new Promise((_,r)=>setTimeout(r,10000))]);ok=true}}catch{}
 $('send').textContent='Отправить';busy=0;
 if(!ok){$('mn').textContent=nb('Письмо не ушло: связь с почтой Деда Мороза пропала. Текст остался здесь, попробуйте ещё раз.');return}
 $('letter').hidden=true;const v=$('env');v.hidden=false;
 const tick=setInterval(()=>{const r=v.getBoundingClientRect(),f=document.createElement('i');f.className='fl';f.style.left=r.left+r.width/2+(Math.random()*24-12)+'px';f.style.top=r.top+r.height/2+'px';$('mail').append(f);setTimeout(()=>f.remove(),1600)},70);
 setTimeout(()=>{clearInterval(tick);v.hidden=true;$('wish').value='';for(const i of['wish','send','mn'])$(i).hidden=true;$('mh').textContent='Письмо улетело';$('mp').textContent=nb('Хозяйка проводила конверт взглядом до самой луны. Дед Мороз получит его к утру.');$('letter').hidden=false},still?300:3700)};
// Снег
const c=$('snow'),x=c.getContext('2d'),F=Array.from({length:46},()=>[Math.random(),Math.random(),Math.random()*1.8+.8,Math.random()*.0009+.0004]);
function snow(){c.width=innerWidth;c.height=innerHeight;x.fillStyle='rgba(255,255,255,.6)';for(const f of F){f[1]=(f[1]+f[3])%1;f[0]=(f[0]+Math.sin(f[1]*20)*.0003+1)%1;x.beginPath();x.arc(f[0]*c.width,f[1]*c.height,f[2],0,7);x.fill()}if(!still)requestAnimationFrame(snow)}snow();
self.igra={go};
const boot=d=>{if(d?.st)st=d.st;if(d?.w)$('wish').value=d.w;go(st.k)};const h=self.claude?.hot;h?.snapshot?.(()=>({st,w:$('wish').value}));h?.ready?h.ready(boot):boot(h?.data);
