// Session helpers (token + user kept in localStorage)
const Auth = {
  save(data){localStorage.setItem('ew_token',data.token||data.access_token);localStorage.setItem('ew_user',JSON.stringify(data.user));},
  user(){try{return JSON.parse(localStorage.getItem('ew_user'));}catch(e){return null;}},
  token(){return localStorage.getItem('ew_token');},
  logout(){localStorage.removeItem('ew_token');localStorage.removeItem('ew_user');location.href='login.html';},
  require(role){
    const u=this.user();
    if(!u||!this.token()){location.href='login.html';return null;}
    if(role==='admin'&&u.role!=='admin'){location.href='dashboard.html';return null;}
    return u;
  },
  initials(n){return (n||'U').split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase();}
};
function toast(msg){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t);}t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2600);}
function fmtDate(d){return new Date(d).toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'});}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const WASTE_CATEGORIES=['Wet/Organic','Dry/Recyclable','E-Waste','Hazardous/Sanitary'];
const LEGACY_SEGREGATION_LABELS=['Recyclable','Non-Recyclable','Degradable','Non-Degradable'];
function classificationProperties(record){
  if(record.recyclability&&record.biodegradability)return {recyclability:record.recyclability,biodegradability:record.biodegradability};
  const [recyclability,biodegradability]=String(record.category||'').split(' / ');
  if(LEGACY_SEGREGATION_LABELS.includes(recyclability)&&LEGACY_SEGREGATION_LABELS.includes(biodegradability))return {recyclability,biodegradability};
  const legacy={
    'Organic Waste':['Non-Recyclable','Degradable'],
    'Recyclable Plastic':['Recyclable','Non-Degradable'],
    'Recyclable Paper/Cardboard':['Recyclable','Degradable'],
    'Recyclable Metal Can':['Recyclable','Non-Degradable'],
    'Electronic Waste':['Recyclable','Non-Degradable'],
    'Hazardous Waste':['Non-Recyclable','Non-Degradable'],
    'Residual Waste':['Non-Recyclable','Non-Degradable'],
    'Degradable':['Non-Recyclable','Degradable'],
    'Non-Degradable':['Non-Recyclable','Non-Degradable']
  }[record.category];
  return legacy?{recyclability:legacy[0],biodegradability:legacy[1]}:null;
}
function badge(record){
  if(typeof record==='string')record={category:record};
  if(WASTE_CATEGORIES.includes(record.category)){
    const className=record.category.toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
    return `<span class="badge ${className}">${esc(record.category)}</span>`;
  }
  const properties=classificationProperties(record);
  if(properties)return [properties.recyclability,properties.biodegradability].map(label=>`<span class="badge ${label.toLowerCase()}">${esc(label)}</span>`).join(' ');
  return `<span class="badge">${esc(record.category||'Unclassified')}</span>`;
}
function thumb(it){
  if(it.image)return `<img class="thumb" src="${it.image}" alt="">`;
  if(it.category==='Wet/Organic')return '<span class="thumb">🍃</span>';
  if(it.category==='E-Waste')return '<span class="thumb">🔋</span>';
  if(it.category==='Hazardous/Sanitary')return '<span class="thumb">⚠️</span>';
  const properties=classificationProperties(it);
  return `<span class="thumb">${properties&&properties.biodegradability==='Degradable'?'🍃':'♻️'}</span>`;
}
function populateCategoryFilter(select,rows=[]){
  if(!select)return;
  const selected=select.value;
  const categories=[...WASTE_CATEGORIES,...new Set(rows.map(row=>row.category).filter(category=>category&&!WASTE_CATEGORIES.includes(category)))];
  select.innerHTML='<option value="">All categories</option>';
  categories.forEach(category=>{
    const option=document.createElement('option');
    option.value=category;
    option.textContent=category;
    select.appendChild(option);
  });
  select.value=categories.includes(selected)?selected:'';
}
function matchesCategory(record,category){
  if(!category)return true;
  if(record.category===category)return true;
  const properties=classificationProperties(record);
  return properties?Object.values(properties).includes(category):record.category===category;
}
