{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const ROOT=window.ROOT||'';
const top=$('#top'), prog=$('#prog'), totop=$('.totop');

/* header: solid on scroll (home), reading progress, to-top */
const onScroll=()=>{
  const y=scrollY;
  top.classList.toggle('solid',y>40);
  totop&&totop.classList.toggle('show',y>900);
  if(document.body.classList.contains('reading')&&prog){
    const h=document.documentElement.scrollHeight-innerHeight;
    prog.style.width=(h>0?Math.min(100,y/h*100):0)+'%';
  }
};
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* mobile menu + princes dropdown */
const nav=$('#nav'), mbtn=$('#mbtn');
mbtn&&mbtn.addEventListener('click',()=>{const o=nav.classList.toggle('open');top.classList.toggle('nav-open',o);mbtn.setAttribute('aria-expanded',o);});
$$('.dd').forEach(dd=>{
  const b=$('.ddb',dd);
  b.addEventListener('click',e=>{e.stopPropagation();const o=dd.classList.toggle('open');b.setAttribute('aria-expanded',o);});
  if(matchMedia('(hover:hover) and (min-width:1021px)').matches){
    let t;dd.addEventListener('mouseenter',()=>{clearTimeout(t);dd.classList.add('open')});
    dd.addEventListener('mouseleave',()=>{t=setTimeout(()=>dd.classList.remove('open'),180)});
  }
});
document.addEventListener('click',e=>{$$('.dd.open').forEach(d=>{if(!d.contains(e.target))d.classList.remove('open')})});

/* search */
const sw=$('#search'), sq=$('#sq'), sres=$('#sres');
let idx=null, act=-1; const EN=document.documentElement.lang==='en';
const norm=s=>s.replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase();
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function openSearch(){
  sw.hidden=false;document.body.style.overflow='hidden';sq.focus();
  if(!idx){try{const r=await fetch(ROOT+(EN?'assets/search-en.json':'assets/search.json'));idx=await r.json();idx.forEach(d=>{d.n=norm(d.p+' '+d.s+' '+d.x)})}catch(e){idx=[]} }
  run();
}
function closeSearch(){sw.hidden=true;document.body.style.overflow='';}
function snippet(x,terms){
  const nx=norm(x);let i=-1;for(const t of terms){i=nx.indexOf(t);if(i>-1)break}
  let s=Math.max(0,i-60), part=x.slice(s,s+200);
  let h=esc(part);
  for(const t of terms){ if(!t)continue;
    // highlight on the original text by scanning normalized positions
    const np=norm(part);let out='',last=0,k;
    while((k=np.indexOf(t,last))>-1){out+=esc(part.slice(last,k))+'<mark>'+esc(part.slice(k,k+t.length))+'</mark>';last=k+t.length}
    if(last){h=out+esc(part.slice(last));break}
  }
  return (s?'… ':'')+h+' …';
}
function run(){
  const q=norm(sq.value.trim());act=-1;
  if(!q){sres.innerHTML=EN?'<div class="none">Type a name, battle or year, e.g. Affas, Shinanah, 1347</div>':'<div class="none">اكتب اسماً أو وقعة أو سنة، مثل: عفاس، الشنانة، 1347</div>';return}
  const terms=q.split(/\s+/).filter(Boolean);
  const hits=(idx||[]).map(d=>{let sc=0;for(const t of terms){if(!d.n.includes(t))return null;if(norm(d.s).includes(t))sc+=5;if(norm(d.p).includes(t))sc+=3;sc+=1}return[sc,d]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,30);
  sres.innerHTML=hits.length?hits.map(([,d])=>`<a href="${ROOT}${d.u}"><small>${esc(d.p)}</small><b>${esc(d.s)}</b><p>${snippet(d.x,terms)}</p></a>`).join(''):(EN?'<div class="none">No results. Try another word.</div>':'<div class="none">لا توجد نتائج. جرّب كلمة أخرى.</div>');
}
if(sw){
  sq.addEventListener('input',run);
  $('#sbtn').addEventListener('click',openSearch);
  $$('[data-open-search]').forEach(b=>b.addEventListener('click',openSearch));
  $('#sclose').addEventListener('click',closeSearch);
  sw.addEventListener('click',e=>{if(e.target===sw)closeSearch()});
  sq.addEventListener('keydown',e=>{
    const a=$$('a',sres);if(!a.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();act=(act+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;a.forEach((x,i)=>x.classList.toggle('act',i===act));a[act].scrollIntoView({block:'nearest'})}
    if(e.key==='Enter'){(a[act]||a[0]).click()}
  });
  sres.addEventListener('click',e=>{if(e.target.closest('a'))closeSearch()});
}
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();openSearch()}
  if(e.key==='Escape'){if(sw&&!sw.hidden)closeSearch();closeLB();hidePop()}
});

