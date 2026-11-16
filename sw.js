// v3.4
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  e.waitUntil((async()=>{
    let n={title:'OPERIX',body:'Tienes una novedad',path:''};
    try{const sub=await self.registration.pushManager.getSubscription();if(sub){const r=await fetch('/push/latest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});if(r.ok){const j=await r.json();if(j&&j.title)n=j}}}catch(_){}
    if(n.body==='Tienes una novedad')try{const r=await fetch('/api/admin/notifications/latest',{credentials:'include'});if(r.ok){const j=await r.json();if(j&&j.title)n=j}}catch(_){}
    const t=String(n.title||'').trim(),b=String(n.body||'').trim();
    const txt=!b?t:/(abrió|aceptó|rechazó) la (cotización|factura)/i.test(t)?t+' de '+b:/marcó (entrada|salida)|va en camino/i.test(t)?t+' en '+b:/terminó el trabajo/i.test(t)?t.replace('terminó el trabajo','terminó')+' '+b:t===b?t:t+': '+b;
    await self.registration.showNotification('OPERIX',{body:txt||'Tienes una novedad',icon:'/m/icon.png',badge:'/m/icon.png',data:{path:n.path||''}});
  })());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url='/admin'+(e.notification.data&&e.notification.data.path?'#'+e.notification.data.path:'');
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if(c.url.includes('/admin')){c.focus();c.navigate(url);return}}
    return self.clients.openWindow(url);
  }));
});
