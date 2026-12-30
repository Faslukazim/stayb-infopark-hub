import test from 'node:test'
import assert from 'node:assert/strict'
import {createIntake} from '../api/enquiry.js'
const calls=[],handler=createIntake({fetcher:async(url,opt)=>{calls.push({url,method:opt.method,body:JSON.parse(opt.body)});return new Response(null,{status:JSON.parse(opt.body).health?204:202})}})
const body={name:'Synthetic Guest',phone:'+919999999999',date:'2027-01-02',beds:1,type:'nonac',split:false}
const send=(data,origin='https://www.staybhostels.in')=>handler(new Request(origin+'/api/enquiry',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-vercel-oidc-token':'synthetic-token','x-vercel-forwarded-for':'192.0.2.123'},body:JSON.stringify(data)}))
test('short stay food preference is forwarded exactly, old cached forms remain compatible',async()=>{
 for(const value of [true,false]){assert.equal((await send({...body,stay_type:'short',checkout_date:'2027-01-04',includes_food:value})).status,202);assert.equal(calls.at(-1).body.includes_food,value)}
 assert.equal((await send({...body,stay_type:'short',checkout_date:'2027-01-04'})).status,202);assert.equal('includes_food' in calls.at(-1).body,false)
 const before=calls.length;assert.equal((await send({...body,stay_type:'short',checkout_date:'2027-01-04',includes_food:'no'})).status,400);assert.equal((await send({...body,includes_food:false})).status,400);assert.equal(calls.length,before)
 assert.equal((await send(body)).status,202);assert.equal('includes_food' in calls.at(-1).body,false)
})
test('origin fence and honeypot unchanged',async()=>{const count=calls.length;assert.equal((await send(body,'https://example.invalid')).status,403);assert.equal((await send({...body,website:'spam'})).status,202);assert.equal(calls.length,count)})
