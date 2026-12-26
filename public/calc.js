import {title,request} from './shared.js'
const $=id=>document.getElementById(id)
const icon=body=>'<svg aria-hidden="true" viewBox="0 0 42 42">'+body+'</svg>'
const clock=icon('<circle cx="21" cy="21" r="16.6" stroke-width="5.7"/><path d="M21 12v10h-8" stroke-width="4"/>')
const calculator=icon('<g fill="currentColor" stroke="none"><rect x="7" y="1" width="28" height="40" rx="5"/><g fill="#202020"><rect x="11" y="5" width="20" height="10" rx="2"/>'+[20,27,34].map(y=>[13.7,21,28.3].map(x=>'<circle cx="'+x+'" cy="'+y+'" r="2.55"/>').join('')).join('')+'</g></g>')
const sign=d=>icon('<path d="'+d+'" stroke-width="4.9"/>')
const marks={
 del:icon('<path stroke-width="4" d="M16.8 6H34Q37 6 37 9V33Q37 36 34 36H17Q15 36 13.5 34.4L2.7 22.4Q1.5 21 2.7 19.6L13.5 7.6Q15 6 16.8 6Z"/><path stroke-width="3.5" d="m17 15.4 11.3 11.3m0-11.3L17 26.7"/>'),
 '%':icon('<g stroke-width="4"><ellipse cx="9.3" cy="11.9" rx="5.1" ry="7"/><ellipse cx="32.7" cy="30.1" rx="5.1" ry="7"/><path d="M10.3 37L31.7 5"/></g>'),
 '÷':icon('<path d="M7.6 21h26.8" stroke-width="4.9"/><g fill="currentColor" stroke="none"><circle cx="21" cy="10" r="3.35"/><circle cx="21" cy="32" r="3.35"/></g>'),
 '×':sign('M10.45 10.45l21.1 21.1m0-21.1-21.1 21.1'),
 '−':sign('M7.6 21h26.8'),'+':sign('M7.6 21h26.8M21 7.6v26.8'),
 '=':sign('M9.7 14.7h22.6M9.7 27.3h22.6'),
 '±':icon('<path stroke-width="3.5" d="M4.5 13h10.2M9.6 7.9v10.2M27.2 31h10.2M10 37 31.8 5"/>')
}
$('calc').innerHTML='<header><button id="history" aria-label="履歴">'+clock+'</button><button id="menu" aria-label="設定">'+calculator+'</button></header><div id="display"><div id="expr"></div><div id="value">0</div></div><div id="keys"></div><dialog id="sheet"><header><span id="heading"></span><button id="close">完了</button></header><div id="inside"></div></dialog>'
let dot,session,acc=null,op='',x='0',fresh=true,history=[],mic,micError="",magic=false,armed=false,subtract=false,serial=0
const stamp=()=>serial=Math.max(Date.now(),serial+1)
const format=s=>s.replace(/^(-?\d+)/,n=>Number(n).toLocaleString('en-US'))
function paint(){
 const t=format(x)
 $('value').textContent=t
 const value=$('value'),width=$('display').clientWidth
 const size=Math.min(78,width*72/398)
 value.style.fontSize=size+'px'
 const actual=value.getBoundingClientRect().width
 if(actual>width)value.style.fontSize=(size*(width-1)/actual)+'px'
 $('expr').textContent=op?format(String(acc))+' '+op:''
}
window.addEventListener('resize',paint)
function reset(){acc=null;op='';x='0';fresh=true;subtract=false}
function info(){
 if(!$('debug'))return
 if(micError){$('debug').textContent=micError;return}
 let s=session
 $('debug').textContent=s?['ID　'+s.id.slice(0,8),'録音　'+(s.audio||'なし'),'日付　'+(s.day||'未入力'),'保存　'+(s.status||'待機中'),'呼び名　'+(s.name||'―'),'種類　'+(s.kind||'―'),s.day?title({...s,year:new Date().getFullYear()}):''].join('\n'):'待機中'
}
function show(t,h){$('heading').textContent=t;$('inside').innerHTML=h;$('sheet').showModal();info()}
$('close').onclick=()=>$('sheet').close()
$('menu').onclick=()=>{
 show('電卓の設定','<a href="/calendar">カレンダーを開く　↗</a><p>音声解析</p><input type="password" id="token" autocomplete="off" placeholder="Gemini API キー"><small>キーはこの画面を閉じてもタブを終了するまで有効です。入力を空にすると解除されます。音声はサーバー経由で Google に送信します。相手の了承を得てから録音してください。日付と解析結果は保存されます。</small><button id="permission">マイクの使用を許可</button><p>操作方法</p><small>小数点を長押しし、赤くなってから話します。赤くなってから2秒以内に離すと取り消し、2秒を超えて離すと送信します。西暦8桁 → ＋ → 数字 → − → 数字 → ＝。録音なしでも8桁から開始できます。紫は日付が不正または保存未確認の合図です。履歴を長押しすると状態を確認できます。</small>')
 $('token').value=sessionStorage.gkey||''
 $('token').oninput=e=>sessionStorage.gkey=e.target.value.trim()
 $('permission').onclick=async e=>{let b=e.target;try{stop(await navigator.mediaDevices.getUserMedia({audio:true}));b.textContent='マイク使用可'}catch{b.textContent='マイクを許可してください'}}
}
function press(b,short,long){
 let timer,ran=false,pid
 b.oncontextmenu=e=>e.preventDefault()
 b.onpointerdown=e=>{if(pid!=null)return;pid=e.pointerId;b.setPointerCapture(pid);ran=false;timer=setTimeout(()=>{ran=true;long()},500)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(pid!==e.pointerId)return;pid=null;clearTimeout(timer);if(ran){if(b===dot)finish(e.type==='pointerup')}else if(e.type==='pointerup')short()}
 b.onclick=e=>{if(e.detail===0)short()}
}
press($('history'),()=>{show('履歴','<pre id="past"></pre>');$('past').textContent=history.join('\n')||'履歴なし'},()=>show('動作確認','<p id="debug"></p>'))
function start(){session={id:crypto.randomUUID()};return session}
function save(s,day){
 let rev=s.rev=stamp()
 s.day=day;s.status=day?'送信中':'待機中';info()
 request({id:s.id,rev,day}).then(()=>{if(s.rev===rev)s.status=day?'保存済み':'待機中'}).catch(()=>{if(s.rev===rev)s.status='保存失敗'}).finally(info)
}
function key(k){
 if(k==='AC'){
 if(magic){if(session.day)save(session,null);session.status='待機中';magic=false;armed=true}
 reset()
 }else if(/^\d$/.test(k)){
 if(fresh||x==='0')x=k;else if(x.length<14)x+=k
 fresh=false
 }else if(k==='.'){if(fresh)x='0';if(!x.includes('.'))x+='.';fresh=false}
 else if(k==='del'){if(!fresh)x=x.slice(0,-1).replace(/^-$|^$/,'0')}
 else if(k==='%'){x=String(+x/100);fresh=false}
 else{
 if(k==='+'&&acc===null&&!fresh&&(armed||/^\d{8}$/.test(x))){
 const s=armed?session:start()
 armed=false;magic=true
 const iso=x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6)
 const d=new Date(iso)
 s.raw=x
 const current=new Date().getFullYear()+'-'+iso.slice(5)
 if(/^\d{8}$/.test(x)&&new Date(current).toJSON()?.startsWith(current)&&isFinite(+d)&&d.toISOString().startsWith(iso)&&+d<=Date.now()+32400000)save(s,x)
 else s.status='無効な日付、または今年にない日付'
 }
 if(k==='='&&magic&&subtract&&!fresh&&op==='−'){
 const s=session
 x=s.raw;magic=false;subtract=false;acc=null;op='';fresh=true
 setTimeout(()=>{if(s.status!=='保存済み'){dot.classList.add('fail');setTimeout(()=>dot.classList.remove('fail'),280)}},500)
 }else{
 if(op&&!fresh){
 const a=acc,b=Number(x),v={'+':a+b,'−':a-b,'×':a*b,'÷':a/b}[op]
 if(!isFinite(v)){reset();x='エラー';paint();return}
 x=String(Number(v.toPrecision(14)))
 if(!magic)history.unshift(a+' '+op+' '+b+' = '+x)
 }
 op=k==='='?'':k;acc=op?Number(x):null;fresh=true;subtract=magic&&k==='−'
 }
 }
 paint()
}
for(const k of ['del','AC','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','±','0','.','=']){
 const b=document.createElement('button');$('keys').append(b)
 if(marks[k]){b.innerHTML=marks[k];b.setAttribute('aria-label',k==='del'?'一文字削除':k)}else b.textContent=k
 if(k==='.'){dot=b;press(b,()=>key(k),record)}
 else b.onclick=()=>{if(k==='±'){x=String(-Number(x));paint()}else key(k)}
}
paint()
function stop(stream){stream?.getTracks().forEach(t=>t.stop())}
async function record(){
 const m=mic={chunks:[]}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(mic!==m){stop(stream);return}
  m.stream=stream
  const rec=m.rec=new MediaRecorder(stream)
  rec.ondataavailable=e=>m.chunks.push(e.data)
  rec.onstop=()=>{if(m.s)analyze(m)}
  rec.start()
  m.started=performance.now()
  m.previous=session?.end&&Date.now()-session.end<=180000?session:null
  dot.classList.add('record')
 }catch{
  stop(m.stream)
  if(mic===m){mic=null;micError='マイク使用不可';info()}
 }
}
function finish(released=false){
 const m=mic
 if(!m)return
 mic=null
 dot.classList.remove('record')
 if(m.rec?.state==='recording'){
  // Commit only after a valid release, leaving prior analysis untouched on cancel.
  if(released&&performance.now()-m.started>2000){
   micError=''
   const s=m.s=m.previous||start()
   if(!s.day){armed=true;magic=false;reset();paint()}
   s.end=Date.now()
   s.voice=m.rev=stamp()
   s.audio='解析中'
   info()
  }else{
   m.rec.ondataavailable=null
   m.rec.onstop=null
   m.chunks.length=0
  }
  m.rec.stop()
 }
 stop(m.stream)
}
window.addEventListener('pagehide',()=>finish())
async function analyze(m){
 const {s,rev}=m
 try{
 const blob=new Blob(m.chunks,{type:m.rec.mimeType})
 const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer())
 const samples=audio.getChannelData(0)
 const buffer=new ArrayBuffer(44+2*samples.length),v=new DataView(buffer)
 const str=(i,t)=>[...t].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)))
 str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
 for(const [i,n] of [[4,buffer.byteLength-8],[16,16],[24,16000],[28,32000],[40,buffer.byteLength-44]])v.setUint32(i,n,true)
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
 samples.forEach((x,i)=>v.setInt16(44+2*i,32767*Math.max(-1,Math.min(1,x)),true))
 let binary=''
 for(let i=0;i<buffer.byteLength;i+=8192)binary+=String.fromCharCode(...new Uint8Array(buffer.slice(i,i+8192)))
 const {name,kind}=await request({key:sessionStorage.gkey,data:btoa(binary)},'/listen')
 if(s.voice!==rev)return
 await request({id:s.id,rev,voice:true,name,kind})
 if(s.voice===rev)Object.assign(s,{name,kind,audio:name||kind?'解析済み':'聞き取り不可'})
 }catch(e){if(s.voice===rev)s.audio=e.message}
 info()
}
