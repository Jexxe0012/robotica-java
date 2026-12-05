// Event souvenir only. This does not award a mission achievement or certify attendance.
(() => {
 const event='ixdf-2026',key='miaubit-event',params=new URLSearchParams(location.search);
 let selected=params.get('evento')===event;
 try{if(selected)sessionStorage.setItem(key,event);selected=selected||sessionStorage.getItem(key)===event;}catch{}
 if(!selected)return;
 const $=id=>document.getElementById(id);
 function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
 const displayFont=getComputedStyle(document.documentElement).getPropertyValue('--pixel').trim()||'"Pixelify Sans",monospace';
 function fit(ctx,text,max){let size=52;ctx.font=`700 ${size}px ${displayFont}`;while(ctx.measureText(text).width>max&&size>22)ctx.font=`700 ${--size}px ${displayFont}`;return size;}
 MiaubitAccount.ready.then(()=>{
  const user=MiaubitAccount.user;if(!user)return;
  $('event-player-name').textContent=user.name;$('event-card-section').hidden=false;
  $('event-card-download').addEventListener('click',async()=>{
   const button=$('event-card-download'),status=$('event-card-status');button.disabled=true;status.textContent='Preparando tu tarjeta…';
   try{
    await document.fonts.load('700 52px "Miaubit Figures"','0123456789').catch(()=>{});
    await document.fonts.ready;const cat=await loadImage('assets/miaubit-mark.png');
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=720;const c=canvas.getContext('2d');if(!c)throw new Error('Canvas');
    c.fillStyle='#101623';c.fillRect(0,0,1200,720);c.strokeStyle='#8f7fd6';c.lineWidth=6;c.strokeRect(25,25,1150,670);
    c.fillStyle='#d59b48';c.fillRect(52,54,1096,6);c.fillStyle='#d9d2fa';c.font=`700 28px ${displayFont}`;c.fillText('LAS AVENTURAS DE MIAUBIT',64,112);
    c.imageSmoothingEnabled=false;c.drawImage(cat,68,190,250,250);
    c.fillStyle='#f0d7a2';c.font=`700 62px ${displayFont}`;c.fillText('Primeros jugadores',350,243);
    c.fillStyle='#e3eee7';fit(c,user.name,740);c.fillText(user.name,350,325,740);
    c.fillStyle='#c6c0db';c.font='28px system-ui,sans-serif';c.fillText('Gracias por ayudarnos a mejorar Miaubit.',350,390);
    c.fillStyle='#d59b48';c.font=`700 32px ${displayFont}`;c.fillText('IxDF San Salvador',64,550);
    c.fillStyle='#d3dfd3';c.font='24px system-ui,sans-serif';c.fillText('5 de diciembre de 2026 · Casa Xoxotic',64,597);
    c.fillStyle='#aaa4c0';c.font='20px system-ui,sans-serif';c.fillText('Recuerdo de participación · Edición del evento',64,657);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Export');
    const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download='Miaubit-IxDF-2026.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
    status.textContent='Tarjeta preparada. Si tu teléfono abre la imagen, mantén pulsado para guardarla.';
   }catch{status.textContent='No pudimos descargar la tarjeta. Puedes guardar una captura o volver a intentarlo.';}
   finally{button.disabled=false;}
  });
 });
})();
