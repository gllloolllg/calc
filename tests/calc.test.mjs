import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {title} from '../public/shared.js'

test('名前と種類の組み合わせ',()=>{
 for(const [name,kind,expected] of [
 ['けんちゃん','誕生日','けんちゃん 26歳の誕生日'],
 ['やまださん','結婚記念日','やまださん 26回目の結婚記念日'],
 ['','誕生日','26歳の誕生日'],['','結婚記念日','26回目の記念日'],
 ['けん','','けんの記念日'],['','','26回目の記念日']
 ])assert.equal(title({day:'20000503',year:2026,name,kind}),expected)
})

function fixture(){
 const keys=[],elements={},calls=[],timers=[]
 const element=()=>({style:{},classList:new Set(),clientWidth:398,append:b=>keys.push(b),setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({width:200})})
 const document={getElementById:id=>id==='debug'?null:elements[id]??=element(),createElement:element}
 let time=0
 class Recorder{
  start(){this.state='recording'}
  stop(){this.state='inactive';this.onstop?.()}
 }
 const env={document,window:{addEventListener(){}},crypto,performance:{now:()=>time},MediaRecorder:Recorder,
 navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[]})}},
 setTimeout:(cb,ms)=>timers.push({cb,ms}),request:async b=>{calls.push(b);return {ok:true}},title}
 const code=readFileSync(new URL('../public/calc.js',import.meta.url),'utf8').replace(/^import .*$/m,'')
 runInNewContext(code,env)
 const btn=k=>keys.find(b=>(b.textContent||b['aria-label'])===k)
 btn('.').classList.remove=btn('.').classList.delete
 const input=s=>{for(const k of s)btn(k).onclick()}
 return {env,input,keys,elements,calls,timers,advance:ms=>time+=ms,btn}
}

test('日付を一度だけ保存し、任意の減算で日付が戻る',async()=>{
 const f=fixture()
 assert.equal(f.keys.length,20)
 f.input('20000503+23+34−8=')
 assert.equal(f.calls.length,1)
 assert.equal(f.calls[0].day,'20000503')
 assert.equal(f.elements.value.textContent,'20,000,503')
 await Promise.resolve()
 assert.equal(f.timers[0].ms,500)
 f.timers[0].cb()
 assert.equal(f.btn('.').classList.has('fail'),false)
 f.btn('AC').onclick()
 f.input('2+3=')
 assert.equal(f.elements.value.textContent,'5')
})

test('不正な日付では紫を点滅',()=>{
 const f=fixture()
 f.input('20000231+23−8=')
 assert.equal(f.calls.length,0)
 f.timers[0].cb()
 assert.ok(f.btn('.').classList.has('fail'))
 f.timers[1].cb()
 assert.equal(f.btn('.').classList.has('fail'),false)
})

test('録音の2秒境界と再録音のID',async()=>{
 const f=fixture()
 f.env.analyze=m=>f.calls.push(m.s.id)
 f.input('123')
 for(const ms of [0,1999,2000,2001,2001]){
  await f.env.record()
  f.advance(ms)
  f.env.finish(true)
  if(ms<=2000){
   assert.equal(f.elements.value.textContent,'123')
   assert.equal(f.calls.length,0)
  }
 }
 assert.equal(f.calls.length,2)
 assert.equal(f.calls[0],f.calls[1])
})
