"use strict";
/* June duyệt 22:25 01/01/2027 — 8 điểm OT/quy định:
   OT mở liên tục chờ HCNS duyệt (máy chủ chốt quyền);
   Quy trình & Quy định một nguồn máy chủ, Admin+HCNS sửa,
   cập nhật/thông báo/xóa mềm; thẻ/modal chuyên nghiệp. */
(function(){
  if(window.__vtOtProc499)return;
  window.__vtOtProc499=true;
  var cache=null,loading=false,loadErr="",query="",kindFilter="quy-trinh",lastUserKey="";
  function canEditLocal(){
    return !!(cache&&cache.canEdit)||state.dept==="admin"||state.dept==="hcns";
  }
  function viewAll(){
    return state.dept==="admin"||state.dept==="giamdoc"||state.dept==="hcns";
  }
  function fmtAt(x){
    if(!x)return "Chưa ghi thời gian cập nhật";
    var d=new Date(x);
    if(isNaN(d.getTime()))return String(x);
    return "Cập nhật "+d.toLocaleString("vi-VN",{timeZone:"Asia/Bangkok",hour12:false});
  }
  function load(force){
    if(loading||(cache&&!force))return;
    if(typeof window.vitotApiFetch!=="function")return;
    loading=true;loadErr="";
    window.vitotApiFetch("/api/legacy/procedures",null,{timeout:30000})
      .then(function(j){cache=j||{items:[]};loading=false;window.vitotErrorCatalog=cache.catalog||[];window.vitotErrorStaff=cache.staff||[];
        if(state.screen==="quy-trinh-quy-dinh")renderPreservingScroll();})
      .catch(function(e){loading=false;loadErr=(e&&e.message)||"Chưa tải được Quy trình & Quy định";
        if(state.screen==="quy-trinh-quy-dinh")renderPreservingScroll();});
  }
  function itemsFor(){
    var dept=viewAll()?(state.rulesDept||state.dept):state.dept;
    var items=(cache&&cache.items)||[];
    return items.filter(function(x){
      if(!(x.dept===dept||x.dept==="all"))return false;
      if(x.kind!==kindFilter)return false;
      if(query){
        var hay=(x.title+" "+x.body+" "+(x.deptLabel||"")).toLowerCase();
        if(hay.indexOf(query.toLowerCase())<0)return false;
      }
      return true;
    });
  }
  function bodyHTML(x){
    var lines=String(x.body||"").split(/\n+/).map(function(s){return s.trim();}).filter(Boolean);
    if(x.kind==="quy-trinh"){
      return '<ol class="vt499-steps">'+lines.map(function(line){
        return '<li><span>'+esc(line.replace(/^\d+[.)]\s*/,""))+'</span></li>';
      }).join("")+'</ol>';
    }
    return '<ul class="vt499-rules">'+lines.map(function(line){
      return '<li><span>'+esc(line.replace(/^[•\-*]\s*/,""))+'</span></li>';
    }).join("")+'</ul>';
  }
  function cardHTML(x){
    var isProc=x.kind==="quy-trinh";
    return '<article class="vt499-card">'
      +'<div class="vt499-card-head"><span class="chip '+(isProc?"green":"orange")+'">'+ic(isProc?"route":"shield")+'</span>'
      +'<div class="vt499-title"><b>'+esc(x.title)+'</b><span>'+esc(x.deptLabel||"")+' · '+(isProc?"Quy trình":"Quy định")+'</span></div>'
      +(canEditLocal()?'<span class="vt499-acts">'
        +'<button type="button" class="btn tinted sm vt500-btn-edit" data-act="rules-edit" data-arg="'+esc(x.id)+'">'+ic("edit","sm")+'<span class="btn-label">Sửa</span></button>'
        +'<button type="button" class="btn danger-tinted sm vt500-btn-del" data-act="rules-del" data-arg="'+esc(x.id)+'">'+ic("trash","sm")+'<span class="btn-label">Xóa</span></button></span>':"")
      +'</div>'+bodyHTML(x)
      +'<div class="vt499-meta">'+esc(fmtAt(x.updatedAt))+(x.updatedBy?' · '+esc(x.updatedBy):"")+'</div>'
      +'</article>';
  }

  function catalogDept(){
    var dept=viewAll()?(state.rulesDept||state.dept):state.dept;
    return (dept==="admin"||dept==="giamdoc")?"sale":dept;
  }
  function catalogFor(kind){
    var dept=catalogDept();
    return ((cache&&cache.catalog)||[]).filter(function(c){
      if((c.kind||"quy-trinh")!==kind)return false;
      if(dept==="all"?(c.deptKey!=="all"):!(c.deptKey===dept||c.dept==="Tất cả"))return false;
      if(query&&(c.code+" "+(c.legacyCode||"")+" "+c.name+" "+(c.note||""))
        .toLowerCase().indexOf(query.toLowerCase())<0)return false;
      return true;
    });
  }
  function errorTableHTML(kind){
    var dept=catalogDept();
    var deptName=dept==="all"?"Tất cả bộ phận":((DEPTS[dept]&&DEPTS[dept].name)||dept);
    var kindLabel=kind==="quy-dinh"?"quy định":"quy trình";
    var rows=catalogFor(kind);
    var body=rows.length?rows.map(function(c,i){
      return '<tr><td class="vt500-stt">'+(i+1)+'</td>'
        +'<td><span class="dt-code">'+esc(c.code)+'</span>'
        +(c.legacyCode?'<span class="vt500-note">Mã gốc '+esc(c.legacyCode)+'</span>':"")+'</td>'
        +'<td><b>'+esc(c.name)+'</b>'
        +(c.note?'<span class="vt500-note">'+esc(c.note)+'</span>':"")+'</td>'
        +'<td class="vt500-fine">'+(Number(c.fine)
          ?esc(fmtMoney(Number(c.fine))):"Nhắc nhở")+'</td>'
        +(canEditLocal()?'<td class="vt500-acts">'
          +'<button type="button" class="btn tinted sm vt500-btn-edit" data-act="error-code-edit" data-arg="'+esc(c.code)+'">'+ic("edit","sm")+'<span class="btn-label">Sửa</span></button>'
          +'<button type="button" class="btn danger-tinted sm vt500-btn-del" data-act="error-code-del" data-arg="'+esc(c.code)+'">'+ic("trash","sm")+'<span class="btn-label">Xóa</span></button></td>':"")
        +'</tr>';
    }).join("")
      :'<tr><td colspan="'+(canEditLocal()?5:4)+'"><div class="empty"><b>Chưa có mã lỗi '+esc(deptName)+'</b><p>'
        +(canEditLocal()?"Bấm Thêm lỗi "+kindLabel+", máy chủ tự cấp mã "+(kind==="quy-dinh"?"QD":"QT")+" theo bộ phận.":"Admin/HCNS chưa bổ sung mã lỗi "+kindLabel+" bộ phận này.")
        +'</p></div></td></tr>';
    return '<section class="vt499-panel vt500-errors"><div class="vt499-panel-head">'
      +'<h3>Mã lỗi '+esc(kindLabel)+' · '+esc(deptName)+'</h3><span>'+rows.length+' mã · ghi lỗi lấy luôn tại đây</span>'
      +(canEditLocal()?'<button type="button" class="btn primary sm vt500-btn-add" data-act="error-code-add" data-arg="'+kind+'">'+ic("plus","sm")+'<span class="btn-label">Thêm lỗi '+esc(kindLabel)+'</span></button>':"")
      +'</div><div class="vt500-tablewrap"><table class="vt500-table"><thead><tr>'
      +'<th>STT</th><th>Mã lỗi</th><th>Nội dung lỗi</th><th>Phạt tiền</th>'
      +(canEditLocal()?'<th>Thao tác</th>':"")
      +'</tr></thead><tbody>'+body+'</tbody></table></div></section>';
  }
  function listHTML(){
    if(loading&&!cache)return '<div class="empty"><b>Đang tải Quy trình & Quy định…</b><p>Dữ liệu lấy từ máy chủ, một nguồn duy nhất.</p></div>';
    if(loadErr&&!cache)return '<div class="empty"><b>Chưa tải được</b><p>'+esc(loadErr)+'</p><button type="button" class="btn primary sm" data-act="rules-reload"><span class="btn-label">Tải lại</span></button></div>';
    var items=itemsFor();
    var proc=items.filter(function(x){return x.kind==="quy-trinh";});
    var rules=items.filter(function(x){return x.kind!=="quy-trinh";});
    function panel(title,sub,list,kind){
      return '<section class="vt499-panel"><div class="vt499-panel-head"><h3>'+esc(title)+'</h3><span>'+esc(sub)+'</span>'
        +(canEditLocal()?'<button type="button" class="btn primary sm vt500-btn-add" data-act="rules-add" data-arg="'+kind+'">'+ic("plus","sm")+'<span class="btn-label">Thêm</span></button>':"")
        +'</div>'+(list.length?list.map(cardHTML).join("")
          :'<div class="empty"><b>Chưa có mục nào</b><p>'+(canEditLocal()?"Bấm Thêm để bổ sung, lưu thẳng máy chủ.":"Admin/HCNS chưa bổ sung mục này.")+'</p></div>')
        +'</section>';
    }
    if(kindFilter!=="quy-dinh"&&kindFilter!=="quy-trinh")kindFilter="quy-trinh";
    if(query&&!items.length&&!catalogFor(kindFilter).length)
      return '<div class="empty"><b>Không thấy trong '
        +(kindFilter==="quy-dinh"?"Quy định":"Quy trình")
        +'</b><p>Thử mã mới, mã gốc cũ hoặc chuyển tab còn lại.</p></div>';
    return kindFilter==="quy-dinh"
      ? panel("Quy định","Quy định khi làm việc trong bộ phận",rules,"quy-dinh")
        +errorTableHTML("quy-dinh")
      : panel("Quy trình","Các bước làm việc theo đúng thứ tự trong ca",proc,"quy-trinh")
        +errorTableHTML("quy-trinh");
  }
  CUSTOM.rules=function(){
    var userKey=String((state.user&&state.user.name)||state.name||"")+"|"+state.dept;
    if(lastUserKey&&lastUserKey!==userKey){kindFilter="quy-trinh";query="";cache=null;}
    lastUserKey=userKey;
    if(kindFilter!=="quy-dinh"&&kindFilter!=="quy-trinh")kindFilter="quy-trinh";
    load(false);
    var dept=viewAll()?(state.rulesDept||state.dept):state.dept;
    var h='<div class="vt499-tools">';
    if(viewAll()){
      h+='<div class="filter-row vt499-depts" role="group" aria-label="Chọn bộ phận">'
        +'<button type="button" class="fchip" data-rules-dept="all" aria-pressed="'+(dept==="all")+'">Tất cả bộ phận</button>'
        +Object.keys(DEPTS).filter(function(k){return k!=="giamdoc";}).map(function(k){
          return '<button type="button" class="fchip" data-rules-dept="'+k+'" aria-pressed="'+(dept===k)+'">'+esc(DEPTS[k].name)+'</button>';
        }).join("")+'</div>';
    }
    h+='<div class="vt499-searchrow">'
      +'<label class="vt499-search">'+ic("search","sm")+'<input id="vt499Query" type="search" placeholder="Tìm trong '
      +(kindFilter==="quy-dinh"?"Quy định":"Quy trình")
      +', mã mới hoặc mã gốc…" value="'+esc(query)+'" autocomplete="off"></label>'
      +'<div class="filter-row" role="group" aria-label="Lọc loại">'
      +[["quy-trinh","Quy trình"],["quy-dinh","Quy định"]].map(function(f){
        return '<button type="button" class="fchip" data-vt499-kind="'+f[0]+'" aria-pressed="'+(kindFilter===f[0])+'">'+f[1]+'</button>';
      }).join("")+'</div></div></div>'
      +'<div id="vt499List" class="vt499-grid">'+listHTML()+'</div>';
    setTimeout(function(){
      var q=document.getElementById("vt499Query");
      if(q&&!q.__vt499){q.__vt499=true;
        q.addEventListener("input",function(){
          query=q.value;
          var box=document.getElementById("vt499List");
          if(box)box.innerHTML=listHTML();
        });}
      document.querySelectorAll("[data-vt499-kind]").forEach(function(b){
        if(b.__vt499)return;b.__vt499=true;
        b.addEventListener("click",function(){
          kindFilter=b.getAttribute("data-vt499-kind");
          renderPreservingScroll();
        });});
    },0);
    return h;
  };
  function findItem(id){
    return ((cache&&cache.items)||[]).filter(function(x){return String(x.id)===String(id);})[0]||null;
  }
  window.openRuleForm=function(kindOrId){
    if(!canEditLocal()){toast("err","Chỉ Admin/HCNS được sửa Quy trình & Quy định");return;}
    var editing=null,kind=kindOrId;
    if(kindOrId!=="quy-trinh"&&kindOrId!=="quy-dinh"&&kindOrId!=="process"&&kindOrId!=="rules"){
      editing=findItem(kindOrId);if(!editing)return;kind=editing.kind;
    }
    if(kind==="process")kind="quy-trinh";
    if(kind==="rules")kind="quy-dinh";
    var dept=editing?editing.dept:(viewAll()?(state.rulesDept||state.dept):state.dept);
    var deptName=(DEPTS[dept]&&DEPTS[dept].name)||dept;
    var isProc=kind==="quy-trinh";
    var body='<div class="vt499-form">'
      +fieldHTML(["ruleTitle","Tiêu đề","text",editing?editing.title:"","Ví dụ: Quy trình Sale trong ca",1])
      +fieldHTML(["ruleBody","Nội dung","textarea","","Mỗi bước/ý một dòng",1])
      +fieldHTML(["ruleOrder","Thứ tự","number",editing?String(editing.order||0):"0","Số nhỏ hiện trước",0])
      +'</div>';
    openModal((editing?"Sửa ":"Thêm ")+(isProc?"quy trình":"quy định")+" · "+deptName,
      "Lưu thẳng máy chủ, bộ phận liên quan nhận thông báo và thấy bản mới.",
      body,editing?"Lưu thay đổi":"Thêm mục",function(){
        var titleEl=$("f_ruleTitle"),bodyEl=$("f_ruleBody"),orderEl=$("f_ruleOrder");
        var title=titleEl?titleEl.value.trim():"";
        var text=bodyEl?bodyEl.value.trim():"";
        if(!title||!text){toast("err","Chưa đủ tiêu đề hoặc nội dung");return;}
        window.vitotApiFetch("/api/legacy/procedures",{
          id:editing?editing.id:"",dept:dept,kind:kind,title:title,body:text,
          order:Number(orderEl&&orderEl.value)||0})
          .then(function(){closeModal();cache=null;load(true);
            toast("ok","Đã lưu Quy trình & Quy định lên máy chủ");})
          .catch(function(e){toast("err",(e&&e.message)||"Chưa lưu được");});
      });
    var b=$("f_ruleBody");if(b&&editing)b.value=editing.body||"";
  };
  window.openRuleDelete=function(id){
    if(!canEditLocal()){toast("err","Chỉ Admin/HCNS được xóa Quy trình & Quy định");return;}
    var x=findItem(id);if(!x)return;
    var body='<div class="vt499-delete"><div class="vt499-delete-title">'+esc(x.title)+'</div>'
      +'<div class="vt499-delete-body">'+esc(x.body||"")+'</div>'
      +fieldHTML(["ruleReason","Lý do xóa","textarea","","Bắt buộc nhập lý do, xóa mềm giữ vết",1])+'</div>';
    openModal("Xóa "+(x.kind==="quy-trinh"?"quy trình":"quy định"),
      "Mục sẽ bị gỡ khỏi app, vẫn giữ vết để đối soát.",
      body,"Xóa mục",function(){
        var r=$("f_ruleReason");
        var reason=r?r.value.trim():"";
        if(!reason){toast("err","Chưa nhập lý do xóa");return;}
        window.vitotApiFetch("/api/legacy/procedures/delete",{id:x.id,reason:reason})
          .then(function(){closeModal();cache=null;load(true);toast("ok","Đã xóa mục, giữ vết đối soát");})
          .catch(function(e){toast("err",(e&&e.message)||"Chưa xóa được");});
      });
  };

  function findCode(code){
    return ((cache&&cache.catalog)||[]).filter(function(c){
      return c.code===code||c.legacyCode===code;})[0]||null;
  }
  window.openErrorCodeForm=function(code,kindArg){
    if(!canEditLocal()){toast("err","Chỉ Admin/HCNS được sửa mã lỗi");return;}
    var editing=code?findCode(code):null;
    if(code&&!editing)return;
    var dept=editing?editing.deptKey:catalogDept();
    var deptName=dept==="all"?"Tất cả bộ phận":((DEPTS[dept]&&DEPTS[dept].name)||dept);
    var kind=editing?(editing.kind||"quy-trinh"):(kindArg==="quy-dinh"?"quy-dinh":"quy-trinh");
    var kindLabel=kind==="quy-dinh"?"Quy định":"Quy trình";
    var known={sale:1,kho:1,vandon:1,ship:1,thungan:1,ketoan:1,hcns:1,
      quantri:1,"ketoan-th":1,"ketoan-nb":1,mkt:1,shopee:1,all:1};
    var needPrefix=!editing&&!known[dept]
      &&!((cache&&cache.prefixes)||{})[dept];
    var body='<div class="vt499-form vt500-form">'
      +(editing?'<div class="vt500-summary"><b>'+esc(editing.code)+'</b><span>'+esc(deptName)+' · mã giữ nguyên, không sửa tay</span></div>'
        :'<div class="vt500-summary"><b>Mã tự tạo '+(kind==="quy-dinh"?"QD":"QT")+'</b><span>'+esc(deptName)+' · máy chủ cấp số kế tiếp riêng cho lỗi '+esc(kindLabel.toLowerCase())+'</span></div>')
      +(editing?'<div class="vt500-summary"><b>Lỗi '+esc(kindLabel.toLowerCase())+'</b><span>Mã đã cấp không đổi loại/bộ phận</span></div>'
        :fieldHTML(["errKind","Loại lỗi","select",["Quy trình","Quy định"],kindLabel,"",1]))
      +fieldHTML(["errName","Nội dung lỗi","text",editing?editing.name:"","Ví dụ: Không báo quản lí khi đơn kẹt",1])
      +fieldHTML(["errNote","Mô tả chi tiết","textarea","","Mô tả rõ trường hợp bị ghi lỗi (nếu cần)",0])
      +fieldHTML(["errFine","Phạt tiền (đ)","number",editing?String(Number(editing.fine)||0):"0","0 = Nhắc nhở",1])
      +(needPrefix?fieldHTML(["errPrefix","Ký hiệu bộ phận","text","","1–4 chữ cái, khai một lần rồi khóa",1]):"")
      +'</div>';
    openModal((editing?"Sửa mã lỗi "+editing.code:"Thêm lỗi "+kindLabel.toLowerCase())+" · "+deptName,
      "Lưu thẳng máy chủ, nhân viên bộ phận thấy trong "+kindLabel+" và modal ghi lỗi cập nhật ngay.",
      body,editing?"Lưu thay đổi":"Thêm lỗi "+kindLabel.toLowerCase(),function(){
        var kindEl=$("f_errKind");
        var saveKind=editing?kind:(kindEl&&kindEl.value==="Quy định"?"quy-dinh":"quy-trinh");
        var nameEl=$("f_errName"),noteEl=$("f_errNote"),
            fineEl=$("f_errFine"),prefixEl=$("f_errPrefix");
        var name=nameEl?nameEl.value.trim():"";
        if(!name){toast("err","Chưa nhập nội dung lỗi");return;}
        window.vitotApiFetch("/api/legacy/procedures/error-code",{
          code:editing?editing.code:"",dept:dept,kind:saveKind,name:name,
          note:noteEl?noteEl.value.trim():"",
          fine:Math.max(0,Number(fineEl&&fineEl.value)||0),
          prefix:prefixEl?prefixEl.value.trim().toUpperCase():""})
          .then(function(j){closeModal();kindFilter=saveKind;cache=null;load(true);
            toast("ok","Đã lưu mã lỗi "+((j&&j.entry&&j.entry.code)||"")+" vào "+(saveKind==="quy-dinh"?"Quy định":"Quy trình"));})
          .catch(function(e){toast("err",(e&&e.message)||"Chưa lưu được mã lỗi");});
      });
    var n=$("f_errNote");if(n&&editing)n.value=editing.note||"";
  };
  window.openErrorCodeDelete=function(code){
    if(!canEditLocal()){toast("err","Chỉ Admin/HCNS được xóa mã lỗi");return;}
    var c=findCode(code);if(!c)return;
    var body='<div class="vt499-delete"><div class="vt499-delete-title">'
      +esc(c.code+" · "+c.name)+'</div>'
      +fieldHTML(["errReason","Lý do xóa","textarea","","Bắt buộc nhập lý do, mã không tái sử dụng",1])+'</div>';
    openModal("Xóa mã lỗi "+c.code,
      "Mã rời danh sách chọn mới, lịch sử phạt cũ giữ nguyên.",
      body,"Xóa mã lỗi",function(){
        var r=$("f_errReason");
        var reason=r?r.value.trim():"";
        if(!reason){toast("err","Chưa nhập lý do xóa");return;}
        window.vitotApiFetch("/api/legacy/procedures/error-code/delete",
          {code:c.code,reason:reason})
          .then(function(){closeModal();cache=null;load(true);
            toast("ok","Đã xóa mã lỗi "+c.code+", giữ vết đối soát");})
          .catch(function(e){toast("err",(e&&e.message)||"Chưa xóa được mã lỗi");});
      });
  };
  /* Nút Tải lại + arg id cho sửa/xóa đi qua handleAct cũ:
     rules-add arg=kind, rules-edit/del arg=id (0140 truyền nguyên arg). */
  if(typeof handleAct==="function"&&!window.__vt499Act){
    window.__vt499Act=true;
    var origAct=handleAct;
    handleAct=function(kind,arg,label,el){
      if(kind==="rules-reload"){cache=null;load(true);renderPreservingScroll();return;}
      if(kind==="rules-add"){window.openRuleForm(arg);return;}
      if(kind==="rules-edit"){window.openRuleForm(arg);return;}
      if(kind==="rules-del"){window.openRuleDelete(arg);return;}
      if(kind==="error-code-add"){window.openErrorCodeForm("",arg);return;}
      if(kind==="error-code-edit"){window.openErrorCodeForm(arg);return;}
      if(kind==="error-code-del"){window.openErrorCodeDelete(arg);return;}
      return origAct(kind,arg,label,el);
    };
    window.handleAct=handleAct;
  }
})();
