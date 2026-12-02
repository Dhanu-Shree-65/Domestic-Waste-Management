(async()=>{
  if(!Layout.init({active:'dashboard',admin:true}))return;
  try{
    const [s,w,users,cls]=await Promise.all([API.get('/admin/stats'),API.get('/admin/weekly'),API.get('/admin/users'),API.get('/admin/classifications')]);
    aTotal.textContent=s.total.toLocaleString();aUsers.textContent=s.users;aRec.textContent=s.recyclable+'%';aNon.textContent=s.nonRecyclable+'%';
    aRecentUsers.innerHTML=users.slice(0,3).map(x=>`<div class="item"><span class="avatar">${esc(Auth.initials(x.name))}</span><div><b>${esc(x.name)}</b><small>${esc(x.email)}</small></div><small>${fmtDate(x.joined)}</small></div>`).join('');
    aRecentCls.innerHTML=cls.slice(0,3).map(x=>`<div class="item">${thumb(x)}<div><b>${esc(x.item)}</b><small>${fmtDate(x.date)}</small></div>${badge(x)}</div>`).join('');
    const draw=()=>drawChart(w);draw();addEventListener('resize',draw);
  }catch(e){toast(e.message);}
})();
function drawChart(w){
  const c=document.getElementById('chart'),dpr=window.devicePixelRatio||1,W=c.clientWidth,H=260;
  c.width=W*dpr;c.height=H*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,W,H);
  const max=Math.ceil(Math.max(...w.degradable,...w.nonDegradable)/10)*10||10,L=36,B=26,T=10,ph=H-B-T,pw=W-L-10;
  g.font='11px Segoe UI, Arial';g.fillStyle='#6b7b8a';g.strokeStyle='#eef2f4';g.textAlign='right';
  for(let i=0;i<=4;i++){const y=T+ph-ph*i/4;g.beginPath();g.moveTo(L,y);g.lineTo(W-10,y);g.stroke();g.fillText(Math.round(max*i/4),L-6,y+4);}
  const gw=pw/w.labels.length,bw=Math.min(16,gw/4);g.textAlign='center';
  w.labels.forEach((lb,i)=>{const x=L+gw*i+gw/2;
    [[w.degradable[i],'#16a34a',-bw],[w.nonDegradable[i],'#e5484d',0]].forEach(([v,col,off])=>{const h=ph*v/max;g.fillStyle=col;g.beginPath();g.roundRect?g.roundRect(x+off,T+ph-h,bw,h,3):g.rect(x+off,T+ph-h,bw,h);g.fill();});
    g.fillStyle='#6b7b8a';g.fillText(lb,x,H-8);});
}
