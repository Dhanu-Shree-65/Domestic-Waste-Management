// Builds sidebar + topbar for logged-in pages. Usage: Layout.init({active:'dashboard', admin:false})
const Layout = {
  userLinks:[['dashboard','Dashboard','grid','dashboard.html'],['classify','Classify Waste','recycle','classify.html'],['history','My History','clock','history.html'],['bins','Nearby Bins','pin','bins.html'],['guides','Guides','book','guides.html'],['profile','Profile','user','profile.html']],
  adminLinks:[['dashboard','Dashboard','grid','admin.html'],['classifications','All Classifications','list','admin-classifications.html'],['users','Users','users','admin-users.html'],['bins','Waste Bins','trash','#'],['analytics','Analytics','chart','#'],['reports','Reports','file','#'],['guides','Manage Guides','book','#'],['settings','Settings','settings','#']],
  init({active,admin=false}={}){
    const u=Auth.require(admin?'admin':null);if(!u)return null;
    const links=admin?this.adminLinks:this.userLinks;
    const sb=document.getElementById('sidebar');
    sb.innerHTML=`<a class="brand" href="${admin?'admin.html':'dashboard.html'}">${LOGO_SVG}EcoWaste</a><nav>`+
      links.map(l=>`<a href="${l[3]}" class="${l[0]===active?'active':''}" ${l[3]==='#'?'data-soon="1"':''}>${icon(l[2])}${l[1]}</a>`).join('')+
      `<a id="logout">${icon('logout')}Logout</a></nav>`;
    document.getElementById('topbar').innerHTML=`<button class="menu" id="menuBtn">${icon('menu')}</button>
      <div class="right"><span class="bell">${icon('bell')}<i></i></span>
      <div class="me"><span class="avatar">${esc(Auth.initials(u.name))}</span><div><b>${esc(u.name)}</b><small>${admin?'Administrator':'User'}</small></div></div></div>`;
    document.getElementById('menuBtn').onclick=()=>sb.classList.toggle('open');
    document.getElementById('logout').onclick=()=>Auth.logout();
    sb.querySelectorAll('[data-soon]').forEach(a=>a.onclick=e=>{e.preventDefault();toast('This section is coming soon');});
    return u;
  }
};
