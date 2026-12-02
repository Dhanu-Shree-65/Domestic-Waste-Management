(()=>{
  if(!Layout.init({active:'classify'}))return;
  Uploader.init();
  API.get('/classifier/status').then(s=>{
    modelCount.textContent='AI multi-item detector ready';
    modelDescription.textContent=s.model_loaded
      ?'Upload a photo or point the camera at waste items to sort each detected item.'
      :'The local object detector loads on first use; an initial download may be required.';
    modelState.textContent=s.model_loaded?'LOADED':'ON-DEMAND';
    modelState.className='status-chip ready';
  }).catch(()=>{
    modelCount.textContent='AI detector status unavailable';
    modelDescription.textContent='The classifier backend could not be reached.';
    modelState.textContent='OFFLINE';
  });
})();
