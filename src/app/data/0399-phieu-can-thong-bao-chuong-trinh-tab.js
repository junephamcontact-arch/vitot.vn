"use strict";
/* v54: phiếu cân Sản phẩm | Ghi chú song song một dòng kèm
   icon rõ; thông báo nền sáng; tạo/sửa Chương trình Sale
   chuyển tab ngay trong vùng nội dung, sidebar giữ nguyên. */
(function(){
  /* Toast một số lớp cũ gọi ngược toast(msg,kind): chuẩn hóa
     về toast(kind,msg) để icon/màu nền sáng đúng loại. */
  if(typeof toast==="function"){
    var origToast=toast;
    toast=function(kind,msg){
      var kinds={ok:1,err:1,warn:1,info:1,loading:1};
      if(!kinds[kind]&&kinds[msg]){var t=kind;kind=msg;msg=t;}
      if(kind==="err"&&promoSavePending)promoSavePending=false;
      return origToast(kind,msg);
    };
    window.toast=toast;
  }

  /* Phiếu cân: nhãn có icon Sản phẩm/Ghi chú rõ ràng.
     CSS 0055 giữ hai ô song song một dòng PC + Mobile. */
  weighLineHTML=function(prod,note){
    return '<div class="form-grid weigh-line">'
      +'<div class="field vt-weigh-product">'
      +'<div class="field-label-row vt-weigh-label">'
      +'<label><span class="vt-weigh-ic" aria-hidden="true">'
      +ic("box","sm")+'</span>Sản phẩm</label>'
      +'<button type="button" class="btn danger-tinted sm icon-only"'
      +' data-act="remove-weigh-line" data-arg=""'
      +' data-label="Xóa dòng sản phẩm"'
      +' aria-label="Xóa dòng sản phẩm" title="Xóa dòng">'
      +ic("trash","sm")+'</button></div>'
      +productComboHTML({value:prod||"",className:"weigh-prod",noPhoto:true,
        ariaLabel:"Sản phẩm phiếu cân",
        placeholder:"Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8"})
      +'<span class="err-msg">Gõ tìm rồi chọn sản phẩm từ gợi ý</span></div>'
      +'<div class="field vt-weigh-note-field">'
      +'<div class="vt-weigh-label"><label>'
      +'<span class="vt-weigh-ic vt-weigh-note-ic" aria-hidden="true">'
      +ic("note","sm")+'</span>Ghi chú cho Kho</label></div>'
      +'<input class="weigh-note" type="text" value="'+esc(note||"")+'"'
      +' placeholder="Ví dụ: cân đúng con lớn"></div></div>';
  };
  window.weighLineHTML=weighLineHTML;

  /* Chương trình Sale dạng tab nội dung. */
  var promoTab="list",promoArg="",promoSavePending=false,
      allowPromoRender=false;
  function onPromoScreen(){
    return state.screen==="chuong-trinh"
      ||state.screen==="chuong-trinh-sale";
  }
  function canManagePromo(){
    var u=window.VITOT_AUTH_USER||{};
    if(typeof isAdminLike==="function"&&isAdminLike())return true;
    return (state.dept==="sale"||u.dept==="sale")
      &&/giám sát|quản l[íy]|trưởng nhóm|team lead/i
        .test(String(u.role||"")+" "+String(u.boPhan||""));
  }
  function tabsHTML(){
    if(!canManagePromo())return "";
    var creating=promoTab==="form";
    return '<div class="vt-promo-tabs" role="tablist" '
      +'aria-label="Chương trình Sale">'
      +'<button type="button" role="tab" aria-selected="'+(!creating)+'" '
      +'class="vt-promo-tab'+(!creating?" active":"")+'" '
      +'data-act="promo-tab-list">'+ic("list","sm")
      +'Danh sách chương trình</button>'
      +'<button type="button" role="tab" aria-selected="'+creating+'" '
      +'class="vt-promo-tab'+(creating?" active":"")+'" '
      +'data-act="promo-tab-create">'+ic("plus","sm")
      +(creating&&promoArg!==""?"Sửa chương trình":"Tạo chương trình")
      +'</button></div>';
  }
  function todayIso(offset){
    var d=new Date(Date.now()+(offset||0)*864e5);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
      +"-"+String(d.getDate()).padStart(2,"0");
  }
  function promoFormHTML(){
    var f=formDefaults("promo",promoArg,FORMS.promo);
    var fields=f.fields.map(function(fd){
      var c=fd.slice();
      if(promoArg===""&&c[0]==="from")c[3]=todayIso(0);
      if(promoArg===""&&c[0]==="to")c[3]=todayIso(7);
      return c;
    });
    var editing=promoArg!==""&&state.promos[Number(promoArg)];
    return tabsHTML()
      +'<div class="panel vt-promo-form-panel">'
      +'<div class="panel-head"><span class="chip purple">'
      +ic("img")+'</span><h3>'
      +(editing?"Sửa chương trình Sale":"Tạo chương trình Sale")
      +'</h3></div>'
      +'<p class="vt-imp-note">Điền tên chương trình, giá và ngày. Lưu xong chuyển về '
      +'tab Danh sách, chương trình mới hiện ngay trong nội dung; '
      +'sidebar giữ nguyên.</p>'
      +'<div class="vt-promo-form" id="vtPromoForm">'
      +fields.map(fieldHTML).join("")+'</div>'
      +'<div class="vt-promo-form-actions">'
      +'<button type="button" class="btn gray" '
      +'data-act="promo-tab-list">Hủy</button>'
      +'<button type="button" class="btn primary" '
      +'data-act="promo-tab-save">'+ic("check","sm")
      +(editing?"Lưu sửa chương trình":"Tạo chương trình")
      +'</button></div></div>';
  }
  var origPromoAdmin=CUSTOM.promoAdmin;
  var origPromoSale=CUSTOM.promoSale;
  CUSTOM.promoAdmin=function(){
    return promoTab==="form"&&canManagePromo()
      ?promoFormHTML():tabsHTML()+origPromoAdmin();
  };
  CUSTOM.promoSale=function(){
    return promoTab==="form"&&canManagePromo()
      ?promoFormHTML():tabsHTML()+origPromoSale();
  };
  function switchPromoTab(tab,arg){
    promoTab=tab;promoArg=arg==null?"":String(arg);
    promoSavePending=false;allowPromoRender=true;
    renderScreen({preserve:true});
    /* Chuyển Danh sách/Tạo chương trình: nội dung về đầu,
       thanh tab cố định ngoài vùng cuộn không chạy xuống. */
    var content=document.getElementById("content");
    if(content)content.scrollTop=0;
  }
  window.vitotPromoTab=function(){return promoTab;};

  /* Giữ nguyên DOM sidebar khi chuyển tab/lưu chương trình:
     chỉ vùng nội dung thay đổi, không đổi bộ phận/mục chọn. */
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    if(!onPromoScreen()){
      promoTab="list";promoArg="";promoSavePending=false;
      return origRenderScreen(opts);
    }
    if(promoTab==="form"&&!allowPromoRender&&!promoSavePending
        &&document.querySelector(".vt-promo-form-panel")){
      /* Dữ liệu chương trình tải về nền không được vẽ lại
         làm mất form đang nhập. */
      return;
    }
    if(promoSavePending)promoTab="list";
    allowPromoRender=false;
    var nav=document.getElementById("sideNav");
    var navHTML=nav?nav.innerHTML:null;
    var navScroll=nav?nav.scrollTop:0;
    var out=origRenderScreen(opts);
    nav=document.getElementById("sideNav");
    if(nav&&navHTML!=null){
      nav.innerHTML=navHTML;nav.scrollTop=navScroll;
    }
    promoSavePending=false;
    return out;
  };
  window.renderScreen=renderScreen;

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="promo-tab-list"&&onPromoScreen()){
      switchPromoTab("list","");return;
    }
    if(kind==="promo-tab-create"&&onPromoScreen()){
      if(!canManagePromo()){
        toast("err","Chỉ Admin hoặc quản lí Sale tạo được chương trình");
        return;
      }
      switchPromoTab("form","");return;
    }
    if(kind==="form:promo"&&onPromoScreen()){
      if(!canManagePromo()){
        toast("err","Chỉ Admin hoặc quản lí Sale tạo được chương trình");
        return;
      }
      switchPromoTab("form",arg||"");return;
    }
    if(kind==="promo-tab-save"&&onPromoScreen()){
      var f=formDefaults("promo",promoArg,FORMS.promo);
      var v=readForm(f.fields);
      if(!v){
        var missing=Array.prototype.map.call(
          document.querySelectorAll(".vt-promo-form .field.invalid label"),
          function(el){return el.textContent.trim();});
        toast("err","Chưa lưu được: còn thiếu "
          +(missing.length?missing.join(", "):"thông tin bắt buộc"));
        return;
      }
      var price=Number(v.price),sale=Number(v.sale);
      if(!(price>0)||!(sale>0)||sale>=price){
        toast("err",!(price>0)?"Chưa nhập Giá thường":!(sale>0)?"Chưa nhập Giá KM":"Giá KM phải nhỏ hơn giá thường");
        return;
      }
      if(!v.from||!v.to||v.to<v.from){
        toast("err","Ngày kết thúc không được trước ngày bắt đầu");
        return;
      }
      promoSavePending=true;
      var res=formSaveHook("promo",promoArg,v,{done:false,url:""});
      if(res!=="stop")promoSavePending=false;
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;
})();
