"use strict";
/* v53: Chương trình Sale tạo thật ngay tại màn đang xem.
   Admin/quản lí Sale bấm Tạo chương trình ở cả màn Admin và
   màn Sale, form gọn không tìm sản phẩm, lưu Neon sale_promos qua
   backend cũ (/api/legacy/sale/promos). Sale xem, tải ảnh,
   sao chép, chia sẻ nội dung thật. Snapshot promos cũ không
   còn là nguồn sự thật khi API đọc được. */
(function(){
  var canManage=null,loading=false,loadedAt=0,loadErr="",promoBusy={},promoSaving=false;
  function user(){return window.VITOT_AUTH_USER||{};}
  function guessManage(){
    if(canManage!==null)return canManage;
    var u=user();
    if(typeof isAdminLike==="function"&&isAdminLike())return true;
    return (state.dept==="sale"||u.dept==="sale")
      &&/giám sát|quản l[íy]|trưởng nhóm|team lead/i
        .test(String(u.role||"")+" "+String(u.boPhan||""));
  }
  function todayIso(){
    var d=new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
      +"-"+String(d.getDate()).padStart(2,"0");
  }
  function mapPromo(r){
    var status=r.status==="ended"?"Đã kết thúc"
      :(r.startsOn&&r.startsOn>todayIso()?"Sắp chạy":"Đang chạy");
    return {id:r.id,source:r.source||"promo",legacyId:r.legacyId||"",
      name:r.programName||r.productName||"",programName:r.programName||"",productName:r.productName||"",price:Number(r.priceRegular)||0,
      salePrice:Number(r.pricePromo)||0,
      img:r.photoUrl?"Ảnh chương trình":"Chưa có ảnh",
      photoUrl:r.photoUrl||"",photoFileId:r.photoFileId||"",
      from:r.startsOn||"",to:r.endsOn||"",status:status,
      note:r.note||"",by:r.createdBy||""};
  }
  function onPromoScreen(){
    return state.screen==="chuong-trinh"
      ||state.screen==="chuong-trinh-sale";
  }
  function loadPromos(force){
    if(loading||!window.vitotApiFetch
      ||!document.body.classList.contains("authed"))return;
    if(!force&&Date.now()-loadedAt<15000)return;
    loading=true;
    window.vitotApiFetch("/api/legacy/sale/promos").then(function(j){
      loading=false;loadErr="";
      if(j&&Array.isArray(j.promos)){
        loadedAt=Date.now();canManage=!!j.canManage;
        state.promos=j.promos.map(mapPromo);
      }
      if(onPromoScreen())renderScreen({preserve:true});
    }).catch(function(err){
      loading=false;loadedAt=Date.now()-10000;
      loadErr=(err&&err.message)||"Chưa đọc được chương trình Sale.";
      if(onPromoScreen())renderScreen({preserve:true});
    });
  }
  window.vitotLoadPromos=loadPromos;
  function promoKey(p){return String(p&&p.source||"promo")+":"+String(p&&p.id);}
  function renderPromos(){loadedAt=Date.now();if(onPromoScreen())renderScreen({preserve:true});}
  function upsertPromo(raw,editing){
    if(!raw)return;
    var next=mapPromo(raw),list=state.promos||[],idx=-1;
    for(var i=0;i<list.length;i++){
      if(String(list[i].id)===String(next.id)
        ||(editing&&(String(list[i].id)===String(editing.id)
          ||(editing.legacyId&&String(list[i].legacyId)===String(editing.legacyId))))){idx=i;break;}
    }
    if(idx>=0)list.splice(idx,1,next);else list.unshift(next);
    state.promos=list;
  }
  function setBtnBusy(el,text){
    if(!el)return function(){};
    var old=el.innerHTML;el.disabled=true;el.setAttribute("aria-busy","true");
    el.textContent=text;
    return function(){if(el.isConnected){el.disabled=false;el.removeAttribute("aria-busy");el.innerHTML=old;}};
  }
  function saveBtn(){return document.querySelector('[data-act="promo-tab-save"]');}
  /* June 31/12/2026: bỏ tìm sản phẩm/catalog 200 dòng khỏi form chương trình cho nhẹ. */
  window.vitotLoadPromoCatalog=function(){};
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){
    if(onPromoScreen())loadPromos(true);
  });
  function createBtn(){
    /* v61 June: bỏ nút xanh Tạo chương trình thừa ở dưới,
       chỉ giữ tab Tạo chương trình phía trên (lớp 0399). */
    if(!loadErr)return "";
    return '<div class="row-actions" style="margin-bottom:10px">'
      +'<span class="pill amber">'+esc(loadErr)+'</span></div>';
  }
  CUSTOM.promoAdmin=function(){
    loadPromos(false);
    return createBtn()+promoTable(true);
  };
  CUSTOM.promoSale=function(){
    loadPromos(false);
    return createBtn()+promoTable(false);
  };
  /* Form gọn; trường hình ảnh là link ảnh gửi khách
     (để trống vẫn lưu, Sale tải ảnh bìa chương trình). */
  if(typeof FORMS!=="undefined"&&FORMS.promo){
    FORMS.promo.fields=FORMS.promo.fields.map(function(fd){
      return fd[0]==="img"
        ?["img","Hình ảnh (link ảnh)","text","","Dán link ảnh chương trình, để trống nếu chưa có"]
        :fd;
    });
  }
  var origFormDefaults=(typeof formDefaults==="function")?formDefaults:null;
  if(origFormDefaults){
    formDefaults=function(name,arg,f){
      var out=origFormDefaults(name,arg,f);
      if(name==="promo"&&state.promos[Number(arg)]){out.fields=out.fields.map(function(fd){if(fd[0]==="programName"){var c=fd.slice();c[3]=state.promos[Number(arg)].programName||state.promos[Number(arg)].name||"";return c}if(fd[0]==="name"){var c2=fd.slice();c2[3]=state.promos[Number(arg)].productName||"";return c2}return fd})}
      if(name==="promo"&&arg!==""&&arg!=null&&state.promos[Number(arg)]){
        var p=state.promos[Number(arg)];
        out.fields=out.fields.map(function(fd){
          if(fd[0]!=="img")return fd;
          var c=fd.slice();c[3]=p.photoUrl||"";return c;
        });
      }
      return out;
    };
  }
  function promoText(p){
    var lines=["VITOT FOOD — "+p.name];
    if(p.salePrice)lines.push("Giá KM: "+fmtMoney(p.salePrice)
      +(p.price?" (giá thường "+fmtMoney(p.price)+")":""));
    if(p.from&&p.to)lines.push("Áp dụng: "
      +p.from.split("-").reverse().join("/")+" – "
      +p.to.split("-").reverse().join("/"));
    if(p.note)lines.push(p.note);
    if(p.photoUrl)lines.push(p.photoUrl);
    lines.push("Liên hệ Sale để đặt hàng hôm nay.");
    return lines.join("\n");
  }
  function findPromo(name){
    return (state.promos||[]).filter(function(p){
      return p.name===name;})[0]||null;
  }
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="promo-download"||kind==="promo-copy"
        ||kind==="promo-share"){
      var p=findPromo(arg)||{name:arg};
      var txt=promoText(p);
      if(kind==="promo-download"){
        if(p.photoUrl){window.open(p.photoUrl,"_blank","noopener");
          toast("ok","Đã mở ảnh chương trình để tải gửi khách");}
        else promoCanvas(p.name).toBlob(function(b){
          downloadBlob(b,"chuong-trinh-vitot.png");
          toast("ok","Đã tải ảnh chương trình để gửi khách");});
        return;
      }
      if(kind==="promo-share"&&navigator.share){
        navigator.share({title:"Chương trình Vitot",text:txt,
          url:p.photoUrl||undefined})
          .then(function(){toast("ok","Đã chia sẻ chương trình");},
            function(){});
        return;
      }
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(txt).then(function(){
          toast("ok",kind==="promo-share"
            ?"Đã sao chép nội dung để bạn gửi khách"
            :"Đã sao chép nội dung chương trình");},
          function(){toast("err","Chưa sao chép được, thử lại sau");});
      }else toast("err","Chưa sao chép được trên máy này, dùng Tải ảnh");
      return;
    }
    if(kind==="promo-end"||kind==="promo-del"){
      var promo=state.promos[Number(arg)];
      if(!promo||promo.id==null)return origHandleAct(kind,arg,label,el);
      var key=promoKey(promo);
      if(promoBusy[key])return;
      if(kind==="promo-end"){
        promoBusy[key]=1;
        var restoreBtn=setBtnBusy(el,"Đang kết thúc…");
        var prevStatus=promo.status;
        promo.status="Đã kết thúc";renderPromos();
        window.vitotApiFetch("/api/legacy/sale/promos/end",
          {id:promo.id,source:promo.source,legacyId:promo.legacyId})
        .then(function(j){
          delete promoBusy[key];restoreBtn();
          if(j&&j.promo)upsertPromo(j.promo,promo);
          renderPromos();
          toast("ok","Đã kết thúc chương trình "+promo.name);
        }).catch(function(err){
          delete promoBusy[key];restoreBtn();
          promo.status=prevStatus;renderPromos();
          toast("err",(err&&err.message)
            ||"Chưa kết thúc được, đã báo Admin");});
        return;
      }
      openModal("Xóa chương trình "+promo.name,
        "Xóa mềm, vẫn giữ vết để đối soát. Nhập lý do xóa.",
        fieldHTML(["reason","Lý do xóa","textarea","","Nhập lý do cụ thể",1]),
        "Xóa chương trình",function(){
          if(promoBusy[key])return;
          var v=readForm([["reason","Lý do","textarea","","",1]]);
          if(!v||!v.reason.trim()){
            toast("err","Xóa chương trình phải nhập lý do");return;}
          promoBusy[key]=1;
          var okBtn=document.getElementById("modalOk");
          setBtnBusy(okBtn,"Đang xóa…");
          var idx=(state.promos||[]).indexOf(promo);
          if(idx>=0)state.promos.splice(idx,1);
          closeModal();renderPromos();
          window.vitotApiFetch("/api/legacy/sale/promos/delete",
            {id:promo.id,source:promo.source,legacyId:promo.legacyId,
             reason:v.reason.trim()})
          .then(function(){
            delete promoBusy[key];
            toast("ok","Đã xóa chương trình "+promo.name);
          }).catch(function(err){
            delete promoBusy[key];
            if(idx>=0&&!(state.promos||[]).some(function(x){return promoKey(x)===key;}))
              state.promos.splice(Math.min(idx,state.promos.length),0,promo);
            renderPromos();
            toast("err",(err&&err.message)
              ||"Chưa xóa được, đã khôi phục dòng chương trình");});
        });
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  var origHook=formSaveHook;
  formSaveHook=function(name,arg,v,photoState){
    if(name!=="promo")return origHook(name,arg,v,photoState);
    if(promoSaving)return "stop";
    var price=Number(v.price),sale=Number(v.sale);
    if(!(price>0)||!(sale>0)||sale>=price){
      toast("err",!(price>0)?"Chưa nhập Giá thường":!(sale>0)?"Chưa nhập Giá KM":"Giá KM phải nhỏ hơn giá thường");
      return "stop";
    }
    if(!v.from||!v.to||v.to<v.from){
      toast("err","Ngày kết thúc không được trước ngày bắt đầu");
      return "stop";
    }
    promoSaving=true;
    var restoreSave=setBtnBusy(saveBtn(),"Đang lưu…");
    var finishSave=function(){promoSaving=false;restoreSave();};
    var editing=(arg!==""&&arg!=null&&state.promos[Number(arg)])
      ?state.promos[Number(arg)]:null;
    var body={programName:String(v.programName||"").trim(),productName:String(v.name||"").trim()||String(v.programName||"").trim(),
      priceRegular:price,pricePromo:sale,
      photoFileId:v.__photoFileId||(editing?editing.photoFileId||"":""),
      photoUrl:String(v.img||"").trim(),
      startsOn:v.from,endsOn:v.to,
      status:v.status==="Đã kết thúc"?"ended":"active",
      note:String(v.note||"").trim()};
    if(editing&&editing.productName)body.productName=editing.productName;
    if(editing){
      body.id=editing.id;body.source=editing.source;
      body.legacyId=editing.legacyId;
    }
    var promoJob=window.vitotLatestPhotoJob
      ?window.vitotLatestPhotoJob("sale-promo"):null;
    var sendPromo=function(up){
      if(up){body.photoFileId=up.fileId;body.photoUrl=up.photoUrl;}
      return window.vitotApiFetch(editing
        ?"/api/legacy/sale/promos/update":"/api/legacy/sale/promos",
      body);
    };
    if(promoJob&&!promoJob.result){
      toast("info","Đang lưu chương trình");
      promoJob.promise.then(sendPromo).then(function(j){
        if(j&&j.promo)upsertPromo(j.promo,editing);
        finishSave();closeModal();renderPromos();
        toast("ok","Đã lưu chương trình");
      }).catch(function(err){
        finishSave();
        toast("err","Ảnh chưa lưu được, chương trình chưa gửi · "
          +((err&&err.message)||"bấm Thử lại ở thẻ ảnh"));
        if(window.vitotPhotoJobDone)window.vitotPhotoJobDone(promoJob,
          function(up){sendPromo(up).then(function(j){
            if(j&&j.promo)upsertPromo(j.promo,editing);renderPromos();
          });});
      });
      return "stop";
    }
    sendPromo(null)
    .then(function(j){
      if(j&&j.promo)upsertPromo(j.promo,editing);
      finishSave();closeModal();renderPromos();
      toast("ok",(editing?"Đã sửa":"Đã tạo")+" chương trình “"
        +body.programName+"”, Sale xem được ngay");
    }).catch(function(err){
      finishSave();
      toast("err",(err&&err.message)
        ||"Chưa lưu được chương trình, đã báo Admin");
    });
    return "stop";
  };
})();
