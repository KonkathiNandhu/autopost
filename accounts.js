const previousIntegrations=integrations;
document.querySelector('.nav-badge').textContent=state.queue.length;
integrations=function(){
  setTimeout(loadTelegramAccounts,0);
  return `<div class="page">${head('Connections','Integrations','Connect the account you want to publish from.')}<div class="panel" style="padding:24px"><h2>Telegram personal account</h2><p>Publish using your own Telegram account and its existing posting permissions.</p><div id="telegram-account-status" role="status">Checking connection…</div><div style="display:flex;gap:12px;margin-top:20px"><button class="button primary" data-action="account-add">＋ Add account</button><button class="button ghost" data-action="account-refresh">Refresh status</button></div></div><div class="panel" style="padding:24px;margin-top:20px"><h2>Other connections</h2><p>WhatsApp and Facebook: assisted publishing. No automatic account connection is configured.</p></div></div>`;
};
pages.integrations=integrations;
async function loadTelegramAccounts(){
  const target=document.querySelector('#telegram-account-status');if(!target)return;
  try{const response=await fetch('/api/accounts');const data=await response.json();
    if(data.connected){target.innerHTML='<strong>Personal account connected</strong><br><small>Your Telegram account is ready for campaign publishing.</small>';return}
    target.textContent=data.ready?'Personal Telegram service is available. Add an account to continue.':data.message||'Account connection needs server setup.';
  }catch{target.textContent='Connection service unavailable. Please try again later.';}
}
document.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(action==='account-login'){
    const button=event.target.closest('button');button.disabled=true;
    try{
      const body={};for(const field of ['phone','code','password']){const input=document.querySelector('#telegram-'+field);if(input)body[field]=input.value;}
      const response=await fetch('/api/accounts/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Login failed.');
      const form=document.querySelector('#telegram-login-fields');
      form.innerHTML=result.step==='connected'?'<p>Account connected. You can now publish from your personal account.</p>':`<label>${result.step==='code'?'Telegram login code':'Two-step verification password'}<input id="telegram-${result.step}" type="${result.step==='password'?'password':'text'}" autocomplete="off"></label><button class="button primary" data-action="account-login">Continue</button>`;
    }catch(error){document.querySelector('#account-setup-message').textContent=error.message;}finally{button.disabled=false;}return;
  }
  if(action==='account-refresh')return loadTelegramAccounts();
  if(action==='account-credentials'){
    const button=event.target.closest('button');button.disabled=true;
    try{
      const response=await fetch('/api/accounts/configure',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({api_id:Number(document.querySelector('#telegram-api-id').value),api_hash:document.querySelector('#telegram-api-hash').value.trim()})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Credentials could not be saved.');
      document.querySelector('#telegram-api-hash').value='';document.querySelector('#account-setup-message').textContent='Application credentials saved securely on the Telegram service.';
    }catch(error){document.querySelector('#account-setup-message').textContent=error.message;}finally{button.disabled=false;}
    return;
  }
  if(action!=='account-add')return;
  modal(`<h2>Add Telegram account</h2><p>Checking whether secure account login is available…</p><div id="account-setup-message" role="status"></div><div class="modal-actions"><button class="button ghost" data-action="modal-close">Close</button></div>`);
  const message=document.querySelector('#account-setup-message');
  try{const response=await fetch('/api/accounts');const data=await response.json();message.textContent=data.connected?'This personal Telegram account is already connected.':data.message||'Configure your Telegram application credentials.';
    message.insertAdjacentHTML('beforebegin',`<label>Telegram API ID<input id="telegram-api-id" type="number" min="1" autocomplete="off" placeholder="Your API ID" ${data.ready?'':'disabled'}></label><label>Telegram API hash<input id="telegram-api-hash" type="password" autocomplete="new-password" placeholder="Your API hash" ${data.ready?'':'disabled'}></label><button class="button primary" data-action="account-credentials" ${data.ready?'':'disabled'}>Save credentials securely</button>`);
    if(data.ready&&!data.connected)message.insertAdjacentHTML('beforebegin','<div id="telegram-login-fields"><label>Phone number with country code<input id="telegram-phone" type="tel" placeholder="+91…" autocomplete="off"></label><button class="button primary" data-action="account-login">Send login code</button></div>');
  }catch{message.textContent='The connection service is unavailable. No account details were collected.';}
});
