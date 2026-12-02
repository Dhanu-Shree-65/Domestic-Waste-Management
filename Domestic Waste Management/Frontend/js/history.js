(async()=>{
  if(!Layout.init({active:'history'}))return;
  let all=[];const box=document.getElementById('hist'),f=document.getElementById('filter');
  const draw=()=>{const l=all.filter(x=>matchesCategory(x,f.value));
    box.innerHTML=l.length?l.map(it=>`<a class="item" href="result.html?id=${it.id}">${thumb(it)}<div><b>${esc(it.item)}</b><small>${fmtDate(it.date)} &middot; ${esc(it.confidence_level||`${it.confidence}%`) } confidence</small></div>${badge(it)}</a>`).join(''):'<p class="hint">Nothing here yet.</p>';};
  try{all=await API.get('/classifications');populateCategoryFilter(f,all);draw();}catch(e){toast(e.message);}
  f.onchange=draw;
})();
