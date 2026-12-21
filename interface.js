// Inverno · interface v0.7 — HUD, bússola e caderno de sobrevivência
const ui=(()=>{
 const el=id=>document.getElementById(id)
 const ico=(n,cls='')=>'<svg class="'+cls+'"><use href="#i-'+n+'"/></svg>'
 const itemIcon={wood:'wood',branch:'branch',fiber:'fiber',rock:'rock',rope:'rope',tinder:'tinder',logs:'logs'}
 const recipeIcon={torch:'torch',rope:'rope',tinder:'tinder',logs:'logs',shelter:'shelter',pit:'pit',sharp:'sharp',mat:'mat'}
 const jobIcon={chop:'axe',pick:'hand',light:'fire',eat:'eat',drink:'melt',...recipeIcon}
 const vitalsDef=[['heat','Calor'],['health','Saúde'],['food','Saciedade'],['water','Água'],['energy','Energia']]
 let cache={},sel=-1,lastBag={}

 // escala única baseada no lado curto da tela (a tela gira em retrato)
 function scale(){
  const s=Math.min(innerWidth,innerHeight),l=Math.max(innerWidth,innerHeight)
  const u=Math.max(.74,Math.min(1.3,s/390,l/740))
  document.documentElement.style.setProperty('--u',u.toFixed(3))
  frost()
 }

 // geada nas bordas (desenhada uma vez)
 function frost(){
  const c=el('frost'),w=Math.max(innerWidth,innerHeight),h=Math.min(innerWidth,innerHeight),k=Math.min(devicePixelRatio,2)
  c.width=w*k;c.height=h*k;c.style.width=w+'px';c.style.height=h+'px'
  const x=c.getContext('2d');x.scale(k,k)
  let g=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.32,w/2,h/2,Math.max(w,h)*.62)
  g.addColorStop(0,'rgba(200,230,255,0)');g.addColorStop(.7,'rgba(200,230,255,.28)');g.addColorStop(1,'rgba(235,246,255,.85)')
  x.fillStyle=g;x.fillRect(0,0,w,h)
  let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647
  x.strokeStyle='rgba(245,251,255,.55)';x.lineCap='round'
  for(let i=0;i<260;i++){
   let side=i%4,t=r(),px=side<2?t*w:(side==2?0:w),py=side<2?(side?h:0):t*h
   let ang=Math.atan2(h/2-py,w/2-px)+(r()-.5)*1.6,len=12+r()*70,cx=px,cy=py
   x.lineWidth=.6+r()*1.4;x.beginPath();x.moveTo(cx,cy)
   for(let s=0;s<4;s++){
    let nx=cx+Math.cos(ang)*len/4,ny=cy+Math.sin(ang)*len/4;x.lineTo(nx,ny)
    let b=ang+(r()>.5?.8:-.8);x.moveTo(nx,ny);x.lineTo(nx+Math.cos(b)*len*.18,ny+Math.sin(b)*len*.18);x.moveTo(nx,ny)
    cx=nx;cy=ny;ang+=(r()-.5)*.5
   }
   x.stroke()
  }
 }

 function build(){
  el('vitals').innerHTML=vitalsDef.map(([k,l])=>'<div class="vital" id="v-'+k+'" style="--c:var(--'+k+')" title="'+l+'"><svg class="r" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="42"/></svg>'+ico(k)+'<small></small></div>').join('')

  let t=''
  for(let d=0;d<360;d+=15){
   const L={0:'N',90:'L',180:'S',270:'O',45:'NE',135:'SE',225:'SO',315:'NO'}[d]
   t+=L?'<b data-a="'+d+'" class="'+(d?'':'n')+'">'+L+'</b>':'<i data-a="'+d+'"'+(d%45?'':' class="big"')+'></i>'
  }
  el('compass').insertAdjacentHTML('beforeend','<div id="marks"><div class="mk camp" id="mk-camp">'+ico('shelter')+'<span></span></div><div class="mk goal" id="mk-goal">'+ico('tree')+'<span></span></div></div>')
  el('ticks').innerHTML=t
  cache.ticks=[...el('ticks').querySelectorAll('[data-a]')].map(n=>[n,+n.dataset.a*Math.PI/180])
  scale();addEventListener('resize',scale)
 }

 const set=(node,key,val,fn)=>{if(cache[key]!==val){cache[key]=val;fn(node,val)}}
 const txt=(id,v)=>set(el(id),'t'+id,v,(n,v)=>n.textContent=v)
 const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a))

 function compass(target){
  const W=el('compass').clientWidth,half=W/2,span=Math.PI*.55
  const xOf=a=>half+wrapA(a)/span*half
  for(const [n,a] of cache.ticks){
   const r=wrapA(a+yaw)
   n.style.display=Math.abs(r)>span*1.05?'none':''
   n.style.transform='translateX('+xOf(a+yaw).toFixed(1)+'px)'+(n.tagName=='B'?' translateX(-50%)':'')
  }
  let taken=null
  const mark=(id,m)=>{
   const n=el(id)
   if(!m){n.style.display='none';return}
   n.style.display=''
   let r=wrapA(Math.atan2(m.dx,-m.dz)+yaw),edge=Math.abs(r)>span*.84
   r=Math.max(-span*.84,Math.min(span*.84,r))
   let x=half+r/span*half
   if(taken!=null&&Math.abs(x-taken)<56)x=taken+(x<half?56:-56)*(Math.abs(x-half)>half*.8?1:Math.sign(x-taken)||1)
   taken=x
   n.style.transform='translateX('+x.toFixed(1)+'px) translateX(-50%)'
   n.classList.toggle('edge',edge)
   set(n.lastChild,'d'+id,m.d<1.5?'aqui':Math.ceil(m.d)+' m',(s,v)=>s.textContent=v)
   if(m.icon)set(n.firstChild.firstChild,'i'+id,m.icon,(u,v)=>u.setAttribute('href','#i-'+v))
  }
  mark('mk-camp',target.camp);mark('mk-goal',target.aim)
 }

 function hud(s){
  const g=s.g
  // relógio: 14h → 06h (h=30)
  const h=g.h%24,hh=String(Math.floor(h)).padStart(2,'0'),mm=String(Math.floor(g.h*60%60)).padStart(2,'0')
  txt('time',hh+':'+mm)
  const left=Math.max(0,30-g.h)
  txt('dawn',left<1?'amanhecer em '+Math.ceil(left*60)+' min':'amanhecer em '+Math.ceil(left)+'h')
  set(el('dayline').firstChild,'day',((g.h-14)/16*100).toFixed(1),(n,v)=>n.style.left=v+'%')
  // sinais vitais
  for(const [k] of vitalsDef){
   const v=Math.round(g[k]),node=el('v-'+k)
   set(node,'v'+k,v,(n,v)=>{
    n.querySelector('circle+circle').style.strokeDashoffset=(264*(1-v/100)).toFixed(1)
    n.querySelector('small').textContent=v
    n.classList.toggle('low',v<25)
   })
  }
  const f=g.fuel,fire=el('firechip')
  set(fire,'fire',f>0?(f>=1?f.toFixed(1).replace('.',',')+' h':Math.ceil(f*60)+' min'):g.pit?'apagada':'—',(n,v)=>{n.querySelector('b').textContent=v;n.classList.toggle('out',!(f>0));n.classList.toggle('lit',f>0)})
  const tc=el('torchchip'),tv=g.torch>0?(g.torch>=1?g.torch.toFixed(1).replace('.',',')+' h':Math.ceil(g.torch*60)+' min'):''
  set(tc,'torch',tv,(n,v)=>{n.hidden=!v;n.querySelector('b').textContent=v;n.classList.toggle('low',g.torch>0&&g.torch<.35)})
  // missão e retorno
  const goal=el('goal')
  set(goal,'goal',s.goal,(n,v)=>n.textContent=v)
  set(goal,'toast',s.toast,(n,v)=>{n.classList.remove('toast');if(v){void n.offsetWidth;n.classList.add('toast')}})
  txt('target',s.sub)
  el('target').hidden=!s.sub
  compass(s)
  // mira
  const foc=el('focus')
  set(foc,'focus',s.focus?s.focus.t+'|'+s.focus.i:'',(n,v)=>{
   n.hidden=!v;el('crosshair').classList.toggle('on',!!v)
   if(v){n.querySelector('use').setAttribute('href','#i-'+s.focus.i);n.lastChild.textContent=s.focus.t}
  })
  // botão principal
  const a=s.action,btn=el('doit')
  set(btn,'act',a.t+'|'+a.i+'|'+a.mode,(n)=>{
   n.querySelector('.label').textContent=a.t
   n.querySelector('.ico use').setAttribute('href','#i-'+a.i)
   n.className='main '+(a.mode||'')
  })
  el('actions').classList.toggle('idle',a.mode==='idle')
  set(btn,'prog',a.p==null?-1:Math.round(a.p*100),(n,v)=>n.querySelector('.fill').style.strokeDashoffset=v<0?289:(289*(1-v/100)).toFixed(1))
  // botões secundários
  set(el('eat'),'rations',g.rations,(n,v)=>{const b=n.querySelector('sup');b.textContent=v;b.classList.toggle('zero',!v)})
  el('drink').classList.toggle('ready',!el('drink').disabled&&g.water<45)
  el('eat').classList.toggle('ready',!el('eat').disabled&&g.food<35)
  el('sleep').classList.toggle('ready',!el('sleep').disabled&&g.energy<40)
  // inventário rápido
  const keys=['wood','logs','branch','fiber','rock','rope','tinder']
  const sig=keys.map(k=>g[k]).join(',')
  set(el('bagline'),'bag',sig,n=>{
   n.innerHTML=keys.filter(k=>g[k]>0).map(k=>'<span id="b-'+k+'"'+(lastBag[k]!=null&&g[k]>lastBag[k]?' class="bump"':'')+' title="'+names[k]+'">'+ico(itemIcon[k])+g[k]+'</span>').join('')
   keys.forEach(k=>lastBag[k]=g[k])
  })
  // camadas de frio e ferimento
  set(el('frost'),'frost',g.heat<55?((55-g.heat)/55*.8).toFixed(2):'0',(n,v)=>n.style.opacity=v)
  set(el('hurt'),'hurt',g.health<45?((45-g.health)/45*.85).toFixed(2):'0',(n,v)=>{n.style.opacity=v;n.classList.toggle('pulse',g.health<20)})
 }

 function clear(){el('frost').style.opacity=0;el('hurt').style.opacity=0;el('hurt').classList.remove('pulse');cache.frost=cache.hurt=null}

 // ---------- caderno ----------
 function book(){
  const g=game
  el('stock').innerHTML=Object.keys(names).map(k=>'<span class="'+(g[k]?'':'none')+'" title="'+names[k]+'">'+ico(itemIcon[k])+g[k]+'</span>').join('')
  const rows=recipes.map((raw,i)=>{const r=formula(raw),why=reason(raw);return {i,r,why,done:why==='Pronto'}})
  const okSel=rows[sel]&&!rows[sel].done
  if(!okSel)sel=(rows.find(x=>!x.why)||rows.find(x=>!x.done)||rows[0]).i
  el('list').innerHTML=rows.map(({i,r,why,done})=>{
   const [key,label,cost]=r
   const price=Object.entries(cost).map(([n,k])=>qtd(n,k)).join(' · ')||'Kit inicial'
   const st=done?'<span class="st done">'+ico('check')+'</span>':!why?'<span class="st ok">'+ico('check')+'</span>':'<span class="st no">'+ico('lock')+'</span>'
   return '<button data-r="'+i+'" class="'+(i===sel?'sel ':'')+(done?'done':'')+'"><span class="glyph">'+ico(recipeIcon[key])+'</span><span><strong>'+label+'</strong><small>'+(done?'Concluído':why&&why!=='Falta material'?why:price)+'</small></span>'+st+'</button>'
  }).join('')
  detail(rows[sel])
  el('list').querySelector('.sel')?.scrollIntoView({block:'nearest'})
 }
 function detail(row){
  const g=game,[key,label,cost,desc]=row.r,build=['shelter','pit','mat'].includes(key)
  const out={torch:'Tocha acesa na mão',rope:'+1 corda',tinder:'+1 acendedor',logs:'+3 lenhas',sharp:'Machado reforçado'}[key]
  let list=Object.entries(cost).map(([n,k])=>{
   const have=g[n],lack=have<k
   return '<li class="'+(lack?'lack':'')+'">'+ico(itemIcon[n])+'<span>'+names[n]+'</span><span><b>'+have+'</b> / '+k+'</span>'+ico(lack?'close':'check','tick')+'</li>'
  }).join('')
  if(!list)list='<li>'+ico('pack')+'<span>Barraca na mochila</span><span></span>'+ico('check','tick')+'</li>'
  el('detail').innerHTML='<div class="head"><span class="big">'+ico(recipeIcon[key])+'</span><div><span class="tag">'+(build?'Construção · acampamento':'Item')+(out&&!build?' · '+out:'')+'</span><h3>'+label+'</h3></div></div>'
   +'<p class="note">'+desc+'</p><ul>'+list+'</ul>'
   +(row.done?'<p class="done">'+ico('check')+' Já está pronto</p>':(row.why?'<p class="why">'+row.why+(row.why==='Volte ao acampamento'?' — siga o ícone da barraca na bússola':'')+'</p>':'')
   +'<button class="go" data-craft="'+row.i+'" '+(row.why?'disabled':'')+'>'+ico(build?'shelter':'hand')+(build?'Construir':'Fabricar')+'</button>')
 }
 function bind(){
  el('list').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;sel=+b.dataset.r;book()}
  el('detail').onclick=e=>{const b=e.target.closest('[data-craft]');if(b&&!b.disabled)craft(+b.dataset.craft)}
 }
 return {build,hud,clear,book,bind,ico}
})()
