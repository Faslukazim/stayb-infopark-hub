(() => {
  const form=document.querySelector('#availability-form');
  if(!form)return;
  const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[role="status"]'), date=form.elements.date;
  const confirmation=document.getElementById('enquiry-confirmation');
  const confirmationTitle=document.getElementById('enquiry-confirmation-title');
  document.getElementById('enquiry-again').addEventListener('click',()=>{
    confirmation.hidden=true;
    form.hidden=false;
    form.elements.name.focus();
  });
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
  date.min=today;
  const max=new Date(today+'T12:00Z');max.setUTCDate(max.getUTCDate()+365);date.max=max.toISOString().slice(0,10);
  const beds=form.elements.beds, split=form.elements.split, splitRow=split.closest('label');
  function syncSplit(){
    const isGroup=Number(beds.value)>1;
    splitRow.hidden=!isGroup;
    split.disabled=!isGroup;
    if(!isGroup)split.checked=false;
  }
  beds.addEventListener('input',syncSplit);
  syncSplit();
  let sending=false;
  const formatPhone=s=>s.trim().replace(/[^+\d]/g,'');
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending)return;
    const data=new FormData(form);
    const contact=formatPhone(String(data.get('phone')||''));
    if(!/^(?:\+?[1-9]\d{9,14})$/.test(contact)){
      status.textContent='Enter a valid WhatsApp number.';
      form.elements.phone.focus();
      return;
    }
    sending=true;button.disabled=true;button.textContent='Sending…';status.textContent='';
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},
        signal:controller.signal,body:JSON.stringify({
          name:String(data.get('name')||'').trim(),phone:contact,date:String(data.get('date')||''),
          beds:Number(data.get('beds')),type:String(data.get('room')||''),split:Number(data.get('beds'))>1&&data.has('split'),
          website:String(data.get('website')||'')
        })});
      if(response.status===202){
        form.reset();
        syncSplit();
        form.hidden=true;
        confirmation.hidden=false;
        confirmationTitle.focus({preventScroll:true});
        confirmation.scrollIntoView({block:'center',behavior:'instant'});
      } else if(response.status===400){
        status.textContent='Check your name, number, move-in date and bed count, then try again.';
      } else if(response.status===429){
        status.textContent='Please try a little later, or use the WhatsApp link below.';
      } else{
        status.textContent='Couldn’t confirm your enquiry. Try again or chat on WhatsApp below.';
      }
    }catch{
      status.textContent='Couldn’t confirm your enquiry. Try again or chat on WhatsApp below.';
    }finally{
      clearTimeout(timer);sending=false;button.disabled=false;button.textContent='Send enquiry';
    }
  });
  button.disabled=false;
})();
