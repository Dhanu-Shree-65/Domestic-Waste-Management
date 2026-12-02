(async()=>{
  if(!Layout.init({active:'guides'}))return;
  try{const g=await API.get('/guides');
    guideCount.textContent=`${g.length} guides`;
    guideGrid.innerHTML=g.map((x,i)=>`<article class="card guide guide-${i%6}"><div class="guide-icon">${esc(x.icon||'📘')}</div><div class="guide-number">0${i+1}</div><h3>${esc(x.title||x.name)}</h3><p>${esc(x.text||x.description)}</p><a class="guide-link" href="classify.html">Try classifier <span>→</span></a></article>`).join('');
  }catch(e){toast(e.message);}
})();
