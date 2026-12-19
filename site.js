'use strict';
const one=(sel,root=document)=>root.querySelector(sel);
const all=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
const html=document.documentElement;
const chinese=()=>html.lang==='zh';
const label=(en,zh)=>chinese()?zh:en;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const bi=(en,zh)=>'<span lang="en">'+en+'</span><span lang="zh">'+zh+'</span>';
const portrait=one('#direct-portrait');
const photo=window.photos?.find(p=>p.src);
if(photo && portrait.getAttribute('src')!==photo.src)portrait.src=photo.src;
function setLanguage(lang){
  html.lang=lang==='zh'?'zh':'en';
  one('.language').setAttribute('aria-label',label('切换到中文','Switch to English'));
  one('nav').setAttribute('aria-label',label('Navigation','导航'));
  for(const link of all('a.game-link')){
    const path=link.getAttribute('href').split('?')[0];
    link.href=path+'?lang='+html.lang;
  }
  portrait.alt=label(photo?.en||'Zijian Wei',photo?.zh||'魏子健');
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
html.classList.add('js');
updateNav();

(() => {
 'use strict';
 const kind = 'home';
 const api = 'https://zijianwei-home-insights.jiayawu-stat.chatgpt.site';
 const local = location.hostname==='127.0.0.1' && api.startsWith('http://127.0.0.1:');
 const active = (local || location.origin==='https://zijianwei01.github.io') && !!api;
 const track = active && !navigator.globalPrivacyControl && navigator.doNotTrack!=='1' && window.doNotTrack!=='1';
 const lang = () => document.documentElement.lang.startsWith('zh');
 const choose = (zh,en) => lang()?zh:en;
 let id;
 function visitor(){
   if(id)return id;
   try{
     const key='zw-visitor-v1';
     const old=localStorage.getItem(key);
     if(old && /^[0-9a-f-]{36}$/.test(old))return id=old;
     const value=crypto.randomUUID();
     localStorage.setItem(key,value);
     return id=value;
   }catch{ return null }
 }
 async function request(path,body){
   if(!active)throw new Error('offline');
   const options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)};
   if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true});
   const response=await fetch(api+path,options);
   if(!response.ok)throw new Error(String(response.status));
   return response.json();
 }
 let players,reported=false,sending=false;
 function render(){
   const label=document.querySelector('[data-players]');
   if(!label)return;
   const count=Number.isSafeInteger(players) && players>=0?players.toLocaleString('en-US'):players===null?'—':'…';
   label.textContent=choose(count+' 人玩过',count+(players===1?' player':' players'));
   label.parentElement.title=players===null?choose('人数暂不可用','Player count unavailable'):
     choose('累计开局人数，按浏览器去重','Players who started a game, counted once per browser');
 }
 async function start(){
   try{if(localStorage.getItem('zw-opt-out')==='1')return}catch{return}
   if(!track || reported || sending || !visitor())return;
   sending=true;
   try{
     const result=await request('/api/visit',{kind,id});
     reported=true;
     if(kind!=='home'){players=result.count;render()}
   }catch{}finally{sending=false}
 }
 async function total(){
   if(kind==='home')return;
   try{
     const result=await request('/api/players?game='+kind);
     if(!Number.isSafeInteger(result.count))throw new Error();
     players=Math.max(players||0,result.count);
   }catch{if(players===undefined)players=null}
   render();
 }
 function onView(){
   if(document.visibilityState!=='visible')return;
   if(kind==='home')start();else total();
 }
 if(kind==='home')window.zwBook={request,choose,active,track};
 else window.zwPlayers={start,render};
 document.addEventListener('visibilitychange',onView);
 onView();
})();

(() => {
 const {request,choose,active}=window.zwBook;
 const opt=document.querySelector('#skip-stats'),pref=document.querySelector('#stat-pref');
 try{
   opt.checked=localStorage.getItem('zw-opt-out')==='1'||!window.zwBook.track;
   opt.disabled=!window.zwBook.track;
 }catch{opt.disabled=opt.checked=true}
 opt.onchange=()=>{
   try{localStorage.setItem('zw-opt-out',opt.checked?'1':'0');pref.textContent=choose('偏好已保存。','Preference saved.')}
   catch{pref.textContent=choose('浏览器无法保存偏好。','This browser could not save the preference.')}
 };
 const open=document.querySelector('#signbook'),book=document.querySelector('#guestbook');
 const form=book.querySelector('form'),list=book.querySelector('#note-list'),more=book.querySelector('#more-notes');
 const text=form.elements.message,submit=form.querySelector('button[type=submit]'),feedback=form.querySelector('[role=status]');
 const size=()=>form.querySelector('output').textContent=text.value.length+' / 400';
 let cursor=null,loadIndex=0;
 const write=(target,tag,content,cls='')=>{
   const el=document.createElement(tag);
   el.textContent=content;el.className=cls;target.append(el);return el;
 };
 async function read(reset=true){
   const index=++loadIndex;
   if(reset){list.textContent=choose('正在翻页…','Opening the book…');cursor=null}
   more.hidden=true;
   try{
     const data=await request('/api/notes'+(cursor?'?before='+cursor:''));
     if(loadIndex!==index)return;
     if(reset)list.replaceChildren();
     if(reset && !data.notes.length)list.textContent=choose('还没有公开留言，来写第一条吧。','No public notes yet. Leave the first one!');
     for(const item of data.notes){
       const note=write(list,'div','','note');
       const by=write(note,'div','','note-by');
       write(by,'b',item.name||choose('匿名访客','Anonymous'));
       const date=new Date(item.created);
       write(by,'time',date.toLocaleDateString(choose('zh-CN','en-GB'),{year:'numeric',month:'short',day:'numeric'})).dateTime=date.toISOString();
       write(note,'p',item.message);
     }
     cursor=data.next;more.hidden=!cursor;
   }catch{
     if(loadIndex!==index)return;
     if(reset)list.textContent=choose('暂时无法读取留言。','Notes are unavailable right now.');
     more.hidden=false;
   }
 }
 open.onclick=()=>{
   book.showModal();book.scrollTop=0;
   if(!active){
     feedback.textContent=choose('请在在线主页留言。','Visit the live site to leave a note.');
     submit.disabled=true;book.querySelector('.notes').hidden=true;
     return;
   }
   feedback.textContent='';read();
 };
 more.onclick=()=>read(!cursor);
 text.addEventListener('input',size);
 form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(!active||submit.disabled)return;
   feedback.classList.remove('problem');
   const nickname=form.elements.nickname,message=text.value.trim();
   if(!message){feedback.textContent=choose('请写下留言。','Please write a note.');text.focus();return}
   let sender;
   try{sender=sessionStorage.getItem('zw-note-author')||crypto.randomUUID();sessionStorage.setItem('zw-note-author',sender)}
   catch{sender=crypto.randomUUID()}
   text.readOnly=nickname.readOnly=submit.disabled=true;
   feedback.textContent=choose('提交中…','Sending…');
   try{
     await request('/api/notes',{name:nickname.value.trim(),message,sender});
     form.reset();size();
     feedback.textContent=choose('已收到，谢谢！审核后会显示在这里。','Thank you! Your note will appear after review.');
   }catch(e){
     feedback.classList.add('problem');
     feedback.textContent=e.message==='429'?choose('留言过于频繁，请稍后再试。','Please wait before posting again.'):
       e.message==='400'?choose('请检查留言内容和长度。','Please check your note and its length.'):
       choose('提交未确认，内容已保留，请稍后重试。','Could not confirm delivery. Your draft is still here.');
   }finally{text.readOnly=nickname.readOnly=submit.disabled=false}
 });
})();
