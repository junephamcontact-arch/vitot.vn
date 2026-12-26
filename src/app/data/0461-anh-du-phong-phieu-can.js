"use strict";
/* v2.221226.55/65/66 — ẢNH DỰ PHÒNG PHIẾU CÂN + MÃ CÂN ĐIỀN TAY
   (June đính chính 23/12/2026).
   Ấn "Chụp ảnh dự phòng" hiện ô điền mã cân bằng tay trước;
   không tự sinh mã, trống mã không mở camera. Mã ghi rõ lên
   ảnh, vào tên file Drive và lưu đúng phiếu/dòng. KHÔNG quét
   kg, KHÔNG gọi Gemini, KHÔNG ghi kg/trạng thái — dòng vẫn
   chờ cân, luồng quét kg tự động (0448) giữ nguyên v54. */
(function(){
  if(window.__vt461Backup) return;
  window.__vt461Backup=true;
  var busy={},stream=null,overlay=null,codeOverlay=null,pending=null;

  function ticketLine(arg){
    var p=String(arg||"").split("|");
    var t=(state.weighTickets||[]).filter(function(x){
      return String(x.id)===p[0];})[0]||null;
    var l=t?(t.lines||[])[Number(p[1])]:null;
    return {t:t,l:l,idx:Number(p[1])};
  }
  function normalizeCode(v){
    return String(v||"").trim().replace(/\s+/g," ").slice(0,64);
  }
  function validCode(v){
    return /[0-9A-Za-zÀ-ỹ]/.test(normalizeCode(v));
  }
  function fileCode(v){
    return normalizeCode(v).normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"")
      .replace(/đ/g,"d").replace(/Đ/g,"D")
      .replace(/[^A-Za-z0-9]+/g,"-")
      .replace(/^-+|-+$/g,"").slice(0,40);
  }
  function drawCode(g,w,h,code){
    var text="MÃ CÂN: "+code;
    var band=Math.max(56,Math.min(118,Math.round(h*0.12)));
    g.save();
    g.fillStyle="rgba(13,26,16,0.94)";
    g.fillRect(0,h-band,w,band);
    g.fillStyle="#35d461";
    g.fillRect(0,h-band,w,Math.max(4,Math.round(band*0.07)));
    var size=Math.min(64,Math.max(24,Math.round(band*0.52)));
    g.textAlign="center";g.textBaseline="middle";
    function setFont(s){
      g.font="800 "+s+"px Arial, sans-serif";
    }
    setFont(size);
    while(size>18&&g.measureText(text).width>w-28){
      size-=2;setFont(size);
    }
    g.fillStyle="#ffffff";
    g.fillText(text,w/2,h-band/2+2,w-20);
    g.restore();
    return {band:band,size:size,text:text};
  }
  function loadImage(file){
    if(window.createImageBitmap)return createImageBitmap(file);
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){URL.revokeObjectURL(url);resolve(img);};
      img.onerror=function(){URL.revokeObjectURL(url);
        reject(new Error("Chưa đọc được ảnh, chụp lại"));};
      img.src=url;
    });
  }
  function stampFile(file,ctx){
    return loadImage(file).then(function(img){
      var iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
      if(!iw||!ih)throw new Error("Chưa đọc được ảnh, chụp lại");
      var scale=Math.min(1,1600/Math.max(iw,ih));
      var c=document.createElement("canvas");
      c.width=Math.round(iw*scale);c.height=Math.round(ih*scale);
      var g=c.getContext("2d");
      g.drawImage(img,0,0,c.width,c.height);
      drawCode(g,c.width,c.height,ctx.manualCode);
      if(img.close)img.close();
      return new Promise(function(resolve,reject){
        c.toBlob(function(blob){
          if(!blob){reject(new Error("Chưa ghi được mã cân lên ảnh, thử lại"));return;}
          resolve(new File([blob],
            "anh-du-phong-ma-can-"+fileCode(ctx.manualCode)+".jpg",
            {type:"image/jpeg"}));
        },"image/jpeg",0.9);
      });
    });
  }
  function stopCam(){
    if(stream){stream.getTracks().forEach(function(tr){tr.stop();});
      stream=null;}
    if(overlay){overlay.remove();overlay=null;}
  }
  function closeCode(){
    if(codeOverlay){codeOverlay.remove();codeOverlay=null;}
  }
  function save(file,ctx){
    var key=ctx.t.id+"|"+ctx.l.lineId;
    if(busy[key])return;
    busy[key]=1;
    toast("info","Đang lưu ảnh dự phòng mã cân "
      +ctx.manualCode+" · phiếu "+ctx.t.id+"…");
    stampFile(file,ctx).then(function(stamped){
      return window.vitotDriveUpload(stamped,"weigh",
        ctx.t.id+"_MA-CAN-"+fileCode(ctx.manualCode));
    }).then(function(up){
      return window.vitotApiFetch(
        "/api/legacy/weigh/line/backup-photo",
        {lineId:ctx.l.lineId,photoFileId:up.fileId,
         photoUrl:up.photoUrl,code:ctx.t.id,
         manualCode:ctx.manualCode})
        .then(function(j){
          ctx.l.backupPhotoFileId=up.fileId;
          ctx.l.backupPhotoUrl=up.photoUrl;
          ctx.l.backupPhoto=up.viewUrl||"";
          ctx.l.backupPhotoCode=(j&&j.backupPhotoCode)
            ||ctx.manualCode;
          ctx.l.backupPhotoBy=(j&&j.backupPhotoBy)||"";
          ctx.l.backupPhotoAt=(j&&j.backupPhotoAt)||"";
          toast("ok","Đã lưu ảnh dự phòng · mã cân "
            +ctx.manualCode+" · "+ctx.l.prod
            +" · phiếu "+ctx.t.id+" · vẫn chờ cân");
          if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
        });
    }).catch(function(e){
      toast("err",(e&&e.message)
        ||"Chưa lưu được ảnh dự phòng, thử lại");
    }).then(function(){delete busy[key];});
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
      +'style="width:100%;height:100%;object-fit:cover"></video>'
      +'<div style="position:absolute;left:12px;right:12px;bottom:12px;'
      +'background:rgba(13,26,16,.92);border-top:4px solid #35d461;'
      +'border-radius:10px;padding:10px 12px;text-align:center;'
      +'font-size:20px;font-weight:800;overflow-wrap:anywhere">'
      +'<label style="display:block;text-align:left;font-size:14px">Mã cân (điền ngay tại màn chụp)</label><input data-vt461-code type="text" maxlength="64" placeholder="Nhập mã cân" style="box-sizing:border-box;width:100%;height:52px;margin-top:6px;padding:0 14px;border-radius:10px;border:0;font-size:20px;font-weight:800;text-align:center"></div></div>'
      +'<div style="padding:14px 16px calc(14px + env(safe-area-inset-bottom));text-align:center">'
      +'<div style="font-size:15px;font-weight:700">Ảnh dự phòng · '
      +esc(ctx.l.prod)+' · phiếu '+esc(ctx.t.id)+'</div>'
      +'<div role="status" style="min-height:22px;margin:6px 0 12px;'
      +'font-size:14px">Mã cân sẽ ghi rõ lên ảnh. Không quét số kg.</div>'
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
        var codeInput=el.querySelector("[data-vt461-code]");
        ctx.manualCode=normalizeCode(codeInput&&codeInput.value);
        if(!validCode(ctx.manualCode)){status.textContent="Điền mã cân ngay tại màn chụp trước khi chụp.";if(codeInput)codeInput.focus();return;}
        if(!video.videoWidth){status.textContent="Camera chưa sẵn sàng, chờ một chút…";return;}
        var c=document.createElement("canvas");
        var scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));
        c.width=Math.round(video.videoWidth*scale);
        c.height=Math.round(video.videoHeight*scale);
        var g=c.getContext("2d");
        g.drawImage(video,0,0,c.width,c.height);
        drawCode(g,c.width,c.height,ctx.manualCode);
        status.textContent="Đang lưu ảnh dự phòng…";
        c.toBlob(function(blob){
          stopCam();
          if(!blob){toast("err","Chưa chụp được ảnh, thử lại");return;}
          /* Ảnh camera trong app đã ghi mã; stampFile ghi lại
             cùng mã ở cùng vị trí để mọi đường chụp giống nhau. */
          save(new File([blob],
            "anh-du-phong-ma-can-"+fileCode(ctx.manualCode)+".jpg",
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
  function openCode(ctx){
    closeCode();stopCam();
    var el=document.createElement("div");
    el.id="vtWeighBackupCode";
    el.setAttribute("role","dialog");
    el.setAttribute("aria-modal","true");
    el.setAttribute("aria-label","Điền mã cân bằng tay");
    el.style.cssText="position:fixed;inset:0;z-index:10000;"
      +"background:rgba(8,18,10,.62);display:flex;align-items:flex-end;"
      +"justify-content:center;padding:14px;"
      +"padding-bottom:calc(14px + env(safe-area-inset-bottom))";
    el.innerHTML='<div style="width:min(460px,100%);background:#fff;'
      +'color:#172033;border-radius:16px;padding:18px;'
      +'box-shadow:0 18px 50px rgba(0,0,0,.28)">'
      +'<div style="font-size:18px;font-weight:800">'
      +'Chụp ảnh dự phòng</div>'
      +'<div style="margin-top:4px;color:#5b6b60;font-size:14px">'
      +esc(ctx.l.prod)+' · phiếu '+esc(ctx.t.id)+'</div>'
      +'<label for="vtWeighBackupCodeInput" '
      +'style="display:block;margin-top:16px;font-weight:700">'
      +'Mã cân (điền bằng tay)</label>'
      +'<input id="vtWeighBackupCodeInput" type="text" '
      +'autocomplete="off" autocapitalize="characters" '
      +'maxlength="64" placeholder="Nhập mã cân" '
      +'style="box-sizing:border-box;width:100%;height:52px;'
      +'margin-top:7px;padding:0 14px;border:1.5px solid #b9c9bc;'
      +'border-radius:10px;font-size:18px;font-weight:700">'
      +'<div style="margin-top:7px;color:#5b6b60;font-size:13px">'
      +'Mã này ghi rõ lên ảnh, vào tên file Drive và đúng dòng phiếu. '
      +'Không tự sinh mã, không quét kg.</div>'
      +'<div data-vt461-code-err role="alert" '
      +'style="min-height:20px;margin-top:6px;color:#c00000;'
      +'font-size:14px;font-weight:700"></div>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap">'
      +'<button type="button" data-vt461-code-close '
      +'style="flex:1;min-width:120px;height:50px;border-radius:10px;'
      +'border:1px solid #cbd8cd;background:#fff;color:#172033;'
      +'font-size:16px;font-weight:700">Hủy</button>'
      +'<button type="button" data-vt461-code-next '
      +'style="flex:1.4;min-width:150px;height:50px;border-radius:10px;'
      +'border:0;background:#1f6b2e;color:#fff;'
      +'font-size:16px;font-weight:800">Tiếp tục chụp</button>'
      +'</div></div>';
    document.body.appendChild(el);codeOverlay=el;
    var input=el.querySelector("#vtWeighBackupCodeInput");
    var err=el.querySelector("[data-vt461-code-err]");
    function submit(){
      var code=normalizeCode(input.value);
      if(!validCode(code)){
        err.textContent="Điền mã cân bằng tay trước khi chụp.";
        input.focus();return;
      }
      ctx.manualCode=code;
      closeCode();
      openCam(ctx);
    }
    el.querySelector("[data-vt461-code-close]")
      .addEventListener("click",closeCode);
    el.querySelector("[data-vt461-code-next]")
      .addEventListener("click",submit);
    input.addEventListener("keydown",function(e){
      if(e.key==="Enter"){e.preventDefault();submit();}
      if(e.key==="Escape"){e.preventDefault();closeCode();}
    });
    input.addEventListener("input",function(){err.textContent="";});
    setTimeout(function(){input.focus();},30);
  }
  function deleteCode(ctx){
    var key=ctx.t.id+"|"+ctx.l.lineId+"|delete-code";
    if(busy[key])return;
    var code=normalizeCode(ctx.l.backupPhotoCode);
    if(!code){toast("err","Dòng cân này không còn mã cân để xóa");return;}
    if(typeof openModal!=="function"){
      toast("err","Chưa mở được hộp xác nhận, tải lại rồi thử lại");return;}
    openModal("Xóa mã cân "+code+"?",
      "Phiếu "+ctx.t.id+" · "+ctx.l.prod
      +". Chỉ xóa mã cân trên phiếu; không xóa phiếu, ảnh, số kg hay trạng thái. Lịch sử vẫn giữ mã đã xóa, người xóa, thời gian và lý do.",
      (typeof fieldHTML==="function"
        ?fieldHTML(["reason","Lý do xóa mã cân","textarea","",
          "Ví dụ: điền nhầm mã cân",1])
        :'<label>Lý do xóa mã cân<textarea id="f_reason" rows="3" '
          +'style="box-sizing:border-box;width:100%;margin-top:7px;'
          +'padding:10px;border:1px solid #b9c9bc;border-radius:10px">'
          +'</textarea></label>'),
      "Xóa mã cân",function(){
        /* v66: đọc thẳng ô lý do đang hiện trước readForm — lớp
           bọc modal/form khác không được làm mất lý do khiến
           bấm Xóa không gọi API. */
        var inp=document.getElementById("f_reason");
        var reason=String(inp&&inp.value||"").trim();
        if(!reason&&typeof readForm==="function"){
          var v=readForm([["reason","Lý do","textarea","","",1]]);
          reason=String(v&&v.reason||"").trim();
        }
        if(!reason){toast("err","Chưa nhập lý do xóa mã cân");
          if(inp)inp.focus();return;}
        if(busy[key])return;
        busy[key]=1;
        var okBtn=document.getElementById("modalOk");
        var okLabel=okBtn?okBtn.textContent:"";
        if(okBtn){okBtn.disabled=true;okBtn.textContent="Đang xóa…";}
        window.vitotApiFetch(
          "/api/legacy/weigh/line/backup-code/delete",
          {lineId:ctx.l.lineId,code:code,reason:reason})
          .then(function(j){
            /* Cập nhật mọi bản dòng cùng lineId trong state
               (thẻ Kho/Admin/Sale có thể giữ object khác nhau),
               không chỉ object lúc bấm nút. */
            (state.weighTickets||[]).forEach(function(t){
              (t.lines||[]).forEach(function(l){
                if(String(l.lineId)===String(ctx.l.lineId))
                  l.backupPhotoCode="";
              });
            });
            ctx.l.backupPhotoCode="";
            if(typeof closeModal==="function")closeModal();
            toast("ok","Đã xóa mã cân "
              +((j&&j.deletedCode)||code)+" · phiếu "+ctx.t.id);
            if(window.vtClearScreenDomCache)
              window.vtClearScreenDomCache();
            if(window.vitotLoadWeighNeon)
              window.vitotLoadWeighNeon(true);
            if(typeof renderPreservingScroll==="function")
              renderPreservingScroll();
            else if(typeof renderScreen==="function")
              renderScreen({preserve:true});
          })
          .catch(function(e){
            if(okBtn&&okBtn.isConnected){
              okBtn.disabled=false;okBtn.textContent=okLabel;}
            toast("err",(e&&e.message)
              ||"Chưa xóa được mã cân, thử lại");
          })
          .then(function(){delete busy[key];});
      });
  }
  document.addEventListener("click",function(e){
    var delBtn=e.target.closest
      &&e.target.closest('[data-act="weigh-backup-code-delete"]');
    if(delBtn){
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      var delCtx=ticketLine(delBtn.getAttribute("data-arg"));
      /* v66: nút mang thẳng lineId/mã/phiếu/sản phẩm lúc vẽ thẻ;
         state vừa delta/thay object không còn làm nút trỏ sai
         dòng hoặc mất lineId khiến bấm không xóa được. */
      var directLineId=delBtn.getAttribute("data-weigh-line-id");
      if(directLineId){
        delCtx={t:{id:delBtn.getAttribute("data-weigh-ticket")
            ||(delCtx.t&&delCtx.t.id)||""},
          l:Object.assign({},delCtx.l||{},{
            lineId:isNaN(Number(directLineId))?directLineId
              :Number(directLineId),
            prod:delBtn.getAttribute("data-weigh-prod")
              ||(delCtx.l&&delCtx.l.prod)||"",
            backupPhotoCode:delBtn.getAttribute("data-weigh-code")
              ||(delCtx.l&&delCtx.l.backupPhotoCode)||""})};
      }
      if(!delCtx.t||!delCtx.l||!delCtx.l.lineId){
        toast("err","Chưa thấy dòng cân này, tải lại rồi thử lại");return;}
      deleteCode(delCtx);return;
    }
    var btn=e.target.closest
      &&e.target.closest('[data-act="weigh-backup-photo"]');
    if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    var ctx=ticketLine(btn.getAttribute("data-arg"));
    if(!ctx.t||!ctx.l||!ctx.l.lineId){
      toast("err","Chưa thấy dòng cân này, tải lại rồi thử lại");return;}
    if(busy[ctx.t.id+"|"+ctx.l.lineId])return;
    ctx.manualCode="";openCam(ctx);
  },true);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)stopCam();});
  window.__vt461Test={ticketLine:ticketLine,
    normalizeCode:normalizeCode,validCode:validCode,
    fileCode:fileCode,drawCode:drawCode,stampFile:stampFile,deleteCode:deleteCode};
})();

/* 25/12/2026 June: tách riêng tab Admin Kho / Vận đơn.
   Khẳng định lại route ở lớp cuối: Kho chỉ adminKho5,
   Vận đơn chỉ shipMonitor, không lẫn nội dung hai tab. */
(function(){
  if(!window.S)return;
  ["admin:vh-kho","giamdoc:vh-kho"].forEach(function(k){
    if(S[k])S[k]=Object.assign({},S[k],{custom:"adminKho5",hideHead:true});
  });
  ["admin:vh-van-don","admin:vh-ship","giamdoc:vh-van-don","giamdoc:vh-ship"].forEach(function(k){
    if(S[k])S[k]=Object.assign({},S[k],{custom:"shipMonitor",adminView:true,hideHead:true});
  });
})();
