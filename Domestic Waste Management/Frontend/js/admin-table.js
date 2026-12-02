(async()=>{
  const isUsers=location.pathname.endsWith('admin-users.html');
  if(!Layout.init({active:isUsers?'users':'classifications',admin:true}))return;
  let rows=[];const tbl=document.getElementById('tbl'),q=document.getElementById('search'),f=document.getElementById('filter');
  const draw=()=>{const s=q.value.toLowerCase(),cat=f?f.value:'';
    const l=rows.filter(r=>isUsers?(r.name+r.email).toLowerCase().includes(s):((r.item+r.user).toLowerCase().includes(s)&&matchesCategory(r,cat)));
    tbl.innerHTML=isUsers
      ?'<tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>'+l.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.email)}</td><td>${esc(r.role)}</td><td>${fmtDate(r.joined)}</td></tr>`).join('')
      :'<tr><th>Item</th><th>User</th><th>Category</th><th>Confidence</th><th>Date</th></tr>'+l.map(r=>`<tr><td><b>${esc(r.item)}</b></td><td>${esc(r.user)}</td><td>${badge(r)}</td><td>${esc(r.confidence_level||`${r.confidence}%`)}</td><td>${fmtDate(r.date)}</td></tr>`).join('');
    if(!l.length)tbl.innerHTML+='<tr><td colspan="5" style="text-align:center;color:var(--muted)">No results</td></tr>';};
  try{rows=await API.get(isUsers?'/admin/users':'/admin/classifications');if(f)populateCategoryFilter(f,rows);draw();}catch(e){toast(e.message);}
  q.oninput=draw;if(f)f.onchange=draw;
})();
