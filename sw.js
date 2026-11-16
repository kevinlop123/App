// v3.1
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  e.waitUntil((async()=>{
    let n={title:'OPERIX',body:'Tienes una novedad',path:''};
    try{const sub=await self.registration.pushManager.getSubscription();if(sub){const r=await fetch('/push/latest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});if(r.ok){const j=await r.json();if(j&&j.title)n=j}}}catch(_){}
    if(n.body==='Tienes una novedad')try{const r=await fetch('/api/admin/notifications/latest',{credentials:'include'});if(r.ok){const j=await r.json();if(j&&j.title)n=j}}catch(_){}
    await self.registration.showNotification(n.title,{body:n.body,icon:'/m/icon.png',badge:'/m/icon.png',data:{path:n.path||''}});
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
