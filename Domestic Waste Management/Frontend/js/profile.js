(()=>{
  const u=Layout.init({active:'profile'});if(!u)return;
  pAv.textContent=Auth.initials(u.name);pName.textContent=u.name;pRole.textContent=u.role==='admin'?'Administrator':'User';
  fName.value=u.name;fEmail.value=u.email;
  save.onclick=()=>{const n=fName.value.trim();if(n.length<2){toast('Enter a valid name');return;}
    u.name=n;localStorage.setItem('ew_user',JSON.stringify(u));pName.textContent=n;pAv.textContent=Auth.initials(n);toast('Profile updated');};
})();
