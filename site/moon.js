'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'), music=$('#music'), sound=$('#sound'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
let cfg,tabStep=0,text='',musicWanted=false,videoPlaying=false,sceneAbort,raf=0,reactionRevision=0;
const vault='moon-xx:', stepNames=['welcome','one','two','three','reveal','letter','memories','final'];
const load=(n)=>{try{return sessionStorage.getItem(vault+n)}catch{return null}};
const save=(n,v)=>{try{sessionStorage.setItem(vault+n,String(v))}catch{}};
try{sessionStorage.removeItem(vault+'code')}catch{};
function el(tag,props={},val){const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='class')n.className=v;else n.setAttribute(k,v)}if(val!==undefined)n.textContent=val;return n}
function takeRand(seed){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function sky(){
 const rand=takeRand(82340), stars=$('.stars'), petals=$('.petals');
 for(let i=0;i<54;i++){const e=el('i',{class:'star'},i%18===0?'☾':i%9===0?'✦':'·');e.style.cssText='--x:'+rand()*100+'%;--y:'+rand()*100+'%;--a:'+(rand()*.65+.2)+';--s:'+(i%18===0?19:8+rand()*12)+'px;--d:'+(3+rand()*6)+'s;--delay:-'+rand()*6+'s';if(i%3===0)e.style.setProperty('--t','#d4b77d');stars.append(e)}
 for(let i=0;i<13;i++){const e=el('i',{class:'petal'});e.style.cssText='--x:'+rand()*100+'%;--y:-8%;--a:'+(rand()*.43+.12)+';--d:'+(15+rand()*16)+'s;--delay:-'+rand()*23+'s';petals.append(e)}
}
sky();
const mediaTypes={flowers:'jpg',portrait:'jpg',lion:'jpg',video:'mp4',card:'svg'};
function asset(name){
 const ext=mediaTypes[name];if(!ext)return Promise.reject(Error('Unknown media'));
 return Promise.resolve('/gift/'+name+'.'+ext)
}
async function openGift(){
 const note=$('#entry-note');
 stage.setAttribute('aria-busy','true');
 try{
  const response=await fetch('/gift/letter.json',{credentials:'omit'});
  if(!response.ok)throw Error('Missing gift');
  cfg=await response.json();if(cfg.version!==1)throw Error('Version');
  music.src='/link.mp3';sound.hidden=false;
  const last=Number(load('step'));show(Number.isInteger(last)&&last>=0&&last<stepNames.length?last:0,false);
 }catch{note.textContent='L’invitation n’a pas pu se charger. Réessaie dans un instant.'}
 finally{stage.setAttribute('aria-busy','false')}
}
openGift();
function audioUI(){sound.setAttribute('aria-pressed',String(musicWanted));sound.setAttribute('aria-label',musicWanted?'Mettre la musique en pause':'Lancer la musique');$('#sound-label').textContent=musicWanted?'Pause musique':'Musique'}
function playMusic(){if(!musicWanted||videoPlaying)return;music.play().catch(()=>audioUI())}
function audioToggle(){if(musicWanted){musicWanted=false;music.pause()}else{const v=$('#film');if(v&&!v.paused)v.pause();musicWanted=true;playMusic()}audioUI()}
sound.addEventListener('click',audioToggle);
for(const event of ['play','pause','error'])music.addEventListener(event,audioUI);
music.addEventListener('error',()=>{musicWanted=false;sound.title='La musique n’est pas disponible pour le moment.'});
function buttons(...children){const d=el('div',{class:'actions'});d.append(...children);return d}
function b(label,fn,cls=''){const e=el('button',{type:'button',class:cls},label);e.addEventListener('click',fn);return e}
function moon(cls=''){return el('div',{class:'orb '+cls,'aria-hidden':'true'})}
function over(label){return el('p',{class:'eyebrow'},label)}
function scene(which){return el('section',{class:'scene '+which,tabindex:'-1'})}
function flowers(s){
 if(!cfg.media.flowers)return;
 for(const side of ['', ' right']){const f=el('div',{class:'botanical'+side,'aria-hidden':'true'});s.append(f);asset('flowers','image/jpeg').then(src=>f.style.backgroundImage='url("'+src+'")').catch(()=>{})}
}
function show(next,focus=true){
 if(sceneAbort)sceneAbort.abort();const oldFilm=$('#film');if(oldFilm){oldFilm.pause();videoPlaying=false;playMusic()}sceneAbort=new AbortController();
 cancelAnimationFrame(raf);$('#burst').getContext('2d').clearRect(0,0,$('#burst').width,$('#burst').height);
 tabStep=next;save('step',next);
 let s=[welcome,one,two,three,reveal,letter,memories,final][next]();
 document.body.dataset.act=stepNames[next];stage.replaceChildren(s);if(next!==5)flowers(s);if(focus){window.scrollTo(0,0);s.focus({preventScroll:true})}
}
function welcome(){
 const s=scene('welcome'), start=()=>{musicWanted=true;playMusic();show(1)};
 const title=el('h1',{},'Moon, ');title.append(el('em',{},'Chapter XX'));
 s.append(moon(),over('Une invitation sous les étoiles'),title,el('p',{class:'script'},'Pour toi, Moon.'),el('p',{class:'prompt'},cfg.invitation),buttons(b('Oui',start,'primary'),b('Oui',start)));
 return s
}
function progress(i){
 const p=el('ol',{class:'moons','aria-label':'Question '+i+' sur 3'});
 for(let j=1;j<=3;j++){const e=el('li',{'aria-label':'Question '+j+(j<i?' terminée':''),class:j<i?'complete':''},j<i?'●':'☾');if(j===i)e.setAttribute('aria-current','step');p.append(e)}return p
}
function question(i,title){
 const s=scene('question');s.append(progress(i),over('Les trois questions · 0'+i+'/03'),el('h1',{},title));return s
}
function one(){
 const s=question(1,cfg.q1.title), choices=el('div',{class:'choices'}), answer=el('p',{class:'response',role:'status'}), joke=el('div'), advance=b('Question suivante →',()=>show(2),'primary');
 advance.hidden=true;
 cfg.q1.options.forEach(([label,reaction,ok])=>choices.append(b(label,()=>{
  answer.textContent=reaction;advance.hidden=!ok;
  const revision=++reactionRevision;
  joke.hidden=true;
  joke.replaceChildren();
  if(ok&&cfg.media.lion){
   asset('lion','image/jpeg').then(u=>{
    if(!joke.isConnected||revision!==reactionRevision)return;
    const frame=el('figure',{class:'surprise-frame'}),img=el('img',{class:'meme',alt:'Un personnage à dos de lion',src:u,width:'396',height:'704'});
    frame.append(img,el('figcaption',{},'Le carrosse était pris.'));
    joke.replaceChildren(frame);
    joke.hidden=false;
   }).catch(()=>{});
  }
  choices.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===label)));
 },'choice')));
 s.append(choices,answer,advance,joke);return s
}
function two(){
 const s=question(2,cfg.q2.title),grid=el('div',{class:'choices'}),feedback=el('p',{class:'response',role:'status'}),advance=b('Dernière question →',()=>show(3),'primary'),line=el('div',{class:'rapeseed','aria-hidden':'true'},'✿ ✦ ✿ ✿ ✧ ✿');
 line.hidden=true;advance.hidden=true;
 const rand=takeRand(217);line.replaceChildren();
 for(let i=0;i<34;i++){const f=el('span',{},i%3?'✿':'✽');f.style.cssText='--x:'+rand()*99+'%;--y:'+(29+rand()*65)+'%;--s:'+(8+rand()*14)+'px;--delay:-'+rand()*4+'s';line.append(f)}
 ['Épisode 1','Épisode 2','Épisode 3'].forEach((v,i)=>grid.append(b(v,()=>{
  const ok=i===1;line.hidden=!ok;advance.hidden=!ok;feedback.textContent=ok?cfg.q2.reaction:'Pas cette fois. Tu peux réessayer.';
  grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===v)));
 },'choice')));
 s.append(grid,feedback,line,advance);return s
}
async function shareAnswer(status){
 if(!text.trim()){status.textContent='Tu peux continuer sans partager.';return}
 try{
  if(navigator.share){await navigator.share({text});status.textContent=''}
  else if(navigator.clipboard){await navigator.clipboard.writeText(text);status.textContent='Réponse copiée. À toi de choisir à qui l’envoyer.'}
  else {status.textContent='Tu peux sélectionner et copier ton texte.'}
 }catch(e){if(e.name!=='AbortError')status.textContent='Rien n’a été envoyé. Tu peux continuer.'}
}
function three(){
 const s=question(3,cfg.q3.title), f=el('form'), field=el('textarea',{id:'impression',placeholder:cfg.q3.hint,maxlength:'1200',autocomplete:'off'});
 field.value=text;field.addEventListener('input',()=>{text=field.value});const status=el('p',{class:'note',role:'status'});const submit=el('button',{type:'submit',class:'primary'},'Confirmer ma réponse');f.addEventListener('submit',e=>{e.preventDefault();show(4);confetti()});
 f.append(el('label',{for:'impression'},'Ta réponse (facultative)'),field,submit,b('Partager moi-même ma réponse',()=>shareAnswer(status),'quiet'),el('p',{class:'note'},'Rien n’est envoyé automatiquement.'),status);s.append(f);return s
}
function reveal(){
 const s=scene('reveal'),env=b('',()=>{
  env.disabled=true;env.classList.add('open');s.classList.add('opening-letter');
  const signal=sceneAbort.signal;
  setTimeout(()=>{if(!signal.aborted)show(5)},reduce.matches?0:1050)
 },'unfold');
 env.setAttribute('aria-label','Ouvrir l’enveloppe : Pour toi, Moon.');
 env.append(el('span',{class:'letter-glow','aria-hidden':'true'}),el('span',{class:'note-edge','aria-hidden':'true'},'✧'),el('span',{class:'seal','aria-hidden':'true'},'☾'),el('span',{class:'address'},'Pour toi, Moon.'));
 s.append(moon('reveal-orb'),over('La nuit a gardé le meilleur'),el('h1',{},cfg.reveal[0]),el('p',{class:'script'},cfg.reveal[1]),env);return s
}
function confetti(){
 const canvas=$('#burst');if(reduce.matches)return;
 const d=Math.min(devicePixelRatio,2),w=innerWidth,h=innerHeight;canvas.width=w*d;canvas.height=h*d;const c=canvas.getContext('2d');c.scale(d,d);
 const rand=takeRand(3281),pieces=Array.from({length:104},(_,i)=>({vx:(rand()-.5)*w*1.35,vy:-(.22+rand()*.53)*h,s:8+rand()*13,a:rand()*8,r:(rand()-.5)*6,color:['#d4b77d','#427cff','#88b7ff','#d8dfec'][i%4],glyph:['☾','✦','❀'][i%3]}));
 const t0=performance.now();canvas.dataset.launched='true';
 function draw(now){const t=(now-t0)/1000;c.clearRect(0,0,w,h);for(const p of pieces){const x=w*.5+p.vx*t,y=h*.50+p.vy*t+h*.46*t*t;c.save();c.globalAlpha=Math.max(0,Math.min(1,(2.25-t)*2));c.translate(x,y);c.rotate(p.a+p.r*t);c.fillStyle=p.color;c.font=p.s+'px Georgia';c.fillText(p.glyph,0,0);c.restore()}
  if(t<2.25)raf=requestAnimationFrame(draw);else c.clearRect(0,0,w,h)
 }raf=requestAnimationFrame(draw)
}
function letter(){
 const s=scene('letter'),paper=el('article',{class:'sheet','aria-label':'Lettre d’anniversaire'});
 paper.append(over('Lettre sous le sceau de la lune'),el('h1',{class:'letter-title'},cfg.poem.title));
 cfg.poem.stanzas.forEach((line,i)=>{const verse=el('p',{class:'verse'},line);verse.style.setProperty('--verse-delay',(i*140+130)+'ms');paper.append(verse)});
 paper.append(el('div',{class:'sign','aria-hidden':'true'},'☾'));s.append(paper,b('Attends… ce n’est pas encore terminé.',()=>show(6),'primary'));return s
}
const archive=[
 {file:'portrait.jpg',alt:'Portrait au foulard noir',caption:'Ce regard-là.'},
 {file:'photo-1.jpg',alt:'Portrait en lumière chaude',caption:'Un autre regard, la même Moon.'},
 {file:'clip-1.mp4',poster:'clip-1.jpg',caption:'Les photos ne disent pas tout.'},
 {file:'photo-2.jpg',alt:'Portrait avec un filtre amusant',caption:'Celle-là, impossible de ne pas la garder.'},
 {file:'photo-3.jpg',alt:'Portrait au casque bleu',caption:'Dans ton monde.'},
 {file:'video.mp4',poster:'video.jpg',caption:'Le foulard rouge.'},
 {file:'photo-4.jpg',alt:'Portrait avec une moue',caption:'La moue avait aussi sa place.'},
 {file:'clip-2.mp4',poster:'clip-2.jpg',caption:'Encore quelques secondes.'},
 {file:'photo-5.jpg',alt:'Portrait au foulard bleu',caption:'Un dernier regard.'},
 {file:'clip-3.mp4',poster:'clip-3.jpg',caption:'Et celui-ci, pour finir.'}
];
const giftFile=name=>'/gift/'+name;
function memories(){
 const s=scene('memories'),deck=el('div',{class:'memory-deck',role:'region','aria-label':'Album des souvenirs'}),frame=el('figure',{class:'film-frame'}), viewport=el('div',{class:'film-viewport'}),cap=el('figcaption',{'aria-live':'polite'}), counter=el('output',{class:'film-counter','aria-live':'polite'}),status=el('p',{class:'note',role:'status'});
 let idx=Math.min(archive.length-1,Math.max(0,Number(load('memory'))||0)),start=null,film=null;
 const nav=el('div',{class:'film-nav'}),prev=b('Précédent',()=>move(-1)),next=b('Suivant',()=>move(1)),done=b('Voir la constellation',()=>show(7),'primary');
 function syncFilm(v){
  if(v!==film||!viewport.contains(v))return;
  const owns=!v.paused&&!v.ended&&!v.muted&&v.volume>0;
  if(owns){videoPlaying=true;music.pause()}
  else if(videoPlaying){videoPlaying=false;playMusic()}
  audioUI()
 }
 function paint(){
  if(film){const old=film;film=null;old.pause();old.removeAttribute('src');old.load();if(videoPlaying){videoPlaying=false;playMusic()}}
  viewport.replaceChildren();status.textContent='';
  const item=archive[idx];counter.textContent=String(idx+1).padStart(2,'0')+' / '+archive.length;
  cap.textContent=item.caption;prev.disabled=idx===0;next.disabled=idx===archive.length-1;save('memory',idx);
  const surface=el('div',{class:'developed'});
  if(item.poster){
   const poster=el('img',{src:giftFile(item.poster),alt:'',decoding:'async'});
   const play=b('Lire la vidéo',()=>{
    play.disabled=true;const v=el('video',{id:'film',controls:'',playsinline:'',preload:'none',poster:giftFile(item.poster),'aria-label':'Vidéo souvenir'});
    film=v;surface.replaceChildren(v);
    ['play','pause','ended','volumechange'].forEach(event=>v.addEventListener(event,()=>syncFilm(v)));
    v.addEventListener('error',()=>{syncFilm(v);status.textContent='La vidéo n’a pas pu se lancer. Tu peux continuer ou réessayer.';if(v===film)surface.append(b('Réessayer la vidéo',paint,'film-play'))});
    v.src=giftFile(item.file);v.play().catch(()=>{if(v===film){syncFilm(v);status.textContent='Appuie sur le bouton lecture de la vidéo pour la lancer.'}});
   },'film-play');
   surface.append(poster,play)
  }else{
   const img=el('img',{src:giftFile(item.file),alt:item.alt,decoding:'async'});
   img.addEventListener('error',()=>{if(surface.isConnected)status.textContent='Ce souvenir n’a pas pu s’afficher.'});
   surface.append(img)
  }
  viewport.append(surface)
 }
 function move(delta){const n=idx+delta;if(n>=0&&n<archive.length){idx=n;paint()}}
 viewport.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('video,button'))start=[e.touches[0].clientX,e.touches[0].clientY];else start=null},{passive:true});
 viewport.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];start=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.25)move(dx<0?1:-1)},{passive:true});
 viewport.addEventListener('touchcancel',()=>start=null,{passive:true});
 deck.addEventListener('keydown',e=>{if(e.target.closest('video'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}});
 nav.append(prev,counter,next);frame.append(viewport,cap);deck.append(frame,nav,status,done);
 s.append(over('Un album pour toi'),el('h1',{class:'memory'},'Les mille visages de Moon'),el('p',{class:'album-prologue'},'Et parce qu’une seule photo ne suffirait pas à raconter toutes tes facettes…'),deck);
 paint();return s
}
const svgNS='http://www.w3.org/2000/svg';
function art(tag,attrs){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
function final(){
 const s=scene('final'),sky=el('div',{class:'moon-chart'}),map=art('svg',{viewBox:'0 0 360 320','aria-hidden':'true',class:'star-map'}),points=[];
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2-Math.PI/2,r=i%3===0?1:0.91;points.push([180+131*r*Math.cos(a),152+116*r*Math.sin(a)])}
 const p=points.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
 map.append(art('polygon',{points:p,pathLength:'1',class:'star-trace'}));
 points.forEach(([x,y],i)=>{
  const star=art('path',{d:`M ${x} ${y-4} l 1.15 2.85 2.85 1.15 -2.85 1.15 -1.15 2.85 -1.15 -2.85 -2.85 -1.15 2.85 -1.15 z`,class:'moon-star','data-star':i+1,style:'--delay:'+i*48+'ms'});map.append(star)
 });
 const bouquet=art('svg',{viewBox:'0 0 360 320','aria-hidden':'true',class:'bloom-map'});
 for(const flip of [false,true]){
  const branch=art('g',{transform:flip?'translate(360 0) scale(-1 1)':'translate(0 0)'});
  branch.append(art('path',{d:'M23 317 Q58 274 64 232 T116 206 M65 260 Q74 233 96 233 M43 282 Q48 245 37 233',class:'bloom-stem'}));
  [[36,232,13],[96,233,10],[115,206,14],[62,259,9],[45,282,10],[81,240,7]].forEach(([x,y,r],j)=>{
   const wrap=art('g',{transform:`translate(${x} ${y})`});
   const bloom=art('g',{class:'bloom-flower',style:'--delay:'+(j*59+(flip?130:0))+'ms'});
   for(let j=0;j<5;j++)bloom.append(art('ellipse',{cx:0,cy:-r*.52,rx:r*.34,ry:r*.64,transform:'rotate('+j*72+')'}));
   bloom.append(art('circle',{r:r*.16,class:'blossom-heart'}));wrap.append(bloom);branch.append(wrap)
  });bouquet.append(branch)
 }
 const message=el('div',{class:'birthday-finale','aria-live':'polite'});message.hidden=true;
 const moonButton=b('',()=>{
  if(sky.classList.contains('blooming'))return;
  sky.classList.add('blooming');moonButton.setAttribute('aria-pressed','true');message.hidden=false
 },'moon-trigger');
 const crescent=art('svg',{viewBox:'0 0 100 100','aria-hidden':'true'});
 crescent.append(art('path',{d:'M59 8a43 43 0 1 0 31 63A37 37 0 0 1 59 8Z'}));moonButton.append(crescent);moonButton.setAttribute('aria-label','Toucher la lune pour faire fleurir le ciel');moonButton.setAttribute('aria-pressed','false');
 sky.append(map,bouquet,moonButton);
 const card=el('a',{class:'button',href:giftFile('card.svg'),download:'Moon-Chapter-XX.svg'},'Garder la carte · ↓');
 message.append(el('p',{class:'keepsake-note'},'Vingt ans, mille souvenirs, et encore tant de belles choses à vivre.'),el('p',{class:'script'},'Joyeux anniversaire, Moon.'),card);
 const links=el('div',{class:'links'});links.append(b('Revoir les souvenirs',()=>show(6),'quiet'),b('Relire ma lettre',()=>show(5),'quiet'),b('Recommencer l’expérience',()=>{text='';save('memory',0);musicWanted=false;music.pause();music.currentTime=0;show(0)},'quiet'));
 s.append(over('Vingt étoiles pour tes vingt ans'),el('h1',{class:'memory'},'La constellation de Moon'),sky,el('p',{class:'moon-instruction'},'Touche la lune.'),message,links);return s
}
