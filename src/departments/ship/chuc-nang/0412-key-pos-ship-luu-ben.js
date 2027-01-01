"use strict";
/* v73 June 20/12/2026: Key POS Ship cập nhật xong tải lại bị mất.
   Gốc: modal cũ chỉ đổi p.key/keyLast trong trình duyệt, không gọi
   backend; dữ liệu nhân sự thật tải lại ghi đè thành Chưa cài.
   Nay Kiểm tra/Lưu gọi backend thật theo staffId nguồn, chỉ báo
   thành công sau khi máy chủ ghi bền + đọc lại xác nhận. Key chỉ
   nằm trong ô password và body HTTPS tới máy chủ, không vào
   snapshot/workflow/log/giao diện (chỉ 4 ký tự cuối từ máy chủ). */
(function(){
  function personOf(arg){
    var raw=String(arg||""),parts=raw.split("|");
    var list=state.ktRoster||[];
    return list.filter(function(x){
      return x.dept===parts[0]&&x.name===parts.slice(1).join("|");
    })[0]||list.filter(function(x){
      return String(x.sourceId||x.legacyId||x.id||"")===raw;
    })[0]||null;
  }
  function sourceIdOf(p){
    var sid=String((p&&(p.sourceId||p.legacyId||p.id))||"");
    return /^staff-[a-z0-9-]+$/i.test(sid)?sid:"";
  }
  function keyText(p){
    if(!p||p.key!=="Đã cài")return "Chưa cài";
    var hint=String(p.keyHint||"").slice(-4);
    return "Đã cài"+(hint?" …"+hint:"");
  }
  /* Bỏ 4 số cuối giả do dữ liệu mẫu sinh; chỉ hiện hint máy chủ trả. */
  window.v187KeyTxt=keyText;
  try{v187KeyTxt=keyText;}catch(e){}

  function api(path,body){
    return fetch(path,{method:"POST",credentials:"same-origin",
      headers:Object.assign({"Content-Type":"application/json"},window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:JSON.stringify(body||{})})
      .then(function(r){
        return r.json().catch(function(){return{};}).then(function(j){
          if(r.status===401&&typeof window.vitotSessionExpired==="function")
            window.vitotSessionExpired(j.error);
          if(!r.ok)throw new Error(j.error||"Chưa thực hiện được, đã báo Admin.");
          return j;
        });
      });
  }
  function applySaved(p,j){
    p.key=(j.hasKey||j.connected)?"Đã cài":"Chưa cài";
    p.keyHint=String(j.keyHint||"").slice(-4);
    p.keyShopId=j.shopId||null;
    state.keyLast=state.keyLast||{};
    var id=p.dept+"|"+p.name;
    if(p.keyHint)state.keyLast[id]=p.keyHint;
    else delete state.keyLast[id];
  }
  function openRealKeyPos(arg){
    var p=personOf(arg);
    if(!p){toast("err","Chưa tìm thấy nhân viên");return;}
    var me=window.VITOT_AUTH_USER||{};
    if(!(me.admin||state.dept==="admin"||state.dept==="quantri")){
      toast("err","Chỉ Admin mới quản lý Key POS");return;
    }
    var sid=sourceIdOf(p),busy=false;
    openModal((p.key==="Đã cài"?"Sửa key POS":"Nhập key POS")+" · "+p.name,
      (typeof hrDeptLabel==="function"?hrDeptLabel(p.dept):p.dept)
        +" · "+p.role+" · hiện tại: "+keyText(p),
      /* data-field=password để lớp snapshot/workflow loại trường này. */
      '<div class="field" data-field="password"><label for="f_posKeyReal">Key POS mới</label>'
      +'<div class="secret-wrap"><input id="f_posKeyReal" type="password" autocomplete="off" placeholder="Dán key POS vào đây">'
      +'<button type="button" class="eye-btn" id="keyEyeReal" aria-label="Hiện hoặc che key">'
      +ic("eye","sm")+'</button></div>'
      +'<span class="err-msg">Key chưa đúng, kiểm tra lại</span></div>'
      +'<div class="field" data-field="shopId"><label for="f_posShopId">ID cửa hàng POS</label>'
      +'<input id="f_posShopId" type="number" min="1" step="1" inputmode="numeric" '
      +'placeholder="Để trống = VITOT FOOD 20000801" value="'
      +esc(p.keyShopId||"")+'"></div>'
      +'<p id="keyPosNote">Key được mã hóa phía máy chủ. '
      +'Chỉ báo Đã cài sau khi máy chủ lưu bền và đọc lại xác nhận.</p>'
      +'<div class="row-actions"><button type="button" class="btn tinted sm" id="keyCheckReal">'
      +ic("check","sm")+'<span class="btn-label">Kiểm tra key</span></button></div>',
      "Lưu key",function(){save();});
    var cancel=$("modalCancel");if(cancel)cancel.textContent="Hủy";
    function note(msg){var n=$("keyPosNote");if(n)n.textContent=msg;}
    function setBusy(v,label){
      busy=v;
      ["f_posKeyReal","f_posShopId","keyEyeReal","keyCheckReal","modalOk","modalCancel"]
        .forEach(function(id){var el=$(id);if(el)el.disabled=v;});
      var ok=$("modalOk");
      if(ok&&label)ok.textContent=label;
      if(ok&&!v)ok.textContent="Lưu key";
    }
    function payload(requireKey){
      var key=String(($("f_posKeyReal")||{}).value||"").trim();
      var shopRaw=String(($("f_posShopId")||{}).value||"").trim();
      var wrap=document.querySelector('[data-field="password"]');
      if((requireKey&&key.length<10)||(key&&key.length<10)){
        if(wrap)wrap.classList.add("invalid");
        throw new Error("Key POS chưa đúng: cần dài hơn 10 ký tự, chưa lưu.");
      }
      if(wrap)wrap.classList.remove("invalid");
      if(shopRaw&&(!/^\d+$/.test(shopRaw)||Number(shopRaw)<=0))
        throw new Error("ID cửa hàng phải là số nguyên dương.");
      return {staffId:sid,name:p.name,dept:p.dept,role:p.role,
        apiKey:key,shopId:shopRaw?Number(shopRaw):""};
    }
    function save(){
      if(busy)return;
      var body;
      try{body=payload(p.key!=="Đã cài");}
      catch(e){note(e.message);toast("err",e.message);return;}
      setBusy(true,"Đang lưu…");note("Đang mã hóa và lưu Key POS phía máy chủ…");
      api("/api/legacy/staff/pos-key",body).then(function(j){
        if(!(j.hasKey||j.connected))
          throw new Error("Máy chủ chưa xác nhận Key POS đã cài, chưa báo thành công.");
        applySaved(p,j);
        var input=$("f_posKeyReal");if(input)input.value="";
        note("Đã lưu bền, đang kiểm tra key vừa lưu trên POS…");
        /* Kiểm tra ngay sau lưu bằng key đã lưu phía máy chủ
           (không gửi lại giá trị key từ trình duyệt). */
        return api("/api/legacy/staff/pos-key/check",
          {staffId:sid,name:p.name,dept:p.dept,role:p.role,apiKey:"",shopId:body.shopId})
          .then(function(c){return {saved:j,check:c};},
            function(e){return {saved:j,check:{ok:false,error:e.message}};});
      }).then(function(r){
        closeModal();
        if(r.check&&r.check.ok)
          toast("ok","Đã lưu và kiểm tra đạt Key POS cho "+p.name+" · "+keyText(p));
        else
          toast("err","Đã lưu Key POS cho "+p.name+" nhưng kiểm tra chưa đạt: "
            +((r.check&&(r.check.error||r.check.message))||"POS chưa đọc được"));
        renderScreen({preserve:true});
        if(window.vitotReloadData)window.vitotReloadData("people");
      }).catch(function(e){
        setBusy(false);note("Chưa lưu được: "+e.message);
        toast("err","Chưa lưu được Key POS: "+e.message);
      });
    }
    $("keyEyeReal").addEventListener("click",function(){
      var i=$("f_posKeyReal");
      i.type=i.type==="password"?"text":"password";
      i.focus({preventScroll:true});
    });
    $("keyCheckReal").addEventListener("click",function(){
      if(busy)return;
      var body;
      try{body=payload(false);}
      catch(e){note(e.message);toast("err",e.message);return;}
      setBusy(true,"Đang kiểm tra…");
      note("Đang đọc thử POS bằng key của "+p.name+"…");
      api("/api/legacy/staff/pos-key/check",body).then(function(j){
        setBusy(false);
        if(j.ok){
          note(j.message||"Key POS đọc được dữ liệu cửa hàng.");
          toast("ok","Kiểm tra Key POS đạt · "+p.name);
        }else{
          note(j.error||"Key POS chưa đọc được dữ liệu cửa hàng.");
          toast("err","Kiểm tra Key POS chưa đạt · "+p.name);
        }
      }).catch(function(e){
        setBusy(false);note("Chưa kiểm tra được: "+e.message);
        toast("err","Chưa kiểm tra được Key POS: "+e.message);
      });
    });
    setTimeout(function(){
      var i=$("f_posKeyReal");if(i)i.focus({preventScroll:true});
    },30);
  }

  /* Kiểm tra từng Ship: trạng thái key, giải mã phía máy chủ,
     đọc thử POS và quyền shop. Đáp không chứa key/4 số cuối. */
  function checkAllShips(){
    var me=window.VITOT_AUTH_USER||{};
    if(!(me.admin||state.dept==="admin"||state.dept==="quantri")){
      toast("err","Chỉ Admin mới kiểm tra Key POS Ship");return;
    }
    openModal("Kiểm tra Key POS Ship","Sơn · Chiến · Dần · Bảo · Hoàng",
      '<p id="shipKeyCheckNote">Đang kiểm tra từng Ship…</p>'
      +'<div id="shipKeyCheckRows"></div>',"",null);
    api("/api/legacy/staff/pos-key/check-ships",{}).then(function(j){
      var rows=(j.ships||[]).map(function(x){
        var status=!x.hasKey?"Chưa có key · chỉ xem"
          :!x.decryptOk?"Có key nhưng không giải mã được"
          :x.posOk?(x.pool&&x.pool.missing?"Đọc POS đạt · hồ thiếu quyền":"Đọc POS đạt · hồ đủ")
          :"Có key, đọc POS lỗi";
        var detail=x.error||x.message||"";
        return '<div class="row"><div class="r-main"><b>'+esc(x.name)
          +'</b><div class="c-sub">'+esc(status)
          +(x.shopId?" · Shop "+esc(x.shopId):"")
          +(detail?" · "+esc(detail):"")+'</div></div>'
          +pill(x.posOk?"Đạt":"Chưa đạt",x.posOk?"green":"amber")+'</div>';
      }).join("");
      var box=$("shipKeyCheckRows"),note=$("shipKeyCheckNote");
      if(box)box.innerHTML=rows||'<p>Chưa có Ship để kiểm tra.</p>';
      if(note)note.textContent="Đã kiểm tra "+(j.ships||[]).length
        +" Ship · "+(j.okCount||0)+" đọc POS đạt.";
    }).catch(function(e){
      var note=$("shipKeyCheckNote");
      if(note)note.textContent="Chưa kiểm tra được: "+e.message;
      toast("err","Chưa kiểm tra được Key POS Ship: "+e.message);
    });
  }
  window.vitotCheckShipPosKeys=checkAllShips;

  /* Thêm nút kiểm tra 5 Ship vào đúng khối Key POS hiện có. */
  var checkBtnQueued=false;
  function addCheckButton(){
    if(checkBtnQueued)return;checkBtnQueued=true;
    requestAnimationFrame(function(){
      checkBtnQueued=false;
      var table=document.querySelector(".vt-keypos-table");
      if(!table||document.getElementById("shipKeyCheckAll"))return;
      var wrap=table.closest(".vt-keypos-wrap")||table.parentElement;
      if(!wrap||!wrap.parentElement)return;
      var row=document.createElement("div");
      row.className="row-actions set-item";
      row.innerHTML='<button type="button" class="btn tinted sm" '
        +'id="shipKeyCheckAll">'+ic("check","sm")
        +'<span class="btn-label">Kiểm tra 5 Ship</span></button>';
      wrap.parentElement.insertBefore(row,wrap);
      row.querySelector("button").addEventListener("click",checkAllShips);
    });
  }
  new MutationObserver(addCheckButton).observe(document.documentElement,
    {childList:true,subtree:true});
  addCheckButton();

  function deleteRealKeyPos(arg){
    var p=personOf(arg);
    if(!p){toast("err","Chưa tìm thấy nhân viên");return;}
    var me=window.VITOT_AUTH_USER||{};
    if(!(me.admin||state.dept==="admin"||state.dept==="quantri")){
      toast("err","Chỉ Admin mới quản lý Key POS");return;
    }
    if(p.key!=="Đã cài"){toast("err",p.name+" chưa có Key POS để xóa");return;}
    var sid=sourceIdOf(p),busy=false;
    openModal("Xóa Key POS · "+p.name,
      (p.employeeCode?p.employeeCode+" · ":"")
        +(typeof hrDeptLabel==="function"?hrDeptLabel(p.dept):p.dept)
        +" · hiện tại: "+keyText(p),
      '<p id="keyPosDeleteNote">Xóa Key POS và ID cửa hàng đã lưu của '
      +esc(p.name)+'. Nhân viên sẽ chuyển về Chưa cài; '
      +'thao tác được ghi nhật ký, không ghi giá trị key.</p>',
      "Xóa key",function(){
        if(busy)return;busy=true;
        var ok=$("modalOk"),cancel=$("modalCancel");
        if(ok){ok.disabled=true;ok.textContent="Đang xóa…";}
        if(cancel)cancel.disabled=true;
        api("/api/legacy/staff/pos-key",
          {staffId:sid,name:p.name,dept:p.dept,role:p.role,clear:true})
          .then(function(j){
            if(j.hasKey||j.connected)
              throw new Error("Máy chủ chưa xác nhận đã xóa Key POS.");
            applySaved(p,j);closeModal();
            toast("ok","Đã xóa Key POS của "+p.name);
            renderScreen({preserve:true});
            if(window.vitotReloadData)window.vitotReloadData("people");
          }).catch(function(e){
            busy=false;
            if(ok){ok.disabled=false;ok.textContent="Xóa key";}
            if(cancel)cancel.disabled=false;
            var n=$("keyPosDeleteNote");
            if(n)n.textContent="Chưa xóa được: "+e.message;
            toast("err","Chưa xóa được Key POS: "+e.message);
          });
      });
    var okBtn=$("modalOk");if(okBtn)okBtn.classList.add("danger");
    var cancelBtn=$("modalCancel");if(cancelBtn)cancelBtn.textContent="Hủy";
  }
  var prevHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="key-pos"){openRealKeyPos(arg);return;}
    if(kind==="key-pos-delete"){deleteRealKeyPos(arg);return;}
    return prevHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;
})();
