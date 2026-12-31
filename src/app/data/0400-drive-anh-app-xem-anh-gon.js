"use strict";
/* v55: mọi ảnh app tự lưu Google Drive VITOT - Ảnh app theo
   loại; database chỉ giữ fileId/link, không chia sẻ công khai.
   v56: xem ảnh bill/kho/cân trong khung gọn contain PC/Mobile,
   không sổ panel lớn, đóng X/nền/Esc. */
(function(){
  var pending=0,lastUpload=null,photoJobs=[],jobSeq=0,driveStatus=null,driveBusy=false,uploadActive=0,uploadQueue=[],
      driveLoaded=false,viewerState=null,lastFocus=null;
  function kindLabel(kind){
    return {bill:"Ảnh bill",weigh:"Ảnh cân",kho:"Ảnh kho",
      "sale-promo":"Chương trình Sale",improvement:"Đóng góp"}[kind]||"Ảnh app";
  }
  function driveFileIdFromUrl(url){
    var m=String(url||"").match(/\/d\/([\w-]{4,200})/)
      ||String(url||"").match(/[?&]id=([\w-]{4,200})/);
    return m?m[1]:"";
  }
  function viewUrl(kind,fileId){
    return fileId?"/api/legacy/photo-file?kind="+encodeURIComponent(kind||"kho")
      +"&fileId="+encodeURIComponent(fileId)+"&size=view":"";
  }
  function resolveSrc(item){
    if(!item)return "";
    if(item.fileId)return viewUrl(item.kind,item.fileId);
    var url=String(item.src||item.url||item.photoUrl||"");
    if(url.indexOf("/api/legacy/photo-file")===0)return url;
    var fid=driveFileIdFromUrl(url);
    if(fid&&/drive\.google\.com|docs\.google\.com/.test(url))
      return viewUrl(item.kind,fid);
    return url;
  }
  window.vitotDriveViewUrl=viewUrl;

  /* v96: nén bất đồng bộ bằng toBlob (không toDataURL/base64 chặn
     giao diện), WebP ưu tiên, JPEG dự phòng. Bill/cân/kho cạnh dài
     1280px, mục tiêu <=450KB; chương trình 1600px <=800KB. */
  function canvasBlob(canvas,type,q){
    return new Promise(function(resolve){
      if(canvas.toBlob)canvas.toBlob(resolve,type,q);
      else resolve(null);
    });
  }
  function loadBitmap(file){
    if(window.createImageBitmap)return createImageBitmap(file);
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){URL.revokeObjectURL(url);resolve(img);};
      img.onerror=function(){URL.revokeObjectURL(url);
        reject(new Error("Chưa đọc được ảnh, chụp hoặc tải ảnh khác"));};
      img.src=url;
    });
  }
  function compress(file,kind){
    if(!file||!/^image\//.test(file.type||""))
      return Promise.reject(new Error("Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"));
    var max=kind==="sale-promo"?1600:1280;
    var target=kind==="sale-promo"?800000:450000;
    return loadBitmap(file).then(function(img){
      var iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
      function encode(edge,q){
        var scale=Math.min(1,edge/Math.max(iw,ih));
        var canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(iw*scale));
        canvas.height=Math.max(1,Math.round(ih*scale));
        var ctx=canvas.getContext("2d",{alpha:false});
        ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        return canvasBlob(canvas,"image/webp",q).then(function(blob){
          if(blob&&blob.type==="image/webp")return blob;
          return canvasBlob(canvas,"image/jpeg",Math.min(0.82,q+0.08));
        });
      }
      var steps=[[max,0.72],[max,0.58],[1024,0.55],[896,0.5],[768,0.46],[640,0.42],[512,0.38]];
      function next(i){
        return encode(steps[i][0],steps[i][1]).then(function(blob){
          if(!blob)throw new Error("Chưa nén được ảnh, chụp hoặc tải ảnh khác");
          if(blob.size<=target||i===steps.length-1)return blob;
          return next(i+1);
        });
      }
      return next(0).then(function(blob){
        if(img.close)img.close();
        /* Ảnh bill/proof gửi nhị phân ≤450KB theo chốt June:
           bậc nén cuối vẫn vượt thì báo chụp lại, không gửi
           ảnh phình qua đường truyền Ship. */
        if(blob.size>target)
          throw new Error("Ảnh chưa nén xuống được mức cho phép, chụp/chọn ảnh khác giúp nhé");
        return blob;
      },function(e){if(img.close)img.close();throw e;});
    });
  }
  function jobStatus(job,text,stateName){
    job.state=stateName;
    if(job.card){
      var el=job.card.querySelector("[data-vt-photo-status]");
      if(el){el.textContent=text;el.className="vt-photo-job-status "+stateName;}
      var retry=job.card.querySelector("[data-vt-photo-retry-job]");
      if(retry)retry.hidden=stateName!=="error";
    }
  }
  function moveJobToTray(job){
    if(!job.card||job.card.closest(".vt-photo-job-tray"))return;
    var tray=document.querySelector(".vt-photo-job-tray");
    if(!tray){tray=document.createElement("div");tray.className="vt-photo-job-tray";
      document.body.appendChild(tray);}
    tray.appendChild(job.card);
  }
  function makeJobCard(job,input){
    var card=document.createElement("div");
    card.className="vt-photo-job";card.dataset.vtPhotoJob=job.id;
    card.innerHTML='<button type="button" class="vt-photo-job-thumb" '
      +'data-vt-photo-view-job aria-label="Xem ảnh vừa chụp">'
      +'<img src="'+job.localUrl+'" alt="Ảnh vừa chụp"></button>'
      +'<div class="vt-photo-job-main"><b>'+esc(kindLabel(job.kind))+'</b>'
      +'<span data-vt-photo-status class="vt-photo-job-status saving">Đang lưu…</span></div>'
      +'<button type="button" class="btn tinted sm" data-vt-photo-view-job>'
      +ic("img","sm")+'Xem ảnh</button>'
      +'<button type="button" class="btn gray sm" data-vt-photo-retry-job hidden>'
      +ic("refresh","sm")+'Thử lại</button>';
    job.card=card;
    var anchor=input.closest(".photo-box,.vt-imp-photo-row,.vt-drive-upload-row")
      ||input.parentElement;
    if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(card,anchor.nextSibling);
    else document.body.appendChild(card);
    card.addEventListener("click",function(e){
      if(e.target.closest("[data-vt-photo-view-job]")){
        openViewer([{kind:job.kind,src:job.localUrl,
          fileId:job.result?job.result.fileId:"",
          photoUrl:job.result?job.result.photoUrl:""}],
          kindLabel(job.kind),
          (job.state==="saving"||job.state==="queued")?"Đang lưu…"
            :job.state==="error"?"Chưa lưu được Drive · xem bản vừa chụp"
            :"Đã lưu Google Drive");
      }
      if(e.target.closest("[data-vt-photo-retry-job]"))startJob(job);
    });
  }
  function uploadOnce(job){
    var path="/api/legacy/drive/photo?kind="+encodeURIComponent(job.kind)
      +"&ref="+encodeURIComponent(job.ref||"");
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=ctl?setTimeout(function(){ctl.abort();},45000):null;
    return fetch(path,{method:"POST",credentials:"same-origin",
      headers:Object.assign({"x-vitot-request":"1","Content-Type":job.blob.type},window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:job.blob,signal:ctl?ctl.signal:undefined})
      .then(function(r){
        if(timer)clearTimeout(timer);
        return r.json().catch(function(){return {};}).then(function(j){
          if(!r.ok||j.ok===false){
            var e=new Error(j.error||("Máy chủ trả lỗi "+r.status));
            e.status=r.status;throw e;
          }
          return j;
        });
      },function(e){
        if(timer)clearTimeout(timer);
        if(e&&e.name==="AbortError")
          throw new Error("Mạng chậm, ảnh vẫn giữ để gửi lại");
        throw e;
      });
  }
  function runJob(job){
    job.attempt=(job.attempt||0)+1;
    var kb=Math.max(1,Math.round(job.blob.size/1024));
    jobStatus(job,"Đang lưu…"
      +(job.attempt>1?" · lần "+job.attempt:""),"saving");
    return uploadOnce(job).catch(function(e){
      var retryable=!e.status||e.status>=500||e.status===429;
      if(retryable&&job.attempt<3){
        jobStatus(job,"Mạng chậm · tự gửi lại…","saving");
        return new Promise(function(res){
          setTimeout(res,job.attempt===1?1200:3500);
        }).then(function(){return runJob(job);});
      }
      throw e;
    });
  }
  function pumpQueue(){
    while(uploadActive<3&&uploadQueue.length){
      var job=uploadQueue.shift();uploadActive++;pending++;
      job.promise=(job.blob?Promise.resolve(job.blob)
        :compress(job.file,job.kind).then(function(blob){
          job.blob=blob;return blob;
        }))
        .then(function(){return runJob(job);})
        .then(function(j){
          job.result={kind:job.kind,fileId:j.fileId,
            photoUrl:j.photoUrl||j.webViewLink,
            viewUrl:j.viewUrl||viewUrl(job.kind,j.fileId),
            folderPath:j.folderPath||"",at:Date.now()};
          lastUpload=job.result;
          jobStatus(job,"Đã lưu","done");
          if(job.input){job.input.dataset.vtDriveFile=j.fileId;
            job.input.dataset.vtDriveUrl=job.result.photoUrl;}
          (job.callbacks||[]).slice().forEach(function(fn){
            try{fn(job.result,job);}catch(e){}});
          setTimeout(function(){
            if(job.card&&job.card.closest(".vt-photo-job-tray"))job.card.remove();
          },3500);
          return job.result;
        }).catch(function(e){
          job.error=e;
          jobStatus(job,"Chưa lưu được · Thử lại","error");
          moveJobToTray(job);
          throw e;
        }).then(function(v){
          uploadActive--;pending--;pumpQueue();return v;
        },function(e){
          uploadActive--;pending--;pumpQueue();throw e;
        });
      job.promise.catch(function(){});
      if(job.waiters){var w=job.waiters;job.waiters=null;
        w.forEach(function(fn){fn(job.promise);});}
    }
  }
  function startJob(job){
    if(job.state==="saving"||job.state==="queued")return job.promise;
    job.attempt=0;job.state="queued";
    jobStatus(job,"Đang nén ảnh…","saving");job.state="queued";
    var promise=new Promise(function(resolve){
      (job.waiters=job.waiters||[]).push(resolve);
    });
    job.promise=promise.then(function(p){return p;});
    job.promise.catch(function(){});
    uploadQueue.push(job);pumpQueue();
    return job.promise;
  }
  function upload(file,kind,ref,input){
    var job={id:"photo-"+(++jobSeq),file:file,kind:kind,ref:ref||"",
      input:input||null,localUrl:URL.createObjectURL(file),
      state:"new",callbacks:[],at:Date.now()};
    photoJobs.push(job);
    if(input){input.dataset.vtPhotoJob=job.id;
      delete input.dataset.vtDriveFile;delete input.dataset.vtDriveUrl;
      makeJobCard(job,input);}
    startJob(job);
    return job.promise;
  }
  window.vitotDriveUpload=upload;
  window.vitotCompressPhoto=function(file){return compress(file,"bill");};
  window.vitotDrivePending=function(){return pending;};
  window.vitotLatestPhotoJob=function(kind){
    for(var i=photoJobs.length-1;i>=0;i--)
      if(!kind||photoJobs[i].kind===kind)return photoJobs[i];
    return null;
  };
  window.vitotPhotoJobById=function(id){
    return photoJobs.filter(function(j){return j.id===id;})[0]||null;};
  window.vitotPhotoJobDone=function(job,fn){
    if(!job)return;
    if(job.result){fn(job.result,job);return;}
    job.callbacks.push(fn);
  };

  /* ---------- Khung xem ảnh gọn ---------- */
  function closeViewer(){
    var el=document.getElementById("vtPhotoViewer");
    var saved=viewerState&&viewerState.scroll;
    if(el)el.remove();
    document.body.classList.remove("vt-photo-open");
    viewerState=null;
    if(saved){
      var content=document.getElementById("content");
      if(content){content.scrollTop=saved.contentTop;
        content.scrollLeft=saved.contentLeft;}
      window.scrollTo(saved.x,saved.y);
    }
    if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});
  }
  window.vitotClosePhotoViewer=closeViewer;
  function openViewer(items,title,sub,startIndex){
    items=(items||[]).filter(function(x){return x&&(x.fileId||x.src||x.url||x.photoUrl);});
    lastFocus=document.activeElement;
    document.querySelectorAll('.toast').forEach(function(t){t.remove();});
    closeViewer();
    var contentEl=document.getElementById("content");
    viewerState={items:items,index:Math.max(0,Math.min(items.length-1,Number(startIndex)||0)),title:title||"Xem ảnh",sub:sub||"",
      scroll:{x:window.scrollX||0,y:window.scrollY||0,
        contentTop:contentEl?contentEl.scrollTop:0,
        contentLeft:contentEl?contentEl.scrollLeft:0}};
    var wrap=document.createElement("div");
    wrap.id="vtPhotoViewer";wrap.className="vt-photo-viewer";
    wrap.setAttribute("role","dialog");wrap.setAttribute("aria-modal","true");
    wrap.setAttribute("aria-label",viewerState.title);
    wrap.innerHTML='<div class="vt-photo-card">'
      +'<div class="vt-photo-head"><div class="vt-photo-titles"><b>'
      +esc(viewerState.title)+'</b>'
      +(viewerState.sub?'<span>'+esc(viewerState.sub)+'</span>':"")
      +'</div><button type="button" class="vt-photo-x" data-vt-photo-close '
      +'aria-label="Đóng ảnh" title="Đóng">'+ic("x","sm")+'</button></div>'
      +'<div class="vt-photo-stage">'
      +(items.length
        ?'<div class="vt-photo-loading">Đang tải ảnh…</div>'
          +'<img class="vt-photo-img" alt="'+esc(viewerState.title)+'">'
        :'<div class="vt-photo-empty">'+ic("img")
          +'<b>Chưa có ảnh thật cho mục này</b>'
          +'<span>Ảnh đã lưu trên Drive sẽ hiện nguyên trong khung này.</span></div>')
      +'</div>'
      +(items.length>1
        ?'<div class="vt-photo-foot">'
          +'<button type="button" class="btn gray sm" data-vt-photo-prev>'
          +ic("chev","sm")+'Ảnh trước</button>'
          +'<span class="vt-photo-count"></span>'
          +'<button type="button" class="btn gray sm" data-vt-photo-next>'
          +'Ảnh tiếp'+ic("chev","sm")+'</button></div>'
        :"")
      +'</div>';
    document.body.appendChild(wrap);
    document.body.classList.add("vt-photo-open");
    wrap.addEventListener("click",function(e){
      if(e.target===wrap||e.target.closest("[data-vt-photo-close]")){
        closeViewer();return;
      }
      if(e.target.closest("[data-vt-photo-prev]"))showViewer(-1);
      if(e.target.closest("[data-vt-photo-next]"))showViewer(1);
      if(e.target.closest("[data-vt-photo-retry]"))showViewer(0);
    });
    showViewer(0);
    var x=wrap.querySelector("[data-vt-photo-close]");
    if(x)x.focus({preventScroll:true});
  }
  function showViewer(delta){
    if(!viewerState||!viewerState.items.length)return;
    var n=viewerState.items.length;
    viewerState.index=(viewerState.index+delta+n)%n;
    var item=viewerState.items[viewerState.index];
    var wrap=document.getElementById("vtPhotoViewer");
    if(!wrap)return;
    var stage=wrap.querySelector(".vt-photo-stage");
    var count=wrap.querySelector(".vt-photo-count");
    if(count)count.textContent=(viewerState.index+1)+" / "+n
      +(item.label?" · "+item.label:"");
    stage.innerHTML='<div class="vt-photo-loading">Đang tải ảnh…</div>'
      +'<img class="vt-photo-img" alt="'+esc(item.label||viewerState.title)+'">';
    var img=stage.querySelector("img"),src=resolveSrc(item);
    img.onload=function(){
      var load=stage.querySelector(".vt-photo-loading");
      if(load)load.remove();
      img.classList.add("ready");
    };
    img.onerror=function(){
      stage.innerHTML='<div class="vt-photo-empty">'+ic("alert")
        +'<b>Chưa tải được ảnh từ Drive</b>'
        +'<span>Kiểm tra kết nối Drive trong Cài đặt, hoặc thử lại.</span>'
        +'<button type="button" class="btn tinted sm" data-vt-photo-retry>'
        +ic("refresh","sm")+'Thử lại</button></div>';
    };
    img.src=src;
  }
  window.vitotOpenPhotoViewer=openViewer;
  document.addEventListener("keydown",function(e){
    if(!viewerState)return;
    if(e.key==="Escape"){e.preventDefault();closeViewer();}
    if(e.key==="ArrowLeft")showViewer(-1);
    if(e.key==="ArrowRight")showViewer(1);
  },true);

  function weighItems(t){
    var items=[];
    (t&&t.lines||[]).forEach(function(l,lineIndex){
      if(l.photoFileId||l.photo||l.photoUrl)
        items.push({kind:"weigh",lineIndex:lineIndex,photoType:"photo",fileId:l.photoFileId||"",
          src:l.photo||"",photoUrl:l.photoUrl||"",
          label:(l.prod||"")+(l.kg?" · "+l.kg+" kg":"")});
      if(l.backupPhotoFileId||l.backupPhoto||l.backupPhotoUrl)
        items.push({kind:"weigh",lineIndex:lineIndex,photoType:"backup",fileId:l.backupPhotoFileId||"",
          src:l.backupPhoto||"",photoUrl:l.backupPhotoUrl||"",
          label:(l.prod||"")+" · ảnh dự phòng"
            +(l.backupPhotoCode?" · mã cân "+l.backupPhotoCode:"")
            +(l.backupPhotoBy?" · "+l.backupPhotoBy:"")});
    });
    if(!items.length&&t&&(t.photoFileId||t.photo||t.photoUrl))
      items.push({kind:"weigh",fileId:t.photoFileId||"",
        src:t.photo||"",photoUrl:t.photoUrl||""});
    return items;
  }
  function openWeigh(arg){
    var parts=String(arg||"").split("|"),ticketId=parts[0]||"";
    var lineIndex=parts.length>1?Number(parts[1]):-1;
    var photoType=parts[2]||"";
    var t=(state.weighTickets||[]).filter(function(x){
      return String(x.id)===ticketId;})[0];
    var title="Ảnh cân phiếu "+ticketId;
    var sub=t?((t.khoBy||"Kho")+" cân · Sale "+(t.sale||"")
      +(t.created?" · "+t.created:"")+(t.kg?" · "+t.kg+" kg":"")):"";
    var items=weighItems(t),start=0;
    if(lineIndex>=0){
      var exact=items.findIndex(function(x){
        return x.lineIndex===lineIndex
          &&(!photoType||x.photoType===photoType);});
      if(exact<0)exact=items.findIndex(function(x){
        return x.lineIndex===lineIndex;});
      if(exact>=0)start=exact;
    }
    openViewer(items,title,sub,start);
  }
  function openBill(arg){
    var bill=(state.shipProofBills||[]).filter(function(b){return b[3]===arg;})[0];
    if(!bill){openViewer([],"Ảnh bill","Chưa thấy ảnh bill này");return;}
    var fid=/^bill-/.test(String(bill[3]||""))?"":bill[3];
    openViewer([{kind:"bill",fileId:fid||"",src:bill[2]||""}],
      bill[0]?"Ảnh bill đơn "+bill[0]:"Ảnh bill chưa gắn mã",
      (bill[1]||"Vừa xong")+(fid?" · ảnh Drive cũ":" · ảnh lưu trên máy Ship"));
  }
  if(typeof openBillView==="function")openBillView=openBill;
  if(typeof openCodBillView==="function"){
    openCodBillView=function(){
      var bill=(state.codPayBills||{})[MY_SHIP];
      openViewer(bill?[{kind:"bill",fileId:bill.fileId||"",src:bill.url||""}]:[],
        "Bill nộp COD",bill?(bill.via+" · "+(bill.time||"Vừa xong")):"");
    };
  }

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="weigh-photo"){openWeigh(arg);return;}
    if(kind==="bill-view"){openBill(arg);return;}
    if(kind==="photo-view"){
      var bill=(state.shipProofBills||[]).filter(function(b){
        return String(arg).indexOf(String(b[0]||""))>=0&&b[2];})[0];
      if(bill){openBill(bill[3]);return;}
      openViewer([],arg||"Xem ảnh","Ảnh đã lưu kèm mã đơn/phiếu");
      return;
    }
    if(kind==="tn-cod-bill-view"){
      var bx=(state.ktCod||[]).filter(function(x){return x.id===arg;})[0];
      openViewer(bx?[{kind:"bill",fileId:bx.billFileId||"",src:bx.billUrl||""}]:[],
        bx?"Bill COD của "+bx.ship:"Bill COD",
        bx?((bx.billVia||"")+" · "+(bx.billAt||"")):"");
      return;
    }
    if(kind==="cod-bill-view"&&typeof openCodBillView==="function"){
      openCodBillView();return;
    }
    if(kind==="promo-download"){
      var p=(state.promos||[]).filter(function(x){return x.name===arg;})[0];
      if(p&&p.photoFileId){
        fetch(viewUrl("sale-promo",p.photoFileId),{credentials:"same-origin",headers:window.vitotActivityHeaders?window.vitotActivityHeaders():{}})
          .then(function(r){if(!r.ok)throw new Error("drive");return r.blob();})
          .then(function(b){downloadBlob(b,"chuong-trinh-vitot.jpg");
            toast("ok","Đã tải ảnh chương trình");})
          .catch(function(){openViewer([{kind:"sale-promo",
            fileId:p.photoFileId,photoUrl:p.photoUrl}],
            "Ảnh chương trình "+p.name,"Chưa tải xuống được, xem ảnh tại đây");});
        return;
      }
    }
    if(kind==="conn-drive-check"||kind==="conn-drive-test"){
      driveBusy=true;renderScreen({preserve:true});
      var req=kind==="conn-drive-test"
        ?window.vitotApiFetch("/api/legacy/drive/test",{},{timeout:60000})
        :window.vitotApiFetch("/api/legacy/drive/status",null,{timeout:60000});
      req.then(function(j){
        driveBusy=false;driveLoaded=true;if(j&&j.drive)driveStatus=j.drive;
        toast("ok",kind==="conn-drive-test"
          ?"Drive đạt: đã tải ảnh TEST và đưa vào thùng rác"
          :"Đã kiểm tra Google Drive");
        renderScreen({preserve:true});
      }).catch(function(e){
        driveBusy=false;driveLoaded=true;
        if(!driveStatus||!driveStatus.connected)
          driveStatus={connected:false,error:(e&&e.message)||"Chưa kết nối được Drive"};
        toast("err",(e&&e.message)||"Chưa lưu được ảnh");
        renderScreen({preserve:true});
      });
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;

  /* Ảnh trong thẻ phiếu kho / đóng góp / chương trình: bấm là
     mở khung gọn, không mở panel lớn trong trang. */
  document.addEventListener("click",function(e){
    var tagged=e.target.closest&&e.target.closest("[data-vt-photo]");
    if(tagged){
      e.preventDefault();e.stopPropagation();
      openViewer([{kind:tagged.getAttribute("data-vt-photo-kind")||"kho",
        fileId:tagged.getAttribute("data-vt-photo-file")||"",
        src:tagged.getAttribute("data-vt-photo-src")||"",
        photoUrl:tagged.getAttribute("data-vt-photo-url")||""}],
        tagged.getAttribute("data-vt-photo-title")||"Xem ảnh",
        tagged.getAttribute("data-vt-photo-sub")||"");
      return;
    }
    var stockImg=e.target.closest&&e.target.closest(
      ".stock-detail-photo img,.stock-photo img,.bill-thumb img");
    if(stockImg&&stockImg.getAttribute("src")){
      var actEl=stockImg.closest("[data-act]");
      if(actEl&&actEl.getAttribute("data-act")==="bill-view")return;
      e.preventDefault();e.stopPropagation();
      openViewer([{kind:"kho",src:stockImg.getAttribute("src")}],
        stockImg.getAttribute("alt")||"Ảnh kho","");
    }
  },true);

  /* ---------- Mọi input ảnh tự tải Drive ---------- */
  function detectKind(input){
    var id=input.id||"";
    if(/proof|tnBill|bill|codBill/i.test(id))return "bill";
    if(/khoPhoto/i.test(id))return "kho";
    if(/impPhoto/i.test(id))return "improvement";
    if(/promoPhoto/i.test(id))return "sale-promo";
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    var t=title.toLowerCase();
    if(/cân/.test(t))return "weigh";
    if(/bill|cod|giao hàng|đơn hàng/.test(t))return "bill";
    if(/chương trình|khuyến mại|khuyến mãi/.test(t))return "sale-promo";
    if(/đóng góp|cải tiến/.test(t))return "improvement";
    if(/nhập|xuất|kho|hủy|chế biến/.test(t))return "kho";
    if(state.dept==="ship"||state.dept==="thungan")return "bill";
    if(state.dept==="sale")return "weigh";
    return "kho";
  }
  document.addEventListener("change",function(e){
    var input=e.target;
    if(!input||input.type!=="file"||!input.files||!input.files[0])return;
    if(!/image\//.test(input.files[0].type||""))return;
    if(input.id==="cfgImportFile")return;
    /* v47 June: ảnh Ship chụp xong mở 4 nút ngay; v63 ảnh chỉ
       lưu máy ở 0426. Handler chung không tải Drive trùng. */
    if(/^(vtShipProof(Capture|Upload)Input|proof(Capture|Upload)Input|billCaptureInput|billUploadInput|vtWeighBackupInput)$/.test(input.id||""))return; /* v54: ảnh dự phòng phiếu cân tải riêng ở 0461, gắn đúng dòng */
    var kind=detectKind(input);
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    var ref=(title.match(/[A-Z]{2,}-[\w-]+|\d{5,}/)||[])[0]||"";
    input.dataset.vtDriveKind=kind;
    upload(input.files[0],kind,ref,input).then(function(up){
      input.dataset.vtDriveFile=up.fileId;
      input.dataset.vtDriveUrl=up.photoUrl;
      if(kind==="sale-promo"){
        var f=document.getElementById("f_img");
        if(f)f.value=up.photoUrl;
      }
    }).catch(function(){});
  },true);
  /* Đang tải Drive thì chưa cho lưu form, tránh lưu bản ghi thiếu ảnh. */
  document.addEventListener("click",function(e){
    var ok=e.target.closest&&e.target.closest("#modalOk");
    if(ok&&pending>0){
      photoJobs.filter(function(j){return j.state==="saving"||j.state==="queued";})
        .forEach(moveJobToTray);
      toast("info","Đã lưu phiếu · ảnh đang lưu");
    }
    if(ok&&lastUpload&&Date.now()-lastUpload.at<600000){
      var up=lastUpload;
      setTimeout(function(){
        (state.shipProofBills||[]).forEach(function(b){
          if(/^blob:/.test(String(b[2]||""))){b[2]=up.viewUrl;b[3]=up.fileId;}
        });
        (state.ktCod||[]).forEach(function(x){
          if(/^blob:/.test(String(x.billUrl||""))){
            x.billUrl=up.viewUrl;x.billFileId=up.fileId;}
        });
        if(state.codPayBills&&state.codPayBills[MY_SHIP]
            &&/^blob:/.test(String(state.codPayBills[MY_SHIP].url||""))){
          state.codPayBills[MY_SHIP].url=up.viewUrl;
          state.codPayBills[MY_SHIP].fileId=up.fileId;
        }
      },90);
    }
  },true);

  /* Form dùng photoState: thay blob tạm bằng link xem Drive +
     fileId trước khi hook nghiệp vụ lưu bản ghi. */
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      var wantKind=name==="weigh-do"?"weigh"
        :(name==="stock-in"||name==="stock-out")?"kho"
        :name==="promo"?"sale-promo":null;
      var job=wantKind?window.vitotLatestPhotoJob(wantKind):null;
      if(job&&!job.result&&Date.now()-job.at<600000){
        window.vitotPhotoJobDone(job,function(up){
          if(photoState){photoState.url=up.viewUrl;photoState.fileId=up.fileId;
            photoState.photoUrl=up.photoUrl;photoState.done=true;}
          (state.shipProofBills||[]).forEach(function(b){
            if(/^blob:/.test(String(b[2]||""))){b[2]=up.viewUrl;b[3]=up.fileId;}});
          (state.stockSlips||[]).forEach(function(x){
            if(/^blob:/.test(String(x.photo||""))){
              x.photo=up.viewUrl;x.photoFileId=up.fileId;x.photoUrl=up.photoUrl;}});
          if(typeof renderScreen==="function")renderScreen({preserve:true});
        });
      }
      if(lastUpload&&(!wantKind||lastUpload.kind===wantKind)
          &&Date.now()-lastUpload.at<600000){
        if(photoState&&(photoState.done||photoState.url)){
          photoState.url=lastUpload.viewUrl;
          photoState.fileId=lastUpload.fileId;
          photoState.photoUrl=lastUpload.photoUrl;
          photoState.done=true;
        }
        if(name==="promo"&&lastUpload.kind==="sale-promo"){
          v.__photoFileId=lastUpload.fileId;
          if(!v.img)v.img=lastUpload.photoUrl;
        }
      }
      return origHook(name,arg,v,photoState);
    };
  }

  /* Nút tải ảnh chương trình ngay dưới trường Hình ảnh (tab form). */
  function injectPromoUpload(){
    var panel=document.querySelector(".vt-promo-form-panel");
    if(!panel||panel.querySelector("[data-vt-promo-upload]"))return;
    var field=panel.querySelector('[data-field="img"]');
    if(!field)return;
    var row=document.createElement("div");
    row.className="vt-drive-upload-row";
    row.innerHTML='<button type="button" class="btn tinted sm" '
      +'data-vt-promo-upload>'+ic("img","sm")+'Tải ảnh lên Drive</button>'
      +'<span>Ảnh lưu vào VITOT - Ảnh app / Chương trình Sale, '
      +'không chia sẻ công khai. Hoặc dán link ảnh ở ô trên.</span>'
      +'<input type="file" id="promoPhotoInput" accept="image/*" hidden>';
    field.appendChild(row);
    row.querySelector("[data-vt-promo-upload]").addEventListener("click",function(){
      var input=row.querySelector("input");input.value="";input.click();
    });
  }
  new MutationObserver(function(){injectPromoUpload();})
    .observe(document.body,{childList:true,subtree:true});
  injectPromoUpload();

  /* ---------- Cài đặt: trạng thái Drive ---------- */
  function drivePanelHTML(){
    if(typeof isAdminLike==="function"&&!isAdminLike())return "";
    var st=driveStatus;
    var body="";
    if(driveBusy)body='<div class="vt-drive-status">Đang kiểm tra Google Drive…</div>';
    else if(!st)body='<div class="vt-drive-status">App tự kết nối bằng OAuth đã cấu hình trên máy chủ. '
      +'Bấm Kiểm tra Drive để tạo/tìm thư mục VITOT - Ảnh app và 5 thư mục loại ảnh.</div>';
    else if(st.connected){
      body='<div class="vt-drive-status">Đã kết nối'+(st.account&&st.account.email
          ?" · "+esc(st.account.email):"")
        +(st.sourceLabel?" · "+esc(st.sourceLabel):"")
        +'<br>Thư mục: <b>'+esc(st.rootName||"VITOT - Ảnh app")+'</b>'
        +' / Ảnh bill · Ảnh cân · Ảnh kho · Chương trình Sale · Đóng góp'
        +'<br>Không chia sẻ công khai · database chỉ giữ fileId/link'
        +(st.checkedAt?" · kiểm tra "+esc(st.checkedAt):"")+'</div>';
    }else{
      body='<div class="vt-drive-status"><b>Chưa lưu được ảnh.</b> '
        +esc(st.error||"Kiểm tra OAuth trên máy chủ rồi thử lại.")+'</div>';
    }
    return setSub("Google Drive · ảnh app")
      +'<div class="set-row set-item"><div><b>Ảnh app trên Google Drive</b>'
      +body+'</div><div class="set-ctl">'
      +'<button type="button" class="btn tinted sm" data-act="conn-drive-check"'
      +(driveBusy?" disabled":"")+'>'+ic("refresh","sm")
      +(driveBusy?"Đang kiểm tra":"Kiểm tra Drive")+'</button>'
      +'<button type="button" class="btn gray sm" data-act="conn-drive-test"'
      +(driveBusy?" disabled":"")+'>'+ic("img","sm")
      +'Tải ảnh TEST rồi xóa</button></div></div>';
  }
  if(typeof connCardsHTML==="function"){
    var origConnCards=connCardsHTML;
    connCardsHTML=function(overview){
      var h=origConnCards(overview);
      if(overview)return h;
      if(!window.vitotUiRefreshOnly&&!driveLoaded&&!driveBusy
          &&document.body.classList.contains("authed")){
        driveLoaded=true;
        setTimeout(function(){
          window.vitotApiFetch("/api/legacy/drive/status",null,{timeout:60000})
            .then(function(j){if(j&&j.drive)driveStatus=j.drive;
              if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
                renderScreen({preserve:true});})
            .catch(function(e){if(!driveStatus||!driveStatus.connected)
              driveStatus={connected:false,
              error:(e&&e.message)||"Chưa kết nối được Drive"};
              if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
                renderScreen({preserve:true});});
        },30);
      }
      return h+drivePanelHTML();
    };
  }
})();
