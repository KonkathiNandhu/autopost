const ASSETS=__ASSETS__;

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*'}})}
function targetFromDestination(destination){
  if(destination?.chatId)return destination.chatId;
  try{const u=new URL(destination?.url||'');const part=u.pathname.split('/').filter(Boolean)[0];return part?`@${part.replace(/^@/,'')}`:null}catch{return null}
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==='OPTIONS')return new Response('',{headers:{'access-control-allow-origin':'*','access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS'}});
  if(url.pathname==='/api/health')return json({ok:true,service:'telegram-publisher'});
  if(url.pathname==='/api/accounts')return json({ready:false,message:'Personal account login needs a hosted Telegram connection service and Telegram API ID/API hash. The bot connection does not connect your personal account. Account login is not available yet.'});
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
      if(!env.TELEGRAM_BOT_TOKEN)return json({error:'Telegram is not configured on the live server.'},503);
      if(!target)return json({error:'Add a public Telegram username or numeric chat ID to this destination.'},400);
      const text=`${post.title||'Job post'}\n\n${String(post.content||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()}`;
      const telegram=await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:target,text,disable_web_page_preview:true})});
      const result=await telegram.json();
      if(!telegram.ok||!result.ok)return json({error:result.description||'Telegram rejected the post.'},502);
      return json({ok:true,messageId:result.result?.message_id||null});
    }catch(error){return json({error:error.message||'Publishing failed.'},500)}
  }
  const path=url.pathname==='/'?'/index.html':url.pathname;
  const asset=ASSETS[path]||ASSETS['/index.html'];
  if(!asset)return new Response('Not found',{status:404});
  return new Response(asset.body,{headers:{'content-type':asset.type,'cache-control':'no-cache'}});
}}
