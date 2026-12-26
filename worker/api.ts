export async function api(r:Request,db:D1Database){
 const json=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}})
 const bad=()=>json({error:true},400)
 if(r.method==='GET')return json((await db.prepare('SELECT day,year,name,kind FROM shows WHERE day IS NOT NULL ORDER BY rev DESC').all()).results)
 if(r.method!=='POST'||r.headers.get('content-type')!=='application/json'||r.headers.get('sec-fetch-site')==='cross-site')return bad()
 const {id,day,rev,voice,name,kind}=await r.json<any>()
 if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(rev))return bad()
 if(voice){
 if(typeof name!=='string'||typeof kind!=='string'||name.length>40||kind.length>40)return bad()
 await db.prepare('INSERT INTO shows(id,voice,name,kind) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET voice=excluded.voice,name=excluded.name,kind=excluded.kind WHERE shows.voice<excluded.voice').bind(id,rev,name,kind).run()
 }else{
 if(day!==null){
 if(typeof day!=='string'||!/^\d{8}$/.test(day))return bad()
 const iso=day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6)
 const d=new Date(iso)
 if(!isFinite(+d)||d.toISOString().slice(0,10)!==iso||+d>Date.now()+32400000)return bad()
 }
 const year=new Date(Date.now()+32400000).getUTCFullYear()
 const row=await db.prepare('INSERT INTO shows(id,day,year,rev) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,year=excluded.year,rev=excluded.rev WHERE shows.rev<=excluded.rev RETURNING day').bind(id,day,year,rev).first()
 if(!row||row.day!==day)return bad()
 }
 return json({ok:true})
}