/* table of contents: highlight current section */
const tl=$$('.toc a');
if(tl.length&&'IntersectionObserver'in window){
  const map=new Map(tl.map(a=>[decodeURIComponent(a.hash.slice(1)),a]));
  const io=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){tl.forEach(a=>a.classList.remove('on'));const a=map.get(en.target.id);a&&a.classList.add('on')}})},{rootMargin:'-90px 0px -70% 0px'});
  $$('.prose h3[id]').forEach(h=>io.observe(h));
}

/* footnote popovers */
const pop=$('#pop');
function hidePop(){pop&&(pop.hidden=true)}
$$('sup.fn a').forEach(a=>{
  a.addEventListener('click',e=>{
    if(!pop)return;e.preventDefault();e.stopPropagation();
    if(!pop.hidden&&pop.dataset.for===a.id){hidePop();return}
    pop.textContent=a.dataset.note;pop.dataset.for=a.id;pop.hidden=false;
    const r=a.getBoundingClientRect(), w=Math.min(340,innerWidth-24);
    pop.style.width=w+'px';
    let x=r.left+scrollX+r.width/2-w/2;x=Math.max(12,Math.min(x,scrollX+innerWidth-w-12));
    pop.style.left=x+'px';pop.style.top=(r.bottom+scrollY+8)+'px';
  });
});
document.addEventListener('click',e=>{if(pop&&!pop.hidden&&!pop.contains(e.target))hidePop()});

/* lightbox with zoom & pan */
const lb=$('#lb'), li=lb&&$('.lbs img',lb), lc=lb&&$('.lbc',lb);
let list=[],cur=0,z=1,px=0,py=0,drag=null;
function capOf(img){if(img.dataset.cap)return img.dataset.cap;const f=img.closest('figure');const c=f&&(f.classList.contains('gi')?f.querySelector('figcaption span'):f.querySelector('figcaption'));return c?c.innerText.replace(/\s*\n+\s*/g,' — ').trim():(img.alt||'')}
function show(i){cur=(i+list.length)%list.length;const im=list[cur];li.src=im.dataset.full||im.src;li.alt=im.alt;lc.textContent=capOf(im);reset()}
function reset(){z=1;px=py=0;apply();lb.classList.remove('z')}
function apply(){li.style.transform=`translate(${px}px,${py}px) scale(${z})`}
function openLB(img){const g=img.dataset.g;list=g?$$('img.zoomable[data-g="'+g+'"]'):$$('img.zoomable').filter(x=>(x.offsetParent!==null||x.closest('.phead-img'))&&!x.dataset.g);cur=Math.max(0,list.indexOf(img));lb.hidden=false;document.body.style.overflow='hidden';show(cur)}
function closeLB(){if(lb&&!lb.hidden){lb.hidden=true;document.body.style.overflow='';li.src=''}}
if(lb){
  document.addEventListener('click',e=>{const im=e.target.closest('img.zoomable');if(im){e.preventDefault();openLB(im)}});
  $('.lbx',lb).addEventListener('click',closeLB);
  $('.lbp',lb).addEventListener('click',()=>show(cur-1));
  $('.lbq',lb).addEventListener('click',()=>show(cur+1));
  const st=$('.lbs',lb);
  st.addEventListener('click',e=>{if(drag&&drag.moved)return;if(e.target===st){closeLB();return}
    if(z===1){z=2.4;const r=li.getBoundingClientRect();px=(r.left+r.width/2-e.clientX)*1.4;py=(r.top+r.height/2-e.clientY)*1.4;lb.classList.add('z')}else{reset();return}apply()});
  st.addEventListener('wheel',e=>{e.preventDefault();z=Math.min(5,Math.max(1,z*(e.deltaY<0?1.15:.87)));if(z===1){px=py=0}lb.classList.toggle('z',z>1);apply()},{passive:false});
  st.addEventListener('pointerdown',e=>{if(z>1){drag={x:e.clientX-px,y:e.clientY-py,moved:false};st.setPointerCapture(e.pointerId)}else drag=null});
  st.addEventListener('pointermove',e=>{if(drag&&z>1){px=e.clientX-drag.x;py=e.clientY-drag.y;drag.moved=true;apply()}});
  st.addEventListener('pointerup',()=>{setTimeout(()=>{drag=null},0)});
  let sx=0;st.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
  st.addEventListener('touchend',e=>{if(z>1)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>60)show(cur+(d>0?-1:1))});
  document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='ArrowLeft')show(cur+1);if(e.key==='ArrowRight')show(cur-1)});
}

