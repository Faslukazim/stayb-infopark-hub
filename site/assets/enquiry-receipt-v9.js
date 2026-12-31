(() => {
  const form=document.querySelector('#availability-form');
  if(!form)return;
  const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[role="status"]'), date=form.elements.date;
  const confirmation=document.getElementById('enquiry-confirmation');
  const confirmationTitle=document.getElementById('enquiry-confirmation-title');
  const section=document.getElementById('availability');
  const again=document.getElementById('enquiry-again');
  function startNew(){confirmation.hidden=true;form.hidden=false;delete section.dataset.received;status.textContent='';form.elements.name.focus({preventScroll:true});form.scrollIntoView({block:'start',behavior:'instant'});}
  again.addEventListener('click',startNew);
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
  const stayType=form.elements.stay_type, checkout=form.elements.checkout_date, checkoutRow=checkout.closest('label'),food=form.elements.food,foodRow=food.closest('label');
  function syncStay(){
    const short=stayType.value==='short';
    checkoutRow.hidden=!short;checkout.disabled=!short;checkout.required=short;foodRow.hidden=!short;food.disabled=!short;food.required=short;if(!short)food.value='';
    const start=new Date((date.value||today)+'T12:00Z');
    if(!Number.isFinite(start.getTime()))return;
    const end=new Date(start);end.setUTCDate(end.getUTCDate()+365);
    start.setUTCDate(start.getUTCDate()+1);
    checkout.min=start.toISOString().slice(0,10);
    checkout.max=end.toISOString().slice(0,10);
    if(!short)checkout.value='';
  }
  stayType.addEventListener('change',syncStay);
  document.querySelectorAll('[data-stay-type="short"]').forEach(a=>a.addEventListener('click',()=>{if(form.hidden)startNew();stayType.value='short';syncStay()}));
  date.addEventListener('input',syncStay);
  syncStay();
  beds.addEventListener('input',syncSplit);
  syncSplit();
  let sending=false;
  const formatPhone=s=>{
    let n=s.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\s().-]/g,'');
    if(/^0[6-9]\d{9}$/.test(n))n=n.slice(1);
    if(/^91[6-9]\d{9}$/.test(n))n='+'+n;
    return n;
  };
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending)return;
    const data=new FormData(form);
    const name=String(data.get('name')||'').trim().replace(/[ ]+/g,' ');
    if(!/^[\p{L}\p{M}][\p{L}\p{M} .’'-]{1,79}$/u.test(name)){status.textContent='Enter your name.';form.elements.name.focus();return;}
    const contact=formatPhone(String(data.get('phone')||''));
    if(!/^(?:\+?[1-9]\d{9,14})$/.test(contact)){
      status.textContent='Enter a valid WhatsApp number.';
      form.elements.phone.focus();
      return;
    }
    if(stayType.value==='short'&&(!checkout.value||!date.value||checkout.value<=date.value||!checkout.checkValidity())){
      status.textContent='Choose a checkout date after your move-in date.';
      checkout.focus();return;
    }
    if(stayType.value==='short'&&!['yes','no'].includes(food.value)){status.textContent='Choose with or without food.';food.focus();return;}
    sending=true;button.disabled=true;button.textContent='Sending…';status.textContent='';
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    const request={
      name,phone:contact,date:String(data.get('date')||''),
      beds:Number(data.get('beds')),type:String(data.get('room')||''),split:Number(data.get('beds'))>1&&data.has('split'),
      website:String(data.get('website')||''),
      ...(stayType.value==='short'?{stay_type:'short',checkout_date:checkout.value,includes_food:food.value==='yes'}:{})
    };
    try{
      const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},
        signal:controller.signal,body:JSON.stringify(request)});
      if(response.status===202){
        const type={ac:'AC',nonac:'Non-AC',any:'Any room'}[request.type]||'Any room';
        const message=['Hi StayB! I submitted an enquiry.', 'Name: '+request.name, 'Move-in: '+request.date,
          ...(request.stay_type==='short'?['Stay: Short stay','Checkout: '+request.checkout_date,'Food: '+(request.includes_food?'With food':'Without food')]:[]),
          'Beds: '+request.beds, 'Room: '+type, ...(request.beds>1?[request.split?'Separate rooms are OK':'Same room preferred']:[]),
          'Please confirm availability.'].join('\n');
        const link=confirmation.querySelector('a.enquiry-question');
        const url='https://wa.me/919633310117?text='+encodeURIComponent(message);
        link.href=url;
        form.reset();
        syncSplit();syncStay();
        form.hidden=true;
        confirmation.hidden=false;
        section.dataset.received='true';
        confirmationTitle.focus({preventScroll:true});
        confirmation.scrollIntoView({block:'start',behavior:'instant'});
      } else if(response.status===400){
        status.textContent='Check your name, number, stay dates and bed count, then try again.';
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
