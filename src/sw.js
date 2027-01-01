/* v2.201226.25 June: thoát app vẫn nhận thông báo (Web Push).
   Service worker chỉ lo thông báo đẩy + bấm vào mở app; không
   cache giao diện để tránh kẹt bản cũ (cập nhật app theo cơ chế
   hiện hành). */
"use strict";
self.addEventListener("install",function(e){self.skipWaiting();});
function todayBkk(){
  try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
    year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
  catch(e){return "";}
}
/* June 01/01/2027: thông báo chỉ trong ngày — đóng thông báo đẩy
   của ngày trước còn nằm trên máy. */
function closeOldDayNotifications(){
  if(!self.registration.getNotifications)return Promise.resolve();
  var today=todayBkk();
  return self.registration.getNotifications().then(function(list){
    (list||[]).forEach(function(n){
      var d=n.data&&n.data.day;
      if(d&&today&&d!==today)n.close();
    });
  }).catch(function(){});
}
self.addEventListener("activate",function(e){
  e.waitUntil(self.clients.claim().then(closeOldDayNotifications));});
self.addEventListener("push",function(e){
  var data={title:"VITOT FOOD",body:"Bạn có thông báo mới",url:"/"};
  try{
    var j=e.data?e.data.json():null;
    if(j){data.title=j.title||data.title;data.body=j.body||data.body;
      data.url=j.url||data.url;}
  }catch(err){
    try{data.body=e.data.text()||data.body;}catch(e2){}
  }
  e.waitUntil(self.registration.showNotification(data.title,{
    body:data.body,
    icon:"/assets/brand/favicon.png",
    badge:"/assets/brand/favicon.png",
    tag:"vitot-thong-bao",
    renotify:true,
    data:{url:data.url,day:todayBkk()}
  }).then(closeOldDayNotifications));
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||"/";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true})
    .then(function(list){
      for(var i=0;i<list.length;i++){
        if("focus" in list[i]){list[i].navigate(url);return list[i].focus();}
      }
      return self.clients.openWindow(url);
    }));
});
