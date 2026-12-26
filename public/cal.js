import {title} from './shared.js'
const $=id=>document.getElementById(id),root=$('cal'),now=new Date()
let y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),annual=false,events=[],seq=0
const svg=p=>'<svg viewBox="0 0 24 24"><path d="'+p+'"/></svg>'
const weekdays='日月火水木金土'
const today=(month,n)=>y===now.getFullYear()&&month===now.getMonth()&&n===now.getDate()
function matches(month,n){
 return events.filter(e=>e.year===y&&Number(e.day.slice(4,6))===month+1&&Number(e.day.slice(6))===n)
}
function grid(month,mini){
 let h='',first=new Date(y,month,1).getDay(),last=new Date(y,month+1,0).getDate()
 for(let i=0;i<first;i++)h+=mini?'<span></span>':'<i></i>'
 for(let n=1;n<=last;n++){
 let c=today(month,n)?'today':''
 h+=mini?'<span class="'+c+'">'+n+'</span>':'<button data-n="'+n+'" class="'+c+(n===d?' chosen':'')+'"><span>'+n+'</span>'+(matches(month,n).length?'<b></b>':'')+'</button>'
 }
 return h
}
function draw(zoom=false){
 root.innerHTML='<header><button id="back">'+(annual?svg('M15 5l-7 7 7 7')+(y-1):svg('M15 5l-7 7 7 7')+y)+'</button><button id="next">'+(annual?(y+1):'')+svg('M9 5l7 7-7 7')+'</button></header><div id="notice"></div><section class="'+(zoom?'zoom':'')+'"><h1>'+(annual?y+'年':m+1+'月')+'</h1>'+(annual?'<div class="year">'+Array.from({length:12},(_,i)=>'<button class="mini" data-m="'+i+'"><strong>'+(i+1)+'月</strong>'+grid(i,true)+'</button>').join('')+'</div>':'<div class="week">'+[...weekdays].map(w=>'<span>'+w+'</span>').join('')+'</div><div class="grid">'+grid(m,false)+'</div><div id="list"><h2>'+label()+'</h2></div>')+'</section><footer><button id="today">今日</button><button id="toggle">'+(annual?'月表示':'年間表示')+'</button><button id="refresh">更新</button></footer><dialog id="detail"><header><button id="done">完了</button></header><h2 id="eventtitle"></h2><p>'+y+'年'+label()+'<br>終日</p></dialog>'
 $('back').onclick=()=>{if(annual)y--;annual=true;draw(true)}
 $('next').onclick=()=>move(1)
 $('toggle').onclick=()=>{annual=!annual;draw(true)}
 $('today').onclick=()=>{y=now.getFullYear();m=now.getMonth();d=now.getDate();annual=false;draw(true)}
 $('refresh').onclick=load
 $('done').onclick=()=>$('detail').close()
 root.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{m=+b.dataset.m;annual=false;d=today(m,now.getDate())?now.getDate():1;draw(true);scrollTo(0,0)})
 root.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{d=+b.dataset.n;draw()})
 if(annual)return
 const items=matches(m,d)
 if(!items.length)$('list').insertAdjacentHTML('beforeend','<p>予定なし</p>')
 for(const item of items){
 const b=document.createElement('button');b.className='event';b.innerHTML='<small>終日</small><span></span>›'
 b.querySelector('span').textContent=title(item)
 b.onclick=()=>{$('eventtitle').textContent=title(item);$('detail').showModal()}
 $('list').append(b)
 }
}
function label(){return (m+1)+'月'+d+'日（'+weekdays[new Date(y,m,d).getDay()]+'）'}
function move(step){if(annual)y+=step;else{const t=new Date(y,m+step,1);y=t.getFullYear();m=t.getMonth();d=1}draw(true)}
let sx,sy
root.ontouchstart=e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY}
root.ontouchend=e=>{let dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-sy)*2&&!$('detail').open)move(dx<0?1:-1)}
async function load(){
 let id=++seq
 for(let i=0;i<3;i++)try{
 const res=await fetch('/records',{cache:'no-store',signal:AbortSignal.timeout(4000)})
 const rows=await res.json()
 if(!Array.isArray(rows))throw Error()
 if(id===seq){events=rows;if(!$('detail').open)draw()}
 return
 }catch{await new Promise(r=>setTimeout(r,400))}
 if(id===seq)$('notice').textContent='同期できません。更新をタップしてください。'
}
draw();load()
document.addEventListener('visibilitychange',()=>{if(!document.hidden){$('detail').close();$('today').click();load()}})
window.onpageshow=e=>{if(e.persisted)load()}
