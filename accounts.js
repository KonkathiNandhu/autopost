const previousIntegrations=integrations;
document.querySelector('.nav-badge').textContent=state.queue.length;
integrations=function(){
  setTimeout(loadTelegramAccounts,0);
  return `<div class="page">${head('Connections','Integrations','Connect the account you want to publish from.')}<div class="panel" style="padding:24px"><h2>Telegram personal account</h2><p>Publish using your own Telegram account and its existing posting permissions.</p><div id="telegram-account-status" role="status">Checking connection…</div><div style="display:flex;gap:12px;margin-top:20px"><button class="button primary" data-action="account-add">＋ Add account</button><button class="button ghost" data-action="account-refresh">Refresh status</button></div></div><div class="panel" style="padding:24px;margin-top:20px"><h2>Other connections</h2><p>WhatsApp and Facebook: assisted publishing. No automatic account connection is configured.</p></div></div>`;
};
pages.integrations=integrations;
async function loadTelegramAccounts(){
  const target=document.querySelector('#telegram-account-status');if(!target)return;
  try{const response=await fetch('/api/accounts');const data=await response.json();target.textContent=data.ready?'Personal Telegram service is available. Add an account to continue.':data.message||'Account connection needs server setup.';}catch{target.textContent='Connection service unavailable. Please try again later.';}
}
document.addEventListener('click',async event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(action==='account-refresh')return loadTelegramAccounts();
  if(action!=='account-add')return;
  modal(`<h2>Add Telegram account</h2><p>Checking whether secure account login is available…</p><div id="account-setup-message" role="status"></div><div class="modal-actions"><button class="button ghost" data-action="modal-close">Close</button></div>`);
  const message=document.querySelector('#account-setup-message');
  try{const response=await fetch('/api/accounts');const data=await response.json();message.textContent=data.message||'Personal account login is not configured yet.';}catch{message.textContent='The connection service is unavailable. No account details were collected.';}
});
