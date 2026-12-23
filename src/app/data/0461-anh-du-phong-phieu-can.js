"use strict";
/* v2.221226.54 — ẢNH DỰ PHÒNG PHIẾU CÂN (June 23/12/2026).
   Nút "Chụp ảnh dự phòng" cạnh Cân + chụp ảnh (Kho) và trên
   phiếu của Sale chủ phiếu: mở camera chụp thường, lưu Drive
   (thư mục Ảnh cân) rồi gắn đúng phiếu/dòng qua
   /weigh/line/backup-photo. KHÔNG quét kg, KHÔNG gọi Gemini,
   KHÔNG ghi kg/trạng thái — dòng vẫn chờ cân, luồng quét kg
   tự động (0448) giữ nguyên. Ảnh dự phòng lưu cột riêng phía
   máy chủ, không đè ảnh cân chính. */
(function(){
  if(window.__vt461Backup) return;
  window.__vt461Backup=true;
  var busy={},stream=null,overlay=null,pending=null;

  function ticketLine(arg){
    var p=String(arg||"").split("|");
    var t=(state.weighTickets||[]).filter(function(x){
      return String(x.id)===p[0];})[0]||null;
    var l=t?(t.lines||[])[Number(p[1])]:null;
    return {t:t,l:l,idx:Number(p[1])};
  }
  function stopCam(){
    if(stream){stream.getTracks().forEach(function(tr){tr.stop();});
      stream=null;}
    if(overlay){overlay.remove();overlay=null;}
  }
  function save(file,ctx){
    var key=ctx.t.id+"|"+ctx.l.lineId;
    if(busy[key])return;
    busy[key]=1;
    toast("info","Đang lưu ảnh dự phòng phiếu "+ctx.t.id+"…");
    window.vitotDriveUpload(file,"weigh",ctx.t.id)
      .then(function(up){
        return window.vitotApiFetch(
          "/api/legacy/weigh/line/backup-photo",
          {lineId:ctx.l.lineId,photoFileId:up.fileId,
           photoUrl:up.photoUrl,code:ctx.t.id})
          .then(function(j){
            ctx.l.backupPhotoFileId=up.fileId;
            ctx.l.backupPhotoUrl=up.photoUrl;
            ctx.l.backupPhoto=up.viewUrl||"";
            ctx.l.backupPhotoBy=(j&&j.backupPhotoBy)||"";
            ctx.l.backupPhotoAt=(j&&j.backupPhotoAt)||"";
            toast("ok","Đã lưu ảnh dự phòng · "+ctx.l.prod
              +" · phiếu "+ctx.t.id+" · vẫn chờ cân");
            if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();
            if(typeof renderPreservingScroll==="function")
              renderPreservingScroll();
          });
      })
      .catch(function(e){
        toast("err",(e&&e.message)
          ||"Chưa lưu được ảnh dự phòng, thử lại");
      })
      .then(function(){delete busy[key];});
  }
  function fallbackInput(ctx){
    var inp=document.getElementById("vtWeighBackupInput");
    if(!inp){
      inp=document.createElement("input");
      inp.type="file";inp.id="vtWeighBackupInput";
      inp.accept="image/*";inp.setAttribute("capture","environment");
      inp.hidden=true;document.body.appendChild(inp);
      inp.addEventListener("change",function(){
        var f=inp.files&&inp.files[0],c=pending;
        inp.value="";pending=null;
        if(f&&c)save(f,c);
      });
    }
    pending=ctx;inp.value="";inp.click();
  }
  function openCam(ctx){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia
      ||!window.isSecureContext){fallbackInput(ctx);return;}
    stopCam();
    var el=document.createElement("div");
    el.id="vtWeighBackupCam";
    el.style.cssText="position:fixed;inset:0;z-index:9999;"
      +"background:#0b120c;display:flex;flex-direction:column;color:#fff";
    el.innerHTML='<div style="position:relative;flex:1;overflow:hidden">'
      +'<video autoplay muted playsinline '
      +'style="width:100%;height:100%;object-fit:cover"></video></div>'
      +'<div style="padding:14px 16px calc(14px + env(safe-area-inset-bottom));text-align:center">'
      +'<div style="font-size:15px;font-weight:700">Ảnh dự phòng · '
      +esc(ctx.l.prod)+' · phiếu '+esc(ctx.t.id)+'</div>'
      +'<div role="status" style="min-height:22px;margin:6px 0 12px;'
      +'font-size:14px">Chụp ảnh cân để lưu dự phòng, không quét số kg.</div>'
      +'<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'
      +'<button type="button" data-vt461-close style="height:48px;'
      +'padding:0 22px;border-radius:10px;border:1px solid #ffffff66;'
      +'background:transparent;color:#fff;font-size:16px">Đóng</button>'
      +'<button type="button" data-vt461-shot style="height:48px;'
      +'padding:0 34px;border-radius:10px;border:0;background:#35d461;'
      +'color:#102014;font-size:17px;font-weight:700">Chụp ảnh</button>'
      +'</div></div>';
    document.body.appendChild(el);overlay=el;
    var video=el.querySelector("video");
    var status=el.querySelector('[role="status"]');
    el.querySelector("[data-vt461-close]")
      .addEventListener("click",stopCam);
    el.querySelector("[data-vt461-shot]")
      .addEventListener("click",function(){
        if(!video.videoWidth){status.textContent="Camera chưa sẵn sàng, chờ một chút…";return;}
        var c=document.createElement("canvas");
        var scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));
        c.width=Math.round(video.videoWidth*scale);
        c.height=Math.round(video.videoHeight*scale);
        c.getContext("2d").drawImage(video,0,0,c.width,c.height);
        status.textContent="Đang lưu ảnh dự phòng…";
        c.toBlob(function(blob){
          stopCam();
          if(!blob){toast("err","Chưa chụp được ảnh, thử lại");return;}
          save(new File([blob],"anh-du-phong-can.jpg",
            {type:"image/jpeg"}),ctx);
        },"image/jpeg",0.9);
      });
    navigator.mediaDevices.getUserMedia({audio:false,video:{
      facingMode:{ideal:"environment"},
      width:{ideal:1920},height:{ideal:1080}}})
      .then(function(s){
        if(overlay!==el){s.getTracks().forEach(function(tr){tr.stop();});return;}
        stream=s;video.srcObject=s;
        if(video.play)video.play().catch(function(){});
      })
      .catch(function(){stopCam();fallbackInput(ctx);});
  }
  document.addEventListener("click",function(e){
    var btn=e.target.closest
      &&e.target.closest('[data-act="weigh-backup-photo"]');
    if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    var ctx=ticketLine(btn.getAttribute("data-arg"));
    if(!ctx.t||!ctx.l||!ctx.l.lineId){
      toast("err","Chưa thấy dòng cân này, tải lại rồi thử lại");return;}
    if(busy[ctx.t.id+"|"+ctx.l.lineId])return;
    openCam(ctx);
  },true);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)stopCam();});
  window.__vt461Test={ticketLine:ticketLine};
})();
