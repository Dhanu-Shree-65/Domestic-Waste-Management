(async()=>{
  if(!Layout.init({active:'classify'}))return;
  const id=new URLSearchParams(location.search).get('id');
  try{
    const cached=JSON.parse(sessionStorage.getItem('ew_last_result')||'null');
    let result=id&&cached&&String(cached.id)===id?cached:(id?await API.get('/classifications/'+encodeURIComponent(id)):cached);
    if(!result&&!id){const history=await API.get('/classifications?limit=1');result=history[0];}
    if(!result){location.href='classify.html';return;}

    const img=document.getElementById('rImg');
    if(result.image_url||result.image){img.src=result.image_url||result.image;}else{img.style.display='none';}
    const detections=result.detections||(result.item?[{
      item_name:result.item,
      category:result.category,
      confidence:result.confidence_level||result.confidence||'Unknown',
      disposal_note:Array.isArray(result.tips)?result.tips.join(' '):(result.tips||'')
    }]:[]);
    const categories=result.categories_present||[...new Set(detections.map(item=>item.category))];
    rCount.textContent=`${detections.length} item${detections.length===1?'':'s'} detected`;
    rCategories.innerHTML=categories.map(category=>badge({category})).join(' ');
    rModels.textContent='Confidence is the detector score, not a guarantee of correct identification or local recycling acceptance.';
    rDetections.innerHTML=detections.length
      ?detections.map(item=>`<article class="detection-card"><div class="detection-heading"><b>${esc(item.item_name)}</b>${badge({category:item.category})}</div><p>Confidence: <b>${esc(item.confidence||'Unknown')}</b></p><p>${esc(item.disposal_note||'Follow your local waste collection guidance.')}</p></article>`).join('')
      :'<p class="hint">No waste items were detected. Try a clearer, well-lit image with the items visible.</p>';
  }catch(e){toast(e.message);setTimeout(()=>location.href='classify.html',1500);}
})();
