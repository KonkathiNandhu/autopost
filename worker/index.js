const ASSETS=__ASSETS__;

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*'}})}
function targetFromDestination(destination){
  if(destination?.chatId)return destination.chatId;
  try{const u=new URL(destination?.url||'');const part=u.pathname.split('/').filter(Boolean)[0];return part?`@${part.replace(/^@/,'')}`:null}catch{return null}
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==='OPTIONS')return new Response('',{headers:{'access-control-allow-origin':'*','access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS'}});
  if(url.pathname==='/api/meta/whatsapp/webhook'){
    if(request.method==='GET'){
      const mode=url.searchParams.get('hub.mode'),token=url.searchParams.get('hub.verify_token'),challenge=url.searchParams.get('hub.challenge');
      if(mode==='subscribe'&&token&&env.WHATSAPP_WEBHOOK_VERIFY_TOKEN&&token===env.WHATSAPP_WEBHOOK_VERIFY_TOKEN)return new Response(challenge||'',{status:200,headers:{'content-type':'text/plain'}});
      return json({error:'Webhook verification failed.'},403);
    }
    if(request.method==='POST')return new Response('EVENT_RECEIVED',{status:200});
  }
  if(url.pathname==='/api/health')return json({ok:true,service:'telegram-publisher'});
  if(['/api/accounts','/api/accounts/configure','/api/accounts/login'].includes(url.pathname)){
    if(!env.PERSONAL_TELEGRAM_URL||!env.PERSONAL_SERVICE_TOKEN)return json({ready:false,error:'Telegram connection service needs hosting before credentials can be saved.',message:'Connection service is not hosted yet. Credential entry is disabled until the server is configured.'},url.pathname.endsWith('configure')?503:200);
    try{
      const endpoint=new URL(url.pathname.endsWith('configure')?'/configure':url.pathname.endsWith('login')?'/login':'/status',env.PERSONAL_TELEGRAM_URL);
      if(endpoint.protocol!=='https:')return json({error:'HTTPS service required.'},503);
      if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return json({error:'Invalid request origin'},403);
      const response=await fetch(endpoint,{method:request.method,headers:{authorization:`Bearer ${env.PERSONAL_SERVICE_TOKEN}`,'content-type':'application/json'},...(request.method==='POST'?{body:await request.text()}:{}),signal:AbortSignal.timeout(10000)});
      const result=await response.json();return json(response.ok?result:{error:result.detail||'Connection service rejected the request.'},response.status);
    }catch{return json({error:'Telegram connection service is unavailable.',ready:false},503);}
  }
  if(url.pathname==='/api/publish'&&request.method==='POST'){
    try{
      const body=await request.json(), target=targetFromDestination(body.destination), post=body.post||{};
      if(body.destination?.platform!=='Telegram')return json({error:'This destination requires assisted publishing. Telegram cannot publish to WhatsApp or Facebook.'},400);
      if(env.TELEGRAM_PUBLISH_MODE==='personal'){
        if(!env.PERSONAL_TELEGRAM_URL||!env.PERSONAL_SERVICE_TOKEN)return json({error:'Connect the personal Telegram service before publishing.'},503);
        if(!target)return json({error:'A valid Telegram destination is required.'},400);
        const endpoint=new URL('/publish',env.PERSONAL_TELEGRAM_URL);
        if(endpoint.protocol!=='https:')return json({error:'Personal Telegram service requires HTTPS.'},503);
        const text=`${post.title||'Job post'}\n\n${String(post.content||'').replace(/<[^>]+>/g,' ').trim()}`;
        const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${env.PERSONAL_SERVICE_TOKEN}`},body:JSON.stringify({target,text}),signal:AbortSignal.timeout(25000)});
        const result=await response.json();
        return json(response.ok?result:{error:result.detail||'Personal Telegram publishing failed.'},response.status);
      }
      return json({error:'No personal Telegram account connected. Open Integrations to set up your account.'},503);
    }catch(error){return json({error:error.message||'Publishing failed.'},500)}
  }
  const path=url.pathname==='/'?'/index.html':url.pathname;
  const asset=ASSETS[path]||ASSETS['/index.html'];
  if(!asset)return new Response('Not found',{status:404});
  return new Response(asset.body,{headers:{'content-type':asset.type,'cache-control':'no-cache'}});
}}
