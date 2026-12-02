(async()=>{
  if(!Layout.init({active:'bins'}))return;
  try{const b=await API.get('/bins'); const render=filter=>{
    const rows=b.filter(x=>filter==='all'||x.type.includes(filter));
    binGrid.innerHTML=rows.map((x,i)=>`<article class="card bin-card ${esc(x.accent||'green')}"><div class="bin-card-top"><div class="bin-icon"><span data-icon="pin"></span></div><span class="bin-status ${x.status==='Available'?'available':'warning'}"><i></i>${esc(x.status)}</span></div><h3>${esc(x.name)}</h3><p class="bin-place"><span data-icon="pin"></span>${esc(x.area)} <b>·</b> ${esc(x.distance)}</p><div class="bin-type"><span>Accepts</span><strong>${esc(x.type)}</strong></div><div class="fill-row"><span>Capacity</span><b>${esc(x.fill||0)}%</b></div><div class="fill-track"><i style="width:${esc(x.fill||0)}%"></i></div><p class="bin-hours">◷ ${esc(x.hours||'Open today')}</p><button class="bin-route" data-area="${esc(x.area)}">Get directions <span>→</span></button></article>`).join('');
    mapPins.innerHTML=rows.map((x,i)=>`<span class="map-pin-small pin-${i+1}" title="${esc(x.name)}">${i+1}</span>`).join('');
    hydrateIcons();
  };
  binCount.textContent=b.length;openCount.textContent=b.filter(x=>x.status==='Available').length;nearestDistance.textContent=b[0]?.distance||'—';render('all');
  binFilter.onchange=()=>render(binFilter.value);
  locateBtn.onclick=()=>{locationNote.textContent='Location enabled · showing your nearest points';toast('Nearby collection points updated');};
  binGrid.onclick=e=>{const btn=e.target.closest('.bin-route');if(btn)toast(`Directions to ${btn.dataset.area} are ready`);};
  }catch(e){toast(e.message);}
})();
