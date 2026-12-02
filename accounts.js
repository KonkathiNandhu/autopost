const previousIntegrations=integrations;
const API_BASE=location.hostname==='autopost.uprisehq.co'?'https://jobpost-automation.nandu-k.chatgpt.site':'';
document.querySelector('.nav-badge').textContent=state.queue.length;
integrations=function(){
  setTimeout(loadTelegramAccounts,0);
  return `<div class="page">${head('Connections','Integrations','Connect the account you want to publish from.')}<div class="section-grid"><div class="panel integration-card"><div class="integration-logo telegram">➤</div><div><h3>Telegram personal account</h3><p>Publish from your own Telegram identity.</p><div id="telegram-account-status" role="status">Checking connection…</div></div><button class="button small ghost" data-action="account-add">＋ Add account</button></div><div class="panel integration-card"><div class="integration-logo whatsapp">◔</div><div><h3>WhatsApp</h3><p>Business account connection</p><span class="status manual">Not connected</span></div><button class="button small ghost" data-action="channel-account" data-channel="WhatsApp">＋ Add account</button></div><div class="panel integration-card"><div class="integration-logo facebook">f</div><div><h3>Facebook</h3><p>Page and group connection</p><span class="status manual">Not connected</span></div><button class="button small ghost" data-action="channel-account" data-channel="Facebook">＋ Add account</button></div></div><div class="panel" style="margin-top:20px;padding:22px"><div class="notice"><strong>Account security.</strong> API keys stay on the secure connection service. The account card shows identity details only.</div></div></div>`;
};
pages.integrations=integrations;
async function loadTelegramAccounts(){
  const target=document.querySelector('#telegram-account-status');if(!target)return;
  try{const response=await fetch('/api/accounts');const data=await response.json();
    if(data.connected){const account=data.account||{};const name=[account.firstName,account.lastName].filter(Boolean).join(' ')||'Telegram account';const username=account.username?`@${account.username}`:'No public username';target.innerHTML=`<strong>${name}</strong><br><small>${username} · ID ${account.id||'—'}${account.phone?` · phone ending ${account.phone}`:''}</small><br><span class="status active" style="display:inline-block;margin-top:8px">Connected · Ready to publish</span>`;return}
    target.innerHTML=`<strong class="connection-offline">Connection service unavailable</strong><br><small>${esc(data.message||'The hosted personal Telegram service is offline.')}</small><div class="connection-actions"><button class="button small ghost" data-action="account-refresh">Retry connection</button><button class="button small ghost" data-action="account-settings">Connection settings</button></div>`;
  }catch{target.innerHTML='<strong class="connection-offline">Connection service unavailable</strong><br><small>The hosted Telegram service could not be reached. Your API keys were not collected.</small><div class="connection-actions"><button class="button small ghost" data-action="account-refresh">Retry connection</button><button class="button small ghost" data-action="account-settings">Connection settings</button></div>';}
}
document.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(action==='account-login'){
    const button=event.target.closest('button');button.disabled=true;
    try{
      const body={};for(const field of ['phone','code','password']){const input=document.querySelector('#telegram-'+field);if(input)body[field]=input.value;}
      const response=await fetch(`${API_BASE}/api/accounts/login`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Login failed.');
      const form=document.querySelector('#telegram-login-fields');
      form.innerHTML=result.step==='connected'?'<p>Account connected. You can now publish from your personal account.</p>':`<label>${result.step==='code'?'Telegram login code':'Two-step verification password'}<input id="telegram-${result.step}" type="${result.step==='password'?'password':'text'}" autocomplete="off"></label><button class="button primary" data-action="account-login">Continue</button>`;
    }catch(error){document.querySelector('#account-setup-message').textContent=error.message;}finally{button.disabled=false;}return;
  }
  if(action==='account-refresh')return loadTelegramAccounts();
  if(action==='account-settings'){modal('<div class="eyebrow">Telegram personal account</div><h2>Connection settings</h2><p class="modal-copy">API ID and API hash are saved only on the private Telegram service. They are never shown in this dashboard.</p><div class="notice">If the service is unavailable, the keys cannot be changed from the browser yet. Start or redeploy the personal Telegram service, then return here and use Add account.</div><div class="modal-actions"><button class="button ghost" data-action="modal-close">Close</button><button class="button primary" data-action="account-add">Manage API keys</button></div>');return}
  if(action==='channel-account'){const channel=event.target.closest('[data-channel]').dataset.channel;const isWhatsApp=channel==='WhatsApp';modal(`<div class="eyebrow">${channel} integration</div><h2>${isWhatsApp?'WhatsApp Business':'Facebook Page'}</h2><p class="modal-copy"><strong class="connection-offline">Not connected yet</strong><br>${isWhatsApp?'Connect a WhatsApp Business Platform phone number and Business Portfolio to enable business messaging. WhatsApp Groups and Communities remain assisted destinations.':'Connect a Facebook Page through Meta Login to enable Page publishing. Facebook Groups remain assisted destinations.'}</p><div class="notice"><strong>Telegram is separate.</strong> Your personal Telegram connection is ready and will continue working independently.</div><div class="modal-actions"><button class="button ghost" data-action="modal-close">Close</button></div>`);return}
  if(action==='account-credentials'){
    const button=event.target.closest('button');button.disabled=true;
    try{
      const response=await fetch(`${API_BASE}/api/accounts/configure`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({api_id:Number(document.querySelector('#telegram-api-id').value),api_hash:document.querySelector('#telegram-api-hash').value.trim()})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Credentials could not be saved.');
      document.querySelector('#telegram-api-hash').value='';document.querySelector('#account-setup-message').textContent='Application credentials saved securely on the Telegram service.';
    }catch(error){document.querySelector('#account-setup-message').textContent=error.message;}finally{button.disabled=false;}
    return;
  }
  if(action!=='account-add')return;
  modal(`<h2>Add Telegram account</h2><p>Checking whether secure account login is available…</p><div id="account-setup-message" role="status"></div><div class="modal-actions"><button class="button ghost" data-action="modal-close">Close</button></div>`);
  const message=document.querySelector('#account-setup-message');
  try{const response=await fetch(`${API_BASE}/api/accounts`);const data=await response.json();message.textContent=data.connected?'This personal Telegram account is already connected.':data.message||'Configure your Telegram application credentials.';
    message.insertAdjacentHTML('beforebegin',`<label>Telegram API ID<input id="telegram-api-id" type="number" min="1" autocomplete="off" placeholder="Your API ID" ${data.ready?'':'disabled'}></label><label>Telegram API hash<input id="telegram-api-hash" type="password" autocomplete="new-password" placeholder="Your API hash" ${data.ready?'':'disabled'}></label><button class="button primary" data-action="account-credentials" ${data.ready?'':'disabled'}>Save credentials securely</button>`);
    if(data.ready&&!data.connected)message.insertAdjacentHTML('beforebegin','<div id="telegram-login-fields"><label>Phone number with country code<input id="telegram-phone" type="tel" placeholder="+91…" autocomplete="off"></label><button class="button primary" data-action="account-login">Send login code</button></div>');
  }catch{message.textContent='The connection service is unavailable. No account details were collected.';}
});
