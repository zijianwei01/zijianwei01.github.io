'use strict';
const one=(sel,root=document)=>root.querySelector(sel);
const all=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
const html=document.documentElement;
const chinese=()=>html.lang==='zh';
const label=(en,zh)=>chinese()?zh:en;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const bi=(en,zh)=>'<span lang="en">'+en+'</span><span lang="zh">'+zh+'</span>';
function setLanguage(lang){
  html.lang=lang==='zh'?'zh':'en';
  one('.language').setAttribute('aria-label',label('切换到中文','Switch to English'));
  one('nav').setAttribute('aria-label',label('Navigation','导航'));
  one('.hero-art').alt=label('An orange tabby studying statistics beside a little Eason Chan figurine holding red and blue balloons','橘猫在书桌前学统计，陈奕迅大头仔坐在书堆上，手里拿着红蓝气球');
  all('.close').forEach(b=>b.setAttribute('aria-label',label('Close','关闭')));
  try{localStorage.setItem('zw-language',html.lang)}catch{}
}
let lang;
try{lang=localStorage.getItem('zw-language')}catch{}
setLanguage(new URLSearchParams(location.search).get('lang')||lang||'en');
one('.language').onclick=()=>{setLanguage(chinese()?'en':'zh');showSlide(current)};
const navLinks=all('nav a[href^="#"]');
function updateNav(){
  const atBottom=scrollY+innerHeight>=html.scrollHeight-3;
  const section=atBottom?'#publications':navLinks.filter(link=>one(link.hash).getBoundingClientRect().top<=one('header').offsetHeight+75).pop()?.hash||'#about';
  for(const link of navLinks){
    if(link.hash===section)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',updateNav,{passive:true});
addEventListener('resize',updateNav);
addEventListener('load',updateNav);
const articles=all('article');
all('[data-filter]').forEach(button=>button.onclick=()=>{
  const cat=button.dataset.filter;
  all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  articles.forEach(p=>p.hidden=cat!=='all'&&p.dataset.category!==cat);
  updateNav();
});
const modal=one('#citation'),code=one('pre',modal),statusText=one('[role=status]',modal);
for(const article of articles){
  const actions=one('.actions',article),summary=one('.summary',article);
  summary.id=article.id+'-summary';
  const toggle=document.createElement('button');
  toggle.innerHTML=bi('Summary','简介')+icon('down');
  toggle.setAttribute('aria-controls',summary.id);
  toggle.setAttribute('aria-expanded','false');
  toggle.onclick=()=>{
    summary.hidden=!summary.hidden;
    toggle.setAttribute('aria-expanded',String(!summary.hidden));
  };
  const cite=document.createElement('button');
  cite.innerHTML=icon('quote')+'BibTeX';
  cite.setAttribute('aria-haspopup','dialog');
  cite.onclick=()=>{
    code.textContent=one('.bib',article).content.textContent.trim();
    statusText.textContent='';
    modal.showModal();
  };
  actions.append(toggle,cite);
}
one('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(code.textContent);
    statusText.textContent=label('Copied','已复制');
  }catch{
    const selection=getSelection(),range=document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();selection.addRange(range);
    statusText.textContent=label('Press Ctrl/Cmd + C','请按 Ctrl/Cmd + C');
  }
};
all('dialog').forEach(d=>{
  one('.close',d).onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target===d&&!d.matches(':hover'))d.close();
    else if(e.target===d){
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    }
  });
});
const viewer=one('#viewer'),scene=one('.scene'),slide=one('.slide'),shot=one('.snapshot'),art=one('.hero-art');
const slides=[{src:art.src,en:'At the statistics desk',zh:'统计学书桌'},...(window.photos||[]).filter(p=>p.src)];
if(slides.length===1)slides.push({src:shot.src,en:'Reviewer 2',zh:'二号审稿人'});
let current=0;
const dots=slides.map((item,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>showSlide(i);
  one('.dots').appendChild(b);
  return b;
});
function showSlide(index){
  current=(index+slides.length)%slides.length;
  const item=slides[current];
  const caption=label(item.en||item.zh,item.zh||item.en)||label('Photo','照片');
  shot.hidden=current===0;
  art.hidden=current!==0;
  if(current){shot.src=item.src;shot.alt=caption}
  scene.setAttribute('aria-label',label('Pictures','插画与照片'));
  one('.prev').setAttribute('aria-label',label('Previous picture','上一张'));
  one('.next').setAttribute('aria-label',label('Next picture','下一张'));
  one('#current-picture').textContent=(current+1)+' / '+slides.length+' · '+caption;
  slide.setAttribute('aria-label',label('Enlarge ','放大查看 ')+caption);
  dots.forEach((b,i)=>{
    b.setAttribute('aria-label',label('Show picture ','切换到第 ')+(i+1)+label('',' 张'));
    b.setAttribute('aria-current',String(i===current));
  });
  if(viewer.open){
    one('img',viewer).src=item.src;
    one('#caption').textContent=caption;
  }
}
one('.prev').onclick=()=>showSlide(current-1);
one('.next').onclick=()=>showSlide(current+1);
for(const area of [scene,viewer]){
  area.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      showSlide(current+(e.key==='ArrowLeft'?-1:1));
    }
  });
  let start;
  area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  area.addEventListener('touchend',e=>{
    if(!start)return;
    const end=e.changedTouches[0],move=end.clientX-start.clientX;
    if(Math.abs(move)>38&&Math.abs(move)>Math.abs(end.clientY-start.clientY)*1.4){
      if(e.cancelable)e.preventDefault();
      showSlide(current+(move>0?-1:1));
    }
    start=null;
  },{passive:false});
}
slide.disabled=false;
slide.onclick=()=>{viewer.showModal();showSlide(current)};
shot.onerror=()=>{shot.onerror=null;showSlide(0)};
showSlide(0);
html.classList.add('js');
updateNav();
