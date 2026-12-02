document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{const i=b.parentElement.querySelector('input');i.type=i.type==='password'?'text':'password';});
document.getElementById('regForm').onsubmit=async e=>{
  e.preventDefault();
  const v=id=>document.getElementById(id).value.trim();
  const name=v('name'),email=v('email'),pw=document.getElementById('password').value,cf=document.getElementById('confirm').value;
  const set=(id,m)=>document.getElementById(id).textContent=m;
  ['eName','eEmail','ePass','eConf'].forEach(i=>set(i,''));let ok=true;
  if(name.length<2){set('eName','Enter your full name');ok=false;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){set('eEmail','Enter a valid email address');ok=false;}
  if(pw.length<8||!/\d/.test(pw)||!/[A-Za-z]/.test(pw)){set('ePass','Min 8 characters with letters and numbers');ok=false;}
  if(pw!==cf){set('eConf','Passwords do not match');ok=false;}
  if(!ok)return;
  const btn=document.getElementById('submit'),al=document.getElementById('alert');btn.disabled=true;btn.textContent='Creating...';
  try{const d=await API.post('/auth/register',{name,email,password:pw});Auth.save(d);location.href='dashboard.html';}
  catch(err){al.textContent=err.message;al.style.display='block';btn.disabled=false;btn.textContent='Register';}
};
