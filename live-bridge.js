(function(){
  const STORAGE='jobpost-state';
  const API_BASE=location.hostname==='autopost.uprisehq.co'?'https://jobpost-automation.nandu-k.chatgpt.site':'';
  const esc=(v)=>String(v??'');
  function notify(message){
    const toast=document.querySelector('.toast');
    if(toast){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2600)}
  }
  document.addEventListener('click',async(e)=>{
    const button=e.target.closest('[data-action="queue-run"]');
    if(!button)return;
    e.preventDefault();e.stopImmediatePropagation();
    const id=Number(button.dataset.id), state=JSON.parse(localStorage.getItem(STORAGE)||'{}');
    const task=(state.queue||[]).find(x=>x.id===id), post=(state.posts||[]).find(x=>x.id===task?.postId), dest=(state.destinations||[]).find(x=>x.id===task?.destinationId);
    if(!task||!post||!dest){notify('Publishing details are incomplete.');return}
    button.disabled=true;button.textContent='Publishing…';
    try{
      const response=await fetch(`${API_BASE}/api/publish`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({destination:dest,post:{title:post.title,content:post.content}})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Telegram rejected the post.');
      task.status='Published';task.scheduled='Completed now';task.publishedAt=Date.now();state.activity=state.activity||[];state.activity.unshift({text:`${post.title} published to ${dest.name}`,time:'Just now',tone:'ok'});localStorage.setItem(STORAGE,JSON.stringify(state));notify('Published to Telegram successfully.');setTimeout(()=>location.reload(),500);
    }catch(error){task.status='Failed';task.scheduled='Needs attention';state.activity=state.activity||[];state.activity.unshift({text:`${post.title} failed for ${dest.name}: ${error.message}`,time:'Just now',tone:'warn'});localStorage.setItem(STORAGE,JSON.stringify(state));button.disabled=false;button.textContent='Publish now';notify(error.message)}
  },true);
})();
