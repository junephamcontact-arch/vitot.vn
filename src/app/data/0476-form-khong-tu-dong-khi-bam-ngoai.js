"use strict";
/* v5.281226.42: modal có nhập liệu không tự đóng khi bấm nền
   hoặc Escape, tránh mất dữ liệu đang điền. Chỉ X/Hủy mới thoát;
   nếu đã sửa thì hỏi xác nhận bỏ dữ liệu. Modal thông tin/chi
   tiết không có ô nhập giữ nguyên backdrop/Escape như cũ. */
(function(){
  if(window.__vtFormCloseGuard)return;
  window.__vtFormCloseGuard=true;

  var states=new WeakMap();
  var bypassUntil=0;
  var confirmEl=null;

  function isVisible(el){
    if(!el||!el.isConnected)return false;
    var s=window.getComputedStyle?getComputedStyle(el):null;
    return !s||(s.display!=="none"&&s.visibility!=="hidden");
  }
  function editableFields(root){
    return Array.prototype.slice.call(root.querySelectorAll(
      "input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]),"
      +"select,textarea,[contenteditable=true]"));
  }
  function isFormRoot(root){
    if(!root||!isVisible(root))return false;
    if(root.closest&&root.closest("#loginOverlay,.vt-loading,.vt-push-prompt"))return false;
    if(root.dataset&&root.dataset.vtModalType==="form")return true;
    return editableFields(root).length>0;
  }
  function snapshot(root){
    return editableFields(root).map(function(el){
      var type=(el.getAttribute&&el.getAttribute("type")||"").toLowerCase();
      if(type==="checkbox"||type==="radio")return el.checked?"1":"0";
      if(type==="file")return el.files&&el.files.length?String(el.files.length):"0";
      if(el.isContentEditable)return el.textContent||"";
      return String(el.value==null?"":el.value)
        +"|"+String(el.getAttribute&&el.getAttribute("data-selected")||"");
    }).join("\u001f");
  }
  function ensureState(root){
    var st=states.get(root);
    if(!st){
      st={initial:snapshot(root),touched:false};
      states.set(root,st);
    }
    return st;
  }
  function isDirty(root){
    var st=ensureState(root);
    return st.touched||snapshot(root)!==st.initial;
  }
  function rootOf(el){
    if(!el||!el.closest)return null;
    var root=el.closest("#scrim .modal,.vt471-modal,[role=dialog][aria-modal=true]")
      ||el.closest("[data-sale-edit-form],[data-sale-del-form]");
    return isFormRoot(root)?root:null;
  }
  function activeFormRoot(){
    var roots=Array.prototype.slice.call(document.querySelectorAll(
      "#scrim.on .modal,[data-sale-edit-form],[data-sale-del-form],.vt471-modal,"
      +"[role=dialog][aria-modal=true]"));
    for(var i=roots.length-1;i>=0;i--){
      if(isFormRoot(roots[i]))return roots[i];
    }
    return null;
  }
  function closeConfirm(){
    if(confirmEl){confirmEl.remove();confirmEl=null;}
  }
  function askDiscard(root,closeButton){
    closeConfirm();
    confirmEl=document.createElement("div");
    confirmEl.className="vt-form-discard-back";
    confirmEl.setAttribute("role","alertdialog");
    confirmEl.setAttribute("aria-modal","true");
    confirmEl.setAttribute("aria-label","Bỏ dữ liệu đang nhập");
    confirmEl.style.cssText="position:fixed;inset:0;z-index:100000;display:flex;"
      +"align-items:center;justify-content:center;padding:16px;box-sizing:border-box;"
      +"background:rgba(10,30,16,.5)";
    confirmEl.innerHTML='<section style="background:var(--surface,#fff);color:var(--text,#17351f);'
      +'border-radius:18px;width:min(420px,100%);padding:20px;box-sizing:border-box;'
      +'box-shadow:0 18px 50px rgba(0,0,0,.28)">'
      +'<h3 style="margin:0 0 8px;font-size:19px">Bỏ dữ liệu đang nhập?</h3>'
      +'<p style="margin:0 0 18px;line-height:1.5">Thông tin vừa điền chưa được lưu. '
      +'Thoát bây giờ sẽ mất dữ liệu này.</p>'
      +'<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">'
      +'<button type="button" class="btn gray" data-vt-keep-form>Tiếp tục nhập</button>'
      +'<button type="button" class="btn danger" data-vt-discard-form>Bỏ dữ liệu</button>'
      +'</div></section>';
    document.body.appendChild(confirmEl);
    var keep=confirmEl.querySelector("[data-vt-keep-form]");
    var discard=confirmEl.querySelector("[data-vt-discard-form]");
    keep.addEventListener("click",function(){closeConfirm();});
    discard.addEventListener("click",function(){
      closeConfirm();
      bypassUntil=Date.now()+1000;
      if(closeButton&&closeButton.isConnected)closeButton.click();
      else if(typeof closeModal==="function")closeModal();
    });
    setTimeout(function(){keep.focus();},0);
  }

  /* Ghi trạng thái ban đầu ngay khi modal chung mở. Các modal
     riêng được ghi ở lần chạm đầu tiên trước khi người dùng sửa. */
  if(typeof openModal==="function"){
    var rawOpenModal=openModal;
    openModal=function(){
      var out=rawOpenModal.apply(this,arguments);
      var root=document.querySelector("#scrim.on .modal");
      if(isFormRoot(root)){
        states.set(root,{initial:snapshot(root),touched:false});
        var cancel=document.getElementById("modalCancel");
        if(cancel&&/^(Đóng|Dong)$/i.test((cancel.textContent||"").trim()))
          cancel.textContent="Hủy";
      }
      return out;
    };
    window.openModal=openModal;
  }

  document.addEventListener("focusin",function(e){
    var root=rootOf(e.target);
    if(root)ensureState(root);
  },true);
  document.addEventListener("input",function(e){
    var root=rootOf(e.target);
    if(root)ensureState(root).touched=true;
  },true);
  document.addEventListener("change",function(e){
    var root=rootOf(e.target);
    if(root)ensureState(root).touched=true;
  },true);

  /* Bấm nền: chặn ở pha capture trước handler đóng modal cũ.
     Chỉ chặn khi điểm bấm đúng lớp nền của form đang mở. */
  window.addEventListener("click",function(e){
    if(confirmEl&&e.target===confirmEl){
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    var t=e.target;
    var isBackdrop=t&&(t.id==="scrim"
      ||(t.hasAttribute&&(t.hasAttribute("data-vt471-back")
        ||t.hasAttribute("data-sale-edit-back")
        ||t.hasAttribute("data-sale-del-back")))
      ||t.classList&&(
      t.classList.contains("vt471-modal-back")
      ||t.classList.contains("scrim")
      ||t.classList.contains("overlay")));
    if(isBackdrop){
      var root=t.querySelector&&t.querySelector(
        ".modal,[data-sale-edit-form],[data-sale-del-form],.vt471-modal,"
        +"[role=dialog][aria-modal=true]");
      if(isFormRoot(root)){
        e.preventDefault();e.stopImmediatePropagation();
      }
      return;
    }

    var btn=t&&t.closest?t.closest("button"):null;
    if(!btn)return;
    var formRoot=rootOf(btn);
    if(!formRoot)return;

    /* Thêm/xóa dòng, chọn/chụp/xóa ảnh cũng là dữ liệu dở. */
    if(/thêm sản phẩm|thêm dòng|chụp ảnh|tải ảnh|xóa ảnh|xoá ảnh/i
        .test(btn.textContent||"")){
      ensureState(formRoot).touched=true;
    }

    var explicitClose=btn.matches(
      ".vt-modal-close,#modalCancel,[data-sale-edit-close],"
      +"[data-sale-del-close],[data-vt471-create-close]");
    var footer=btn.closest("#modalFoot,.vt471-modal-actions");
    var footerClose=footer&&/^(hủy|huỷ|đóng|dong)$/i
      .test((btn.textContent||"").trim());
    if(!explicitClose&&!footerClose)return;
    if(Date.now()<bypassUntil)return;
    if(!isDirty(formRoot))return;
    e.preventDefault();e.stopImmediatePropagation();
    askDiscard(formRoot,btn);
  },true);

  /* Escape: form giữ nguyên dữ liệu; hộp xác nhận bỏ dữ liệu
     thì Escape chỉ đóng hộp xác nhận. Modal không form đi tiếp
     handler cũ để đóng như trước. */
  window.addEventListener("keydown",function(e){
    if(e.key!=="Escape")return;
    if(confirmEl){
      e.preventDefault();e.stopImmediatePropagation();closeConfirm();return;
    }
    if(activeFormRoot()){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
})();
