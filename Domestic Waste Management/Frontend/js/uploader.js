// Shared upload + camera logic. Classifies the image then opens result.html?id=...
const Uploader = {
  init(){
    const zone=document.getElementById('dropZone'),file=document.getElementById('fileInput');
    if(!zone)return;
    const ov=document.createElement('div');ov.className='overlay';ov.id='loading';ov.innerHTML='<div class="spinner"></div><div>Detecting and sorting visible items with local AI...</div>';document.body.appendChild(ov);
    document.getElementById('uploadBtn').onclick=()=>file.click();
    document.getElementById('cameraBtn').onclick=()=>this.camera();
    document.getElementById('liveBtn').onclick=()=>this.live();
    file.onchange=()=>file.files[0]&&this.send(file.files[0]);
    ['dragover','dragenter'].forEach(e=>zone.addEventListener(e,ev=>{ev.preventDefault();zone.classList.add('over');}));
    ['dragleave','drop'].forEach(e=>zone.addEventListener(e,ev=>{ev.preventDefault();zone.classList.remove('over');}));
    zone.addEventListener('drop',ev=>{const f=ev.dataTransfer.files[0];f&&this.send(f);});
  },
  async send(f){
    if(!/^image\/(png|jpe?g)$/.test(f.type)){toast('Only JPG, PNG or JPEG images are supported');return;}
    if(f.size>10*1024*1024){toast('Max file size is 10 MB');return;}
    document.getElementById('loading').classList.add('show');
    try{const fd=new FormData();fd.append('image',f);
      const r=await API.upload('/classify',fd);sessionStorage.setItem('ew_last_result',JSON.stringify(r));location.href='result.html'+(r.id?'?id='+encodeURIComponent(r.id):'');}
    catch(e){document.getElementById('loading').classList.remove('show');toast(e.message||'Classification failed');}
  },
  async camera(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Camera not supported on this device');return;}
    let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});}catch(e){toast('Camera permission denied');return;}
    const m=document.createElement('div');m.className='overlay show';
    m.innerHTML='<div class="modal-box"><video autoplay playsinline></video><div class="btns"><button class="btn light" id="cc">Cancel</button><button class="btn" id="cs">Capture</button></div></div>';
    document.body.appendChild(m);const v=m.querySelector('video');v.srcObject=stream;
    const close=()=>{stream.getTracks().forEach(t=>t.stop());m.remove();};
    m.querySelector('#cc').onclick=close;
    m.querySelector('#cs').onclick=()=>{const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);
      c.toBlob(b=>{close();this.send(new File([b],'camera.jpg',{type:'image/jpeg'}));},'image/jpeg',.9);};
  }
  ,
  async live(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Camera not supported on this device');return;}
    let stream;
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:640},height:{ideal:480}}});}
    catch(e){toast('Camera permission denied');return;}
    const m=document.createElement('div');m.className='overlay show';
    m.innerHTML='<div class="live-modal"><div class="live-head"><div><b>Live AI waste sorting</b><small>Point the camera at the waste items</small></div><span class="live-dot">LIVE</span></div><div class="live-video-wrap"><video autoplay playsinline></video><div class="scan-line"></div></div><div class="live-result"><span class="live-category">Waiting for camera...</span><span class="live-confidence"></span></div><div class="btns"><button class="btn light" id="lc">Stop</button><button class="btn" id="ls">Save snapshot</button></div></div>';
    document.body.appendChild(m);
    const v=m.querySelector('video');v.srcObject=stream;
    const canvas=document.createElement('canvas');let running=true,lastBlob=null,busy=false;
    const close=()=>{running=false;stream.getTracks().forEach(t=>t.stop());m.remove();};
    m.querySelector('#lc').onclick=close;
    m.querySelector('#ls').onclick=()=>{if(lastBlob){close();this.send(new File([lastBlob],'live-camera.jpg',{type:'image/jpeg'}));}else toast('Wait for a live result first');};
    const analyze=async()=>{
      if(!running)return;
      if(v.readyState>=2&&!busy){busy=true;canvas.width=v.videoWidth;canvas.height=v.videoHeight;canvas.getContext('2d').drawImage(v,0,0);canvas.toBlob(async blob=>{
        lastBlob=blob;
        try{const fd=new FormData();fd.append('image',blob,'live-camera.jpg');const r=await API.upload('/classify/live',fd);const detections=r.detections||[];m.querySelector('.live-category').textContent=detections.length?detections.map(d=>`${d.item_name} — ${d.category}`).join('\n'):'No waste items detected';m.querySelector('.live-confidence').textContent=detections.length?`${r.total_items_detected} item${r.total_items_detected===1?'':'s'} · ${detections.map(d=>d.confidence).join(', ')} confidence`:'Try a clearer view';}
        catch(e){m.querySelector('.live-category').textContent='Analysis unavailable';m.querySelector('.live-confidence').textContent=e.message||'Check the AI model and backend';}
        busy=false;
      },'image/jpeg',.82);}
      setTimeout(analyze,2000);
    };
    v.addEventListener('loadeddata',analyze);
  }
};
