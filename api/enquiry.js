import { isIP } from 'node:net';

const endpoint='https://nivaops.staybhostels.in/api/website/enquiry';
const origins=new Set(['https://www.staybhostels.in','https://staybhostels.in']);
const send=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export function isWebsiteHost(origin){return origins.has(origin);}
export function createIntake({fetcher=fetch}={}){
 return async request=>{
  if(request.method!=='POST'&&request.method!=='HEAD')return send(405);
  const token=request.headers.get('x-vercel-oidc-token')||process.env.VERCEL_OIDC_TOKEN;
  if(request.method==='HEAD'){
   if(!token)return send(503);
   try{
    const r=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(5000),body:JSON.stringify({health:true})});
    return send(r.status===204?204:503);
   }catch{return send(503);}
  }
  if(!isWebsiteHost(request.headers.get('origin')))return send(403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return send(415);
  if(Number(request.headers.get('content-length'))>2048)return send(413);
  let body;
  try{
   const reader=request.body?.getReader();
   if(!reader)return send(400);
   const decoder=new TextDecoder('utf-8',{fatal:true});let raw='',bytes=0;
   for(;;){
    const {done,value}=await reader.read();if(done)break;
    bytes+=value.byteLength;if(bytes>2048){await reader.cancel().catch(()=>{});return send(413);}
    raw+=decoder.decode(value,{stream:true});
   }
   body=JSON.parse(raw+decoder.decode());
  }catch{return send(400);}
  if(!body||typeof body!=='object'||Array.isArray(body))return send(400);
  // Never route a honeypot submission or tell the sender what tripped it.
  if(typeof body.website==='string'&&body.website.trim())return send(202);
  if(!token)return send(503);
  const client=(request.headers.get('x-vercel-forwarded-for')??'').split(',')[0].trim();
  if(!isIP(client))return send(503);
  const {name,phone,date,beds,type,split,stay_type,checkout_date,includes_food}=body;
  // Do not silently strip or downgrade short-stay requests.
  if((stay_type!==undefined&&!['monthly','short'].includes(stay_type))
    ||(stay_type==='short'&&(typeof checkout_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(checkout_date)))
    ||(stay_type==='short'&&includes_food!==undefined&&typeof includes_food!=='boolean')
    ||(stay_type!=='short'&&(checkout_date!=null||includes_food!=null)))return send(400);
  try{
   const r=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    signal:AbortSignal.timeout(5500),body:JSON.stringify({name,phone,date,beds,type,split,client,...(stay_type==='short'?{stay_type,checkout_date,...(typeof includes_food==='boolean'?{includes_food}:{})}:{})})});
   return send([202,400,429].includes(r.status)?r.status:503);
  }catch{return send(503);}
 };
}
export default {fetch:createIntake()};
