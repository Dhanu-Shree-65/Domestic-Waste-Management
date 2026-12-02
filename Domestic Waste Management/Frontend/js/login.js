document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{const i=b.parentElement.querySelector('input');i.type=i.type==='password'?'text':'password';});
document.querySelectorAll('[data-social]').forEach(b=>b.onclick=()=>toast(b.dataset.social+' login needs backend OAuth setup'));
document.getElementById('forgot').onclick=e=>{e.preventDefault();toast('Password reset will be available with the backend');};
if(Auth.token()&&Auth.user()) location.href=Auth.user().role==='admin'?'admin.html':'dashboard.html';
document.getElementById('loginForm').onsubmit=async e=>{
  e.preventDefault();
  const email=document.getElementById('email').value.trim(),pw=document.getElementById('password').value;
  const eE=document.getElementById('eEmail'),eP=document.getElementById('ePass'),al=document.getElementById('alert');
  eE.textContent=eP.textContent='';al.style.display='none';let ok=true;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){eE.textContent='Enter a valid email address';ok=false;}
  if(!pw){eP.textContent='Password is required';ok=false;}
  if(!ok)return;
  const btn=document.getElementById('submit');btn.disabled=true;btn.textContent='Signing in...';
  try{const d=await API.post('/auth/login',{email,password:pw});Auth.save(d);
    location.href=d.user.role==='admin'?'admin.html':'dashboard.html';}
  catch(err){al.textContent=err.message;al.style.display='block';btn.disabled=false;btn.textContent='Login';}
};
