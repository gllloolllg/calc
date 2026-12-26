'use client'
import {useEffect} from 'react'
export default function Screen({id}:{id:string}){
 useEffect(()=>{const script=document.createElement('script');script.type='module';script.src='/'+id+'.js'+(id==='calc'?'?v=3':'');document.body.append(script)},[id])
 return <main id={id}/>
}
