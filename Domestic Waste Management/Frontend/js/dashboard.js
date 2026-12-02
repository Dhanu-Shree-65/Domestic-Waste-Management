(async()=>{
  const u=Layout.init({active:'dashboard'});if(!u)return;
  document.getElementById('welcome').textContent=`Welcome back, ${u.name.split(' ')[0]}! Let's keep our environment clean.`;
  Uploader.init();
  try{
    const [s,list]=await Promise.all([API.get('/user/stats'),API.get('/classifications?limit=4')]);
    sTotal.textContent=s.total;sWeek.textContent=s.week;sRec.textContent=s.recyclable;sNon.textContent=s.nonRecyclable;
    document.getElementById('recent').innerHTML=list.length?list.map(it=>`<a class="item" href="result.html?id=${it.id}">${thumb(it)}<div><b>${esc(it.item)}</b><small>${fmtDate(it.date)}</small></div>${badge(it)}</a>`).join(''):'<p class="hint">No classifications yet.</p>';
  }catch(e){toast(e.message);}
})();
