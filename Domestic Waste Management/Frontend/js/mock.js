// In-browser fake backend so the UI works before the Python API exists.
const Mock = {
  items:[
    {item:'Plastic bottle',category:'Dry/Recyclable',kw:['bottle','plastic'],note:'Empty and rinse it, then recycle it where accepted.'},
    {item:'Banana peel',category:'Wet/Organic',kw:['banana','peel','fruit'],note:'Put it in the wet/organic bin or compost it.'},
    {item:'Cardboard box',category:'Dry/Recyclable',kw:['cardboard','box','carton'],note:'Keep it clean and dry, then place it in paper recycling.'},
    {item:'Food scraps',category:'Wet/Organic',kw:['food','rice','veg'],note:'Put it in the wet/organic bin or compost it.'},
    {item:'Metal can',category:'Dry/Recyclable',kw:['can','metal','tin'],note:'Empty and rinse it, then recycle it where accepted.'},
    {item:'Battery',category:'E-Waste',kw:['battery','cell'],note:'Take it to an authorised e-waste collection point.'},
    {item:'Face mask',category:'Hazardous/Sanitary',kw:['mask','syringe','diaper'],note:'Keep it separate and follow local sanitary waste guidance.'}
  ],
  users:[
    {id:1,name:'Santhosha M',email:'santhosha@example.com',role:'user',joined:'2026-10-14'},
    {id:2,name:'Priya S',email:'priya@example.com',role:'user',joined:'2026-10-14'},
    {id:3,name:'Arjun K',email:'arjun@example.com',role:'user',joined:'2026-10-13'}
  ],
  bins:[
    {id:1,name:'Green Park Community Bin',area:'Indiranagar',distance:'0.4 km',type:'Mixed',status:'Available'},
    {id:2,name:'Metro Station Smart Bin',area:'MG Road',distance:'1.1 km',type:'Recyclable',status:'Available'},
    {id:3,name:'Lake View Compost Point',area:'Ulsoor',distance:'1.8 km',type:'Degradable',status:'Almost full'},
    {id:4,name:'Market Dry Waste Centre',area:'Shivajinagar',distance:'2.6 km',type:'Non-Degradable',status:'Available'}
  ],
  guides:[
    {id:1,icon:'🍃',title:'Segregate at source',text:'Keep wet (degradable) and dry (non-degradable) waste in separate bins from day one.'},
    {id:2,icon:'♻️',title:'Recycle plastics right',text:'Rinse bottles and containers, remove caps and labels, then drop in the dry bin.'},
    {id:3,icon:'🌱',title:'Home composting',text:'Turn kitchen scraps into compost with a simple bin, dry leaves and regular turning.'},
    {id:4,icon:'🔋',title:'E-waste & batteries',text:'Never mix batteries or electronics with household waste. Use authorised collection points.'},
    {id:5,icon:'🧴',title:'Reduce single-use items',text:'Carry reusable bags and bottles to cut non-degradable waste at the source.'},
    {id:6,icon:'🧪',title:'Hazardous waste',text:'Paint, chemicals and medicines need special disposal. Keep them away from general bins.'}
  ],
  hist(){let h=JSON.parse(localStorage.getItem('ew_history')||'null');
    if(!h){h=[
      {id:104,item:'Plastic bottle',category:'Dry/Recyclable',confidence:92,confidence_level:'High',date:'2026-10-14',user:'Santhosha M'},
      {id:103,item:'Banana peel',category:'Wet/Organic',confidence:95,confidence_level:'High',date:'2026-10-13',user:'Santhosha M'},
      {id:102,item:'Cardboard box',category:'Dry/Recyclable',confidence:89,confidence_level:'High',date:'2026-10-13',user:'Santhosha M'},
      {id:101,item:'Food scraps',category:'Wet/Organic',confidence:91,confidence_level:'High',date:'2026-10-12',user:'Santhosha M'}];
      this.setHist(h);}
    return h;},
  setHist(h){try{localStorage.setItem('ew_history',JSON.stringify(h));}catch(e){}},
  wait:(ms)=>new Promise(r=>setTimeout(r,ms)),
  shrink(file){return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,360/im.width),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.7));};im.onerror=()=>res(null);im.src=r.result;};r.onerror=()=>res(null);r.readAsDataURL(file);});},
  async handle(path,method,body,form){
    await this.wait(250);
    const [p,qs]=path.split('?');const q=new URLSearchParams(qs||'');
    if(p==='/classifier/status')return {categories:['Wet/Organic','Dry/Recyclable','E-Waste','Hazardous/Sanitary'],category_count:4,model_id:'demo-object-detector',model_loaded:true};
    if(p==='/auth/login'){
      if(!body.email||!body.password) throw new Error('Invalid credentials');
      const admin=/admin/i.test(body.email);
      return {token:'mock-token',user:{name:admin?'Admin':'Santhosha M',email:body.email,role:admin?'admin':'user'}};
    }
    if(p==='/auth/register') return {token:'mock-token',user:{name:body.name,email:body.email,role:'user'}};
    if(p==='/user/stats'){const h=this.hist(),extra=h.length-4;
      return {total:12+extra,week:4+extra,recyclable:8+h.filter((x,i)=>i<extra&&x.category==='Degradable').length,nonRecyclable:4+h.filter((x,i)=>i<extra&&x.category!=='Degradable').length};}
    if(p==='/classify'){
      const f=form.get('image');await this.wait(1200);
      const n=(f&&f.name||'').toLowerCase();
      const m=this.items.find(i=>i.kw.some(k=>n.includes(k)))||this.items[Math.floor(Math.random()*this.items.length)];
      const image=await this.shrink(f),id=Date.now();
      const detection={item_name:m.item,category:m.category,confidence:'High',disposal_note:m.note};
      const rec={id,item:m.item,category:m.category,confidence:90,confidence_level:'High',date:new Date().toISOString().slice(0,10),user:(Auth.user()||{}).name,image,image_url:image,total_items_detected:1,categories_present:[m.category],detections:[detection]};
      const h=this.hist();h.unshift(rec);this.setHist(h.slice(0,30));return rec;
    }
    if(p==='/classify/live'){
      const f=form.get('image'),n=(f&&f.name||'').toLowerCase();
      const m=this.items.find(i=>i.kw.some(k=>n.includes(k)))||this.items[Math.floor(Math.random()*this.items.length)];
      const detection={item_name:m.item,category:m.category,confidence:'High',disposal_note:m.note};
      return {total_items_detected:1,categories_present:[m.category],detections:[detection]};
    }
    if(p==='/classifications'){let h=this.hist();const lim=+q.get('limit');return lim?h.slice(0,lim):h;}
    if(p.startsWith('/classifications/')){const id=+p.split('/')[2];const r=this.hist().find(x=>x.id===id);if(!r)throw new Error('Not found');return r;}
    if(p==='/bins') return this.bins;
    if(p==='/guides') return this.guides;
    if(p==='/admin/stats') return {total:1245,users:320,recyclable:68,nonRecyclable:32};
    if(p==='/admin/weekly') return {labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],degradable:[28,20,22,18,30,24,26],nonDegradable:[8,10,9,12,10,9,11]};
    if(p==='/admin/users') return this.users;
    if(p==='/admin/classifications'){return this.hist().concat([
      {id:90,item:'Apple core',category:'Wet/Organic',confidence:94,confidence_level:'High',date:'2026-10-13',user:'Priya S'},
      {id:89,item:'Metal can',category:'Dry/Recyclable',confidence:90,confidence_level:'High',date:'2026-10-12',user:'Arjun K'}]);}
    throw new Error('Mock route not found: '+path);
  }
};
