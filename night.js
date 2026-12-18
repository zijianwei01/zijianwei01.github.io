// Pull the stitched seam apart to visit the balloon scene.
;(()=>{
  const toy=document.querySelector('.plush');
  const thread=document.querySelector('.thread'),stitch=thread.querySelector('path');
  const peek=document.querySelector('#peek'),sky=document.querySelector('#night');
  const close=sky.querySelector('.close'),canvas=sky.querySelector('canvas');
  const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  let pull=null,bounce=0,flight=0,closing=false,opening=null;
  const rest=()=>{
    cancelAnimationFrame(bounce);
    stitch.setAttribute('d','M0 1H'+thread.clientWidth);
    toy.style.transform='';toy.classList.remove('held');thread.classList.remove('pulled');
    peek.hidden=true;
  };
  rest();
  new ResizeObserver(()=>{if(!pull)rest()}).observe(thread);

  // The toy is the slider. The unopened stitches ahead stay on the baseline.
  function measure(){
    const r=thread.getBoundingClientRect(),anchor=toy.offsetWidth/2;
    return {left:r.left,width:r.width,y:r.top+1,anchor,travel:r.width-2*anchor,dx:0,dy:0};
  }
  function outline(s,wide=false){
    const tip=s.dx+s.anchor;
    const height=Math.min(32,s.width*.052)*Math.pow(s.dx/s.travel,.65);
    const upper=[],lower=[],edge=[];
    for(let k=0;k<=32;k++){
      const t=k/32,x=tip*t;
      const lip=height*(1-t*t);
      const px=wide?-2+(innerWidth+4)*t:s.left+x;
      upper.push(px+'px '+(wide?-2:s.y-lip)+'px');
      lower.unshift(px+'px '+(wide?innerHeight+2:s.y+lip)+'px');
      edge.push([x,lip]);
    }
    return {clip:'polygon('+upper.concat(lower).join(',')+')',edge,tip};
  }
  const aperture=(s,wide=false)=>outline(s,wide).clip;
  function stretch(s){
    const {clip,edge,tip}=outline(s);
    const upper=edge.map(([x,h])=>x+','+(1-h)).join(' L');
    const lower=edge.map(([x,h])=>x+','+(1+h)).join(' L');
    stitch.setAttribute('d','M'+upper+' M'+lower+' M'+tip+',1 H'+s.width);
    toy.style.transform='translateX('+s.dx+'px) rotate('+(-4-3*Math.sin(s.dx*.047))+'deg)';
    peek.style.clipPath=clip;
    peek.hidden=s.dx<1;
  }
  function retract(s){
    if(motion.matches||s.dx<1){rest();return}
    const start=performance.now(),duration=180+235*s.dx/s.travel;
    const draw=now=>{
      const t=Math.min(1,(now-start)/duration);
      if(t>=1){rest();return}
      stretch({...s,dx:s.dx*(1-t)**2});
      bounce=requestAnimationFrame(draw);
    };
    bounce=requestAnimationFrame(draw);
  }
  function begin(){
    rest();
    toy.classList.add('held');thread.classList.add('pulled');
    return {...measure(),nextRelease:10,sequence:0};
  }
  function track(s,dx){
    s.dx=clamp(dx,0,s.travel);
    stretch(s);
    while(s.dx>=s.nextRelease){
      if(!motion.matches)releaseBalloons(s);
      s.nextRelease+=clamp(s.travel/12,34,80);
    }
    return s.dx>=s.travel;
  }
  toy.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||sky.open||pull)return;
    pull={...begin(),id:e.pointerId,startX:e.clientX};
    toy.setPointerCapture(e.pointerId);
  });
  toy.addEventListener('pointermove',e=>{
    if(!pull||pull.id!==e.pointerId)return;
    if(track(pull,e.clientX-pull.startX))finish(true);
  });
  function finish(open){
    const s=pull;pull=null;
    if(toy.hasPointerCapture(s.id))toy.releasePointerCapture(s.id);
    if(open)enter(s);else retract(s);
  }
  toy.addEventListener('pointerup',e=>{
    if(pull&&e.pointerId===pull.id)finish(track(pull,e.clientX-pull.startX));
  });
  for(const name of ['pointercancel','lostpointercapture'])toy.addEventListener(name,e=>{
    if(pull&&pull.id===e.pointerId)finish(false);
  });
  // Give keyboard and assistive-technology users the same full traversal.
  toy.addEventListener('click',e=>{
    if(e.detail||e.pointerType||sky.open||pull||toy.classList.contains('held'))return;
    const s=begin(),start=performance.now();
    const draw=now=>{
      const p=motion.matches?1:clamp((now-start)/1050,0,1);
      if(track(s,s.travel*p*p*(3-2*p)))enter(s);
      else bounce=requestAnimationFrame(draw);
    };
    bounce=requestAnimationFrame(draw);
  });
  function enter(s){
    if(sky.open)return;

    const from=aperture(s);
    rest();
    sky.classList.remove('tapped');sky.showModal();
    cancelAnimationFrame(airFrame);airFrame=0;trail=[];air.remove();
    close.focus({preventScroll:true});
    opening=sky.animate([{clipPath:from},{clipPath:aperture(s,true)}],
      {duration:motion.matches?0:730,easing:'cubic-bezier(.42,0,.17,1)'});
    startShow();
  }
  async function exit(){
    if(!sky.open||closing)return;
    closing=true;
    if(opening)opening.cancel();
    const s=measure();
    if(!motion.matches){
      await sky.animate([{clipPath:aperture(s,true)},{clipPath:aperture(s)}],
        {duration:470,easing:'cubic-bezier(.55,0,.3,1)',fill:'forwards'}).finished.then(a=>a.cancel()).catch(()=>{});
    }
    sky.close();closing=false;
    toy.focus({preventScroll:true});
  }
  close.onclick=exit;
  sky.addEventListener('cancel',e=>{e.preventDefault();exit()});
  sky.addEventListener('close',()=>{cancelAnimationFrame(flight);particles=[];stars=[]});

  // Draw the sky separately from the pull-only balloon layer.
  const PI=Math.PI,TAU=2*PI;
  let w,h,unit,stars=[],particles=[],time=0,last;
  const colors=['#ffe9a1','#fff6de','#ff9577','#8ed5ff','#ffcb55'];
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    unit=Math.min(w*.28,h*.207,235);
  }
  function sparkle(x,y,r,opacity,c){
    ctx.globalAlpha=opacity;ctx.fillStyle=c;ctx.beginPath();
    ctx.moveTo(x,y-r*1.5);
    ctx.quadraticCurveTo(x+r*.13,y-r*.12,x+r,y);
    ctx.quadraticCurveTo(x+r*.15,y+r*.15,x,y+r*1.5);
    ctx.quadraticCurveTo(x-r*.12,y+r*.13,x-r,y);
    ctx.quadraticCurveTo(x-r*.14,y-r*.16,x,y-r*1.5);
    ctx.fill();ctx.globalAlpha=1;
  }
  function skyLights(time){
    for(const p of stars){
      const glow=.58+.4*Math.sin(time*p.speed+p.phase);
      sparkle(p.x*w,p.y*h,p.size*(.75+.25*glow),glow,p.c);
    }
    const u=(time+1)%5.4;
    if(u<1.35&&!motion.matches){
      const x=w*(.95-.46*u),y=h*(.05+.34*u),len=unit*.57;
      const g=ctx.createLinearGradient(x,y,x+len,y-len*.53);
      g.addColorStop(0,'#ffedb9');g.addColorStop(1,'#fff0bc00');
      ctx.strokeStyle=g;ctx.lineWidth=2;ctx.globalAlpha=Math.sin(PI*u/1.35);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y-len*.53);ctx.stroke();
      sparkle(x,y,4,ctx.globalAlpha,'#fff4bc');
    }
  }
  function balloon(x,y,r,lean,blue,ctx){
    ctx.save();ctx.translate(x,y);ctx.rotate(lean);ctx.scale(r,r);
    const g=ctx.createRadialGradient(-.4,-.5,.1,0,0,1.24);
    g.addColorStop(0,blue?'#98ecff':'#ff9f75');
    g.addColorStop(.68,blue?'#36a5e2':'#f65038');
    g.addColorStop(1,blue?'#2661ad':'#b21b32');
    ctx.fillStyle=g;ctx.strokeStyle=blue?'#17305c':'#6a2227';ctx.lineWidth=.045;
    ctx.beginPath();ctx.moveTo(0,1.21);
    ctx.bezierCurveTo(-.14,1.21,-1,.75,-1,-.12);
    ctx.bezierCurveTo(-1,-1.52,.97,-1.57,1,-.13);
    ctx.bezierCurveTo(1,.65,.22,1.2,0,1.21);
    ctx.fill();ctx.stroke();
    ctx.save();ctx.clip();
    ctx.globalAlpha=.17;
    ctx.drawImage(grain,-1,-1.2,2,2.5);ctx.restore();
    ctx.beginPath();ctx.moveTo(0,1.15);ctx.lineTo(-.11,1.36);ctx.lineTo(.12,1.36);ctx.closePath();
    ctx.fill();ctx.stroke();ctx.strokeStyle='#fff2d9d9';ctx.lineWidth=.093;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-.65,-.44);ctx.quadraticCurveTo(-.56,-.78,-.24,-.86);ctx.stroke();
    ctx.restore();
  }
  const grain=document.createElement('canvas');
  grain.width=grain.height=220;
  const pen=grain.getContext('2d');
  for(let i=0;i<6600;i++){
    pen.fillStyle=i%2?'#fffced':'#3b2151';pen.fillRect(Math.random()*220,Math.random()*220,1.6,1);
  }
  // On an incomplete drag the escaped balloons keep floating above the page.
  const air=document.createElement('canvas'),brush=air.getContext('2d');
  air.id='balloon-trail';air.setAttribute('aria-hidden','true');
  let trail=[],airFrame=0,lastAir=0;
  function releaseBalloons(s){
    if(!airFrame){
      document.body.append(air);
      const ratio=Math.min(2,devicePixelRatio||1);
      air.width=Math.round(innerWidth*ratio);air.height=Math.round(innerHeight*ratio);
      brush.setTransform(ratio,0,0,ratio,0,0);
      lastAir=performance.now();
      airFrame=requestAnimationFrame(floatUp);
    }
    const size=clamp(s.width/49,12,21);
    const pair=s.sequence%4===0;
    for(let k=0;k<(pair?2:1);k++){
      const blue=(s.sequence+k)%2!==0;
      trail.push({x:s.left+s.nextRelease+(pair?(k?size*.86:-size*.68):0),
        y:s.y,age:k?-.085:0,r:size*(.74+Math.random()*.43),blue,
        speed:105+Math.random()*73,slant:(Math.random()-.5)*42,phase:Math.random()*TAU});
    }
    s.sequence++;
    if(trail.length>60)trail.splice(0,trail.length-60);
  }
  function floatUp(now){
    const dt=clamp((now-lastAir)/1000,0,.055);lastAir=now;
    brush.clearRect(0,0,air.width,air.height);
    trail=trail.filter(b=>{
      b.age+=dt;
      const t=b.age;
      if(t<0)return true;
      const sw=Math.sin(b.phase+t*2.8),x=b.x+b.slant*t+sw*Math.min(13,t*24);
      const y=b.y-b.speed*t-12*t*t;
      if(y< -4*b.r||t>4.5)return false;
      const r=b.r*(1-Math.exp(-t*12));
      brush.save();
      brush.globalAlpha=Math.min(1,(4.5-t)*1.7);
      brush.beginPath();brush.moveTo(x,y+r);
      brush.bezierCurveTo(x+sw*r,y+1.85*r,x-sw*r*.7,y+2.45*r,x+sw*r*.3,y+3*r);
      brush.lineWidth=1.2;brush.strokeStyle=sky.open?'#fff3ccdb':'#765441ce';brush.stroke();
      balloon(x,y,r,sw*.14+b.slant*.005,b.blue,brush);
      brush.restore();
      return true;
    });
    if(trail.length)airFrame=requestAnimationFrame(floatUp);
    else{airFrame=0;air.remove()}
  }

  // A shell rises from the skyline. After it breaks, sparks coast in 3D
  // under drag and gravity. Their projected paths form the bright trails.
  const palettes=[
    ['#ffae47','#ffe394','#fff9d2'],['#ff4764','#ff8971','#fff1b5'],
    ['#55adff','#5ef6ed','#eaffff'],['#ff7eb7','#cd90ff','#fff0da'],
    ['#ff875c','#ffdf8a','#fff4b0'],['#6f9fff','#bca1ff','#ffb4ca']
  ];
  let shells=[],glows=[],nextLaunch=0,serial=0;
  const halos=new Map();
  function halo(x,y,r,color,a){
    let stamp=halos.get(color);
    if(!stamp){
      stamp=document.createElement('canvas');stamp.width=stamp.height=72;
      const paint=stamp.getContext('2d'),grad=paint.createRadialGradient(36,36,0,36,36,36);
      for(const [pos,alpha] of [[0,'ff'],[.15,'a0'],[.45,'36'],[1,'00']])grad.addColorStop(pos,color+alpha);
      paint.fillStyle=grad;paint.fillRect(0,0,72,72);halos.set(color,stamp);
    }
    ctx.globalAlpha=clamp(a,0,1);ctx.drawImage(stamp,x-r,y-r,2*r,2*r);
  }
  function burst(x,y,id=serial++,scale=1,age=0){
    const palette=palettes[id%palettes.length],style=id%4;
    const size=scale*unit;
    const n=Math.round((w<600?74:112)*(style===1?1.17:1));
    glows.push({x,y,age,r:size,c:palette[0]});
    for(let i=0;i<n;i++){
      // Alternate double rings, long willow trails and spherical bursts.
      const phi=TAU*(i*.618033989+Math.random()*.009);
      const z=style===1?0:1-2*(i+.5)/n;
      const core=i%5===0;
      const speed=(style===1?(i%2?.73:1.12):.95+.29*Math.random())*(core?.52:1)*Math.sqrt(1-z*z);
      const radius=size*speed*(style===0?1.23:1.04);
      const c=palette[core?2:style===1?i%2:Math.random()<.67?0:1];
      particles.push({x,y,age,c,vx:radius*Math.cos(phi),vy:radius*Math.sin(phi),
        g:size*(style===0?.36:.21),tail:style===0?.51:style===1?.18:.30,
        life:(style===0?1.95:1.35)+Math.random()*.72,seed:Math.random()*35,
        width:(.95+Math.random()*1.2)*(w<600?.77:1)});
    }
    if(particles.length>1300)particles.splice(0,particles.length-1300);
  }
  function launch(){
    const id=serial++,duration=.75+Math.random()*.43;
    // Keep automatic shells clear of the gate and clock tower on the left.
    const x=w*(.16+((id*.381966+.1)%1)*.69);
    const y=h*(.19+Math.random()*(w > h && x < .5*w ? .14 : .31));
    shells.push({x,y,id,duration,age:0,origin:Math.max(w>h ? w*.5 : 0,x+(Math.random()-.5)*w*.22),base:h*(.76+Math.random()*.08),size:.59+Math.random()*.54});
  }
  function fireworks(t,dt){
    const still=motion.matches;
    if(!still&&t>nextLaunch){
      launch();
      nextLaunch=t+(serial%7===0?1.08:serial%7===1?.235: .46+Math.random()*.29);
    }
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    shells=shells.filter(s=>{
      s.age+=dt;
      const q=s.age/s.duration;
      if(q>=1){burst(s.x,s.y,s.id,s.size);return false}
      for(let k=0;k<14;k++){
        const a=q-k*.008;
        if(a<0)break;
        const x=s.origin+(s.x-s.origin)*a+Math.sin(a*PI)*5;
        const y=s.base+(s.y-s.base)*(1.65*a-.65*a*a);
        const c=palettes[s.id%palettes.length][1];
        if(k===0){halo(x,y,10,c,.7);sparkle(x,y,3.2,1,'#ffedac')}
        ctx.fillStyle=k%2?c:'#ffeca6';ctx.globalAlpha=.9*(1-k/14);
        ctx.fillRect(x+Math.sin(a*90)*k*.18,y,1.7,2.9);
      }
      return true;
    });
    glows=glows.filter(g=>{
      g.age+=dt;
      if(g.age>.98)return false;
      halo(g.x,g.y,g.r*(.3+g.age),g.c,.41*(1-g.age)**2);
      if(g.age<.18)halo(g.x,g.y,28,'#ffddae',1-g.age/.18);
      return true;
    });
    particles=particles.filter(p=>{
      p.age+=dt;
      if(p.age>p.life)return false;
      const q=p.age/p.life,fade=clamp(1.4*(1-q),0,1);
      const twinkle=.74+.26*Math.sin(p.seed+32*p.age);
      const len=Math.min(p.age,p.tail*(1+.4*q));
      let x,y;
      ctx.strokeStyle=p.c;
      for(let j=0;j<=4;j++){
        const a=p.age-len*(1-j/4);
        const d=1-Math.exp(-1.78*a);
        const nx=p.x+p.vx*d,ny=p.y+p.vy*d+p.g*a*a*.5;
        if(j){
          ctx.lineWidth=p.width*(.25+.18*j);
          ctx.globalAlpha=fade*(j/4)**1.7*(.48+.38*twinkle);
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);ctx.stroke();
        }
        x=nx;y=ny;
      }
      if(fade*twinkle>.13)halo(x,y,p.width*3.2,p.c,twinkle*fade*.72);
      ctx.globalAlpha=fade*twinkle;
      ctx.fillStyle='#fff3d6';ctx.fillRect(x-p.width*.6,y-p.width*.6,p.width*1.2,p.width*1.2);
      if(p.seed<4&&twinkle>.83)sparkle(x,y,p.width*1.9,fade,'#ffedc6');
      return true;
    });
    ctx.restore();
  }
  function frame(now){
    if(!sky.open)return;
    const still=motion.matches;
    const dt=still?0:Math.min(.05,(now-last)/1000);
    time+=dt;last=now;
    ctx.clearRect(0,0,w,h);
    skyLights(time);
    fireworks(time,dt);
    if(!still)flight=requestAnimationFrame(frame);
  }
  function startShow(){
    resize();
    last=performance.now();time=0;nextLaunch=.18;serial=3;
    particles=[];glows=[];shells=[];
    stars=Array.from({length:Math.min(146,Math.floor(w*h/5500)+36)},(_,i)=>({
      x:Math.random(),y:Math.random()*(w>h ? .40 : .75),size:Math.random()**3*4.2+.6,phase:Math.random()*TAU,speed:1+Math.random()*2,c:colors[i%colors.length]
    }));
    burst(.49*w,.29*h,0,1.16,.34);
    burst(.76*w,.45*h,2,.71,.34);
    burst(.22*w, w>h ? .34*h : .51*h, 1,.69,.21);
    if(!motion.matches){
      shells.push({x:.39*w,y:.38*h,id:3,duration:.93,age:.29,origin:.53*w,base:.80*h,size:.8},
                  {x:.71*w,y:.23*h,id:4,duration:1.21,age:.09,origin:.64*w,base:.85*h,size:1});
      serial=5;
    }
    frame(last);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(closing)return;
    sky.classList.add('tapped');
    if(motion.matches){
      particles=[];glows=[];
      burst(e.clientX,e.clientY,serial++,1,.65);frame(performance.now());
    }else burst(e.clientX,e.clientY,serial++,.98);
  });
  addEventListener('resize',()=>{
    if(sky.open){cancelAnimationFrame(flight);startShow()}
    else if(pull)finish(false);
  });
})();
