export function title({day,year,name,kind}){
 let n=year-Number(day.slice(0,4))
 if(name&&!kind)return name+'の記念日'
 return (name?name+' ':'')+n+(kind==='誕生日'?'歳の誕生日':'回目の'+(name&&kind?kind:'記念日'))
}
export async function request(body,path='/records'){
 for(let i=0;i<3;i++){
 try{
 const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(path==='/records'?3500:15000)})
 const out=await res.json()
 if(res.ok&&(out.ok||typeof out.name==='string'))return out
 if(res.status===400)throw Object.assign(new Error(out.error||'保存不可'),{stop:true})
 }catch(e){if(e.stop)throw e}
 if(i<2)await new Promise(r=>setTimeout(r,350*(i+1)))
 }
 throw Error('通信失敗')
}
