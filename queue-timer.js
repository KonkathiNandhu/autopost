(function(){
  function delayFor(task){
    const text=String(task.scheduled||'').toLowerCase();
    if(text==='now')return 0;
    const match=text.match(/(next|following)\s+(\d+)\s*hours?/);
    if(!match)return null;
    return Number(match[2])*3600000+(match[1]==='following'?Number(match[2])*3600000:0);
  }
  function dueFor(task){
    if(task.status==='Published')return null;
    if(!task.scheduledAt){const delay=delayFor(task);if(delay===null)return null;const previous=state.queue.filter(item=>item!==task&&item.postId===task.postId&&item.destinationId===task.destinationId&&item.status==='Published'&&item.publishedAt).sort((a,b)=>b.publishedAt-a.publishedAt)[0];task.scheduledAt=previous?previous.publishedAt+delay:Date.now()+delay;save()}
    return task.scheduledAt;
  }
  function countdown(task){
    if(task.status==='Published')return 'Completed';
    const due=dueFor(task);if(!due)return 'Scheduled';
    const seconds=Math.max(0,Math.ceil((due-Date.now())/1000));
    if(seconds<=0)return 'Due now';
    const hours=Math.floor(seconds/3600),minutes=Math.floor((seconds%3600)/60),secs=seconds%60;
    return hours?`${hours}h ${String(minutes).padStart(2,'0')}m`:minutes?`${minutes}m ${String(secs).padStart(2,'0')}s`:`${secs}s`;
  }
  const baseQueue=pages.queue;
  pages.queue=function(){
    return `<div class="page">${head('Live operations','Publishing Queue','Review scheduled, failed, and assisted publishing tasks.')}<div class="panel"><div class="table-wrap"><table class="table"><thead><tr><th>Job post</th><th>Destination</th><th>Mode</th><th>Status</th><th>Next publish</th><th>Countdown</th><th></th></tr></thead><tbody>${state.queue.map(q=>{let p=state.posts.find(x=>x.id===q.postId),d=state.destinations.find(x=>x.id===q.destinationId);return `<tr><td>${esc(p?.title||'Archived post')}</td><td>${esc(d?.name||'Removed destination')}</td><td>${q.mode}</td><td>${badge(q.status)}</td><td>${esc(q.scheduled||'')}</td><td><strong class="queue-countdown" data-queue-id="${q.id}">${countdown(q)}</strong></td><td><button class="button small ghost" data-action="${q.status==='Manual action'?'queue-assist':'queue-run'}" data-id="${q.id}">${q.status==='Manual action'?'Mark published':'Publish now'}</button></td></tr>`}).join('')}</tbody></table></div></div></div>`;
  };
  setInterval(()=>{state.queue.forEach(task=>{if(task.status!=='Published'&&!task.scheduledAt&&delayFor(task)!==null){task.scheduledAt=Date.now()+delayFor(task);save()}});document.querySelectorAll('.queue-countdown').forEach(el=>{const task=state.queue.find(q=>String(q.id)===el.dataset.queueId);if(task)el.textContent=countdown(task)})},1000);
})();