/* documents filter */
$$('.chip').forEach(c=>c.addEventListener('click',()=>{
  $$('.chip').forEach(x=>x.classList.toggle('on',x===c));
  const f=c.dataset.f;$$('.gi').forEach(g=>g.classList.toggle('hide',f!=='all'&&!g.dataset.who.split('|').includes(f)));
}));


/* source library filters */
const grid=$('.srcgrid');
if(grid){
  const cards=$$('.src',grid),q=$('#lq'),cnt=$('#lcount'),empty=$('.lempty');let T='all',C='all';
  const norm=s=>s.replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
  function run(){const k=norm(q.value.trim());let n=0;
    cards.forEach(c=>{const ok=(T==='all'||c.dataset.t.split(' ').includes(T))&&(C==='all'||c.dataset.c===C)&&(!k||norm(c.dataset.q).includes(k));c.hidden=!ok;if(ok)n++});
    cnt.textContent=EN?(n+' sources'):(n+' مصدراً');empty.hidden=n>0}
  $$('.lchip').forEach(b=>b.addEventListener('click',()=>{T=b.dataset.t;$$('.lchip').forEach(x=>x.classList.toggle('on',x===b));run();history.replaceState(null,'',T==='all'?location.pathname:'#t='+T)}));
  $$('.cchip').forEach(b=>b.addEventListener('click',()=>{C=b.dataset.c;$$('.cchip').forEach(x=>x.classList.toggle('on',x===b));run()}));
  q.addEventListener('input',run);
  const m=location.hash.match(/^#t=(\w+)/);if(m){const b=$('.lchip[data-t="'+m[1]+'"]');if(b){b.click();b.scrollIntoView({block:'nearest',inline:'center'})}}
  else if(/^#s\d+$/.test(location.hash)){const a=$(location.hash);if(a){a.classList.add('flash')}}
  run();
}

/* lineage: grid lines height */
const lanes=$('.lanes');if(lanes){const set=()=>lanes.style.setProperty('--h',(lanes.offsetHeight-40)+'px');set();addEventListener('resize',set)}
}

(function(){var d=new Date();var t;try{t=d.toLocaleDateString('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'})+' ('+d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',year:'numeric'})+')';}catch(e){t=d.toISOString().slice(0,10);}
document.querySelectorAll('.cdate').forEach(function(e){e.textContent=t;});
document.querySelectorAll('.citecp').forEach(function(b){b.addEventListener('click',function(){var p=b.parentNode.querySelector('.citetx');var x=p?p.textContent:'';(navigator.clipboard?navigator.clipboard.writeText(x):Promise.reject()).then(function(){b.textContent='تم النسخ';setTimeout(function(){b.textContent='نسخ الإحالة';},1800);},function(){var r=document.createRange();r.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(r);});});});})();
