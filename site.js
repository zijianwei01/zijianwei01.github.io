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
  const photoButton=one('#open-photo');
  photoButton.title=label('Enlarge photo of Zijian Wei','放大查看魏子健的照片');
  photoButton.setAttribute('aria-label',photoButton.title);
  const plush=one('.plush');
  plush.title=label('Drag me to the far right','沿虚线拖到最右边');
  plush.setAttribute('aria-label',label('Drag to the far right or press Enter to open the night sky','把玩偶沿虚线拖到最右边，或按回车键打开星空'));
  one('#night').setAttribute('aria-label',label('Fireworks over the Minhang East Gate and Lujiazui','闵行东大门与陆家嘴上空的烟花'));
  all('.close').forEach(b=>b.setAttribute('aria-label',label('Close','关闭')));
  try{localStorage.setItem('zw-language',html.lang)}catch{}
}
let lang;
try{lang=localStorage.getItem('zw-language')}catch{}
setLanguage(new URLSearchParams(location.search).get('lang')||lang||'en');
one('.language').onclick=()=>setLanguage(chinese()?'en':'zh');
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
all('dialog:not(#night)').forEach(d=>{
  one('.close',d).onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target===d&&!d.matches(':hover'))d.close();
    else if(e.target===d){
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    }
  });
});
const viewer=one('#viewer'),portrait=one('#viewer img'),openPhoto=one('#open-photo');
const cover=one('#direct-portrait');
const photoList=(window.photos||[]).filter(p=>p.src);
if(!photoList.length&&cover.getAttribute('src'))photoList.push({src:cover.getAttribute('src'),en:'Zijian Wei',zh:'魏子健'});
if(photoList.length&&cover.getAttribute('src')!==photoList[0].src)cover.src=photoList[0].src;
const photoOptions=one('.photo-options',viewer),loading=one('.loading-photo',viewer);
const captionFor=p=>label(p.en||p.zh,p.zh||p.en)||label('Photo','照片');
function choosePhoto(photo){
  const title=captionFor(photo);
  one('#caption').textContent=title;
  portrait.alt=title;
  all('button',photoOptions).forEach((b,i)=>b.setAttribute('aria-pressed',String(photoList[i]===photo)));
  if(portrait.getAttribute('src')===photo.src&&portrait.naturalWidth)return;
  loading.textContent=label('Loading photo…','照片加载中…');
  portrait.hidden=true;
  portrait.onload=()=>{loading.textContent='';portrait.hidden=false};
  portrait.onerror=()=>{loading.textContent=label('Could not load the photo. Close and try again.','照片加载失败，请关闭后重试。')};
  portrait.src=photo.src;
}
openPhoto.disabled=!photoList.length;
openPhoto.onclick=()=>{
  if(photoList.length>1){
    photoOptions.replaceChildren(...photoList.map(p=>{
      const button=document.createElement('button');
      button.textContent=captionFor(p);
      button.onclick=()=>choosePhoto(p);
      return button;
    }));
    photoOptions.hidden=false;
  }
  choosePhoto(photoList[0]);
  viewer.showModal();
};
html.classList.add('js');
updateNav();
