// One-time reset requested by the workspace owner. Future entries are retained.
if(localStorage.getItem('jobpost-reset-version')!=='fresh-personal-20261101'){
  localStorage.setItem('jobpost-state',JSON.stringify({destinations:[],posts:[],campaigns:[],queue:[],activity:[],settings:{timezone:'Asia/Kolkata',cadence:'Every 4 hours',duration:'7 days',failures:true,manual:true}}));
  localStorage.setItem('jobpost-reset-version','fresh-personal-20261101');
}
