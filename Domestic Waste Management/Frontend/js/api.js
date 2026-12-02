// API wrapper. With CONFIG.USE_MOCK=true everything runs in the browser (Mock).
// Backend contract is documented in README.md
const API = {
  async request(path,{method='GET',body=null,form=null}={}){
    if(CONFIG.USE_MOCK) return Mock.handle(path,method,body,form);
    const headers={};const t=Auth.token();if(t)headers.Authorization='Bearer '+t;
    const opt={method,headers};
    if(form){opt.body=form;}else if(body){headers['Content-Type']='application/json';opt.body=JSON.stringify(body);}
    const res=await fetch(CONFIG.API_BASE+path,opt);
    if(res.status===401&&!path.startsWith('/auth')){Auth.logout();return;}
    const data=await res.json().catch(()=>({}));
    if(data.image_url&&!/^https?:\/\//.test(data.image_url))data.image_url=CONFIG.API_BASE.replace(/\/api$/,'')+data.image_url;
    if(!res.ok) throw new Error(data.detail||data.message||'Request failed');
    return data;
  },
  get:(p)=>API.request(p),
  post:(p,b)=>API.request(p,{method:'POST',body:b}),
  upload:(p,f)=>API.request(p,{method:'POST',form:f}),
  del:(p)=>API.request(p,{method:'DELETE'})
};
