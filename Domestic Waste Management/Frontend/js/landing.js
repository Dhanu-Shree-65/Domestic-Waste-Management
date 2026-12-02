document.getElementById('navToggle').onclick=()=>document.getElementById('menu').classList.toggle('open');
document.querySelectorAll('#menu a').forEach(a=>a.onclick=()=>document.getElementById('menu').classList.remove('open'));
document.getElementById('contactForm').onsubmit=e=>{e.preventDefault();toast('Thanks! We will get back to you soon.');e.target.reset();};
// animated counters
const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;io.unobserve(en.target);
  const el=en.target,end=+el.dataset.count,suf=el.dataset.suffix||'';let n=0;const st=Math.max(1,Math.ceil(end/60));
  const t=setInterval(()=>{n=Math.min(end,n+st);el.textContent=n.toLocaleString()+suf;if(n>=end)clearInterval(t);},20);}),{threshold:.5});
document.querySelectorAll('[data-count]').forEach(el=>io.observe(el));
