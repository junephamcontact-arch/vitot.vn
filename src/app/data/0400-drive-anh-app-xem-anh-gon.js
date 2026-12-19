"use strict";
/* v55: mọi ảnh app tự lưu Google Drive VITOT - Ảnh app theo
   loại; database chỉ giữ fileId/link, không chia sẻ công khai.
   v56: xem ảnh bill/kho/cân trong khung gọn contain PC/Mobile,
   không sổ panel lớn, đóng X/nền/Esc. */
(function(){
  var pending=0,lastUpload=null,driveStatus=null,driveBusy=false,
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

  /* Nén ảnh trước khi gửi: cạnh dài tối đa 1600px, JPEG 0.82,
     giảm dần nếu còn trên 2,4MB. PNG chương trình giữ PNG khi nhỏ. */
  function compress(file,kind){
    return new Promise(function(resolve,reject){
      if(!file||!/^image\//.test(file.type||"")){
        reject(new Error("Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"));return;
      }
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){
        try{
          var max=1600,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          var w=Math.max(1,Math.round(img.naturalWidth*scale));
          var h=Math.max(1,Math.round(img.naturalHeight*scale));
          var canvas=document.createElement("canvas");
          canvas.width=w;canvas.height=h;
          var ctx=canvas.getContext("2d");
          ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);
          ctx.drawImage(img,0,0,w,h);
          URL.revokeObjectURL(url);
          var keepPng=kind==="sale-promo"&&file.type==="image/png"&&file.size<900000;
          var data=keepPng?canvas.toDataURL("image/png")
            :canvas.toDataURL("image/jpeg",0.82);
          var q=0.72;
          while(data.length>3.2*1024*1024&&q>=0.45){
            data=canvas.toDataURL("image/jpeg",q);q-=0.12;
          }
          if(data.length>3.5*1024*1024)
            throw new Error("Ảnh quá lớn sau khi nén, chụp/chọn ảnh nhỏ hơn");
          resolve(data);
        }catch(e){URL.revokeObjectURL(url);reject(e);}
      };
      img.onerror=function(){URL.revokeObjectURL(url);
        reject(new Error("Chưa đọc được ảnh, chụp hoặc tải ảnh khác"));};
      img.src=url;
    });
  }
  function upload(file,kind,ref){
    pending++;
    return compress(file,kind).then(function(dataUrl){
      return window.vitotApiFetch("/api/legacy/drive/photo",
        {kind:kind,ref:ref||"",dataUrl:dataUrl},{timeout:60000});
    }).then(function(j){
      pending--;
      lastUpload={kind:kind,fileId:j.fileId,photoUrl:j.photoUrl||j.webViewLink,
        viewUrl:j.viewUrl||viewUrl(kind,j.fileId),folderPath:j.folderPath||"",
        at:Date.now()};
      toast("ok","Đã lưu ảnh vào Google Drive · "+(j.folderPath||kindLabel(kind)));
      return lastUpload;
    }).catch(function(e){
      pending--;
      toast("err",(e&&e.message)||"Chưa lưu được ảnh lên Google Drive, đã báo Admin");
      throw e;
    });
  }
  window.vitotDriveUpload=upload;
  window.vitotDrivePending=function(){return pending;};

  /* ---------- Khung xem ảnh gọn ---------- */
  function closeViewer(){
    var el=document.getElementById("vtPhotoViewer");
    if(el)el.remove();
    document.body.classList.remove("vt-photo-open");
    viewerState=null;
    if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});
  }
  window.vitotClosePhotoViewer=closeViewer;
  function openViewer(items,title,sub){
    items=(items||[]).filter(function(x){return x&&(x.fileId||x.src||x.url||x.photoUrl);});
    lastFocus=document.activeElement;
    document.querySelectorAll('.toast').forEach(function(t){t.remove();});
    closeViewer();
    viewerState={items:items,index:0,title:title||"Xem ảnh",sub:sub||""};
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
    (t&&t.lines||[]).forEach(function(l){
      if(l.photoFileId||l.photo||l.photoUrl)
        items.push({kind:"weigh",fileId:l.photoFileId||"",
          src:l.photo||"",photoUrl:l.photoUrl||"",
          label:(l.prod||"")+(l.kg?" · "+l.kg+" kg":"")});
    });
    if(!items.length&&t&&(t.photoFileId||t.photo||t.photoUrl))
      items.push({kind:"weigh",fileId:t.photoFileId||"",
        src:t.photo||"",photoUrl:t.photoUrl||""});
    return items;
  }
  function openWeigh(arg){
    var t=(state.weighTickets||[]).filter(function(x){return x.id===arg;})[0];
    var title="Ảnh cân phiếu "+arg;
    var sub=t?((t.khoBy||"Kho")+" cân · Sale "+(t.sale||"")
      +(t.created?" · "+t.created:"")+(t.kg?" · "+t.kg+" kg":"")):"";
    openViewer(weighItems(t),title,sub);
  }
  function openBill(arg){
    var bill=(state.shipProofBills||[]).filter(function(b){return b[3]===arg;})[0];
    if(!bill){openViewer([],"Ảnh bill","Chưa thấy ảnh bill này");return;}
    var fid=/^bill-/.test(String(bill[3]||""))?"":bill[3];
    openViewer([{kind:"bill",fileId:fid||"",src:bill[2]||""}],
      bill[0]?"Ảnh bill đơn "+bill[0]:"Ảnh bill chưa gắn mã",
      (bill[1]||"Vừa xong")+" · ảnh lưu trên Google Drive");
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
        fetch(viewUrl("sale-promo",p.photoFileId),{credentials:"same-origin"})
          .then(function(r){if(!r.ok)throw new Error("drive");return r.blob();})
          .then(function(b){downloadBlob(b,"chuong-trinh-vitot.jpg");
            toast("ok","Đã tải ảnh chương trình từ Drive để gửi khách");})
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
        driveBusy=false;driveLoaded=true;driveStatus=j.drive||null;
        toast("ok",kind==="conn-drive-test"
          ?"Drive đạt: đã tải ảnh TEST và đưa vào thùng rác"
          :"Đã kiểm tra Google Drive");
        renderScreen({preserve:true});
      }).catch(function(e){
        driveBusy=false;driveLoaded=true;
        driveStatus={connected:false,error:(e&&e.message)||"Chưa kết nối được Drive"};
        toast("err",(e&&e.message)||"Chưa kết nối được Google Drive");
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
    var kind=detectKind(input);
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    var ref=(title.match(/[A-Z]{2,}-[\w-]+|\d{5,}/)||[])[0]||"";
    input.dataset.vtDriveKind=kind;
    upload(input.files[0],kind,ref).then(function(up){
      input.dataset.vtDriveFile=up.fileId;
      input.dataset.vtDriveUrl=up.photoUrl;
      var scope=input.closest(".modal")||document;
      scope.querySelectorAll(".proof-preview,.bill-capture-preview")
        .forEach(function(img){img.src=up.viewUrl;});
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
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      toast("warn","Ảnh đang lưu lên Google Drive, chờ xong rồi bấm lưu");
      return;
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
      if(lastUpload&&Date.now()-lastUpload.at<600000){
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
      body='<div class="vt-drive-status"><b>Chưa kết nối được Google Drive.</b> '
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
      if(!driveLoaded&&!driveBusy
          &&document.body.classList.contains("authed")){
        driveLoaded=true;
        setTimeout(function(){
          window.vitotApiFetch("/api/legacy/drive/status",null,{timeout:60000})
            .then(function(j){driveStatus=j.drive||null;
              if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
                renderScreen({preserve:true});})
            .catch(function(e){driveStatus={connected:false,
              error:(e&&e.message)||"Chưa kết nối được Drive"};
              if(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
                renderScreen({preserve:true});});
        },30);
      }
      return h+drivePanelHTML();
    };
  }
})();
