"use strict";
/* June duyệt 22:25 01/01/2027 — 8 điểm OT/quy định:
   OT mở liên tục chờ HCNS duyệt (máy chủ chốt quyền);
   Quy trình & Quy định một nguồn máy chủ, Admin+HCNS sửa,
   cập nhật/thông báo/xóa mềm; thẻ/modal chuyên nghiệp. */
(function(){
  if(window.__vtOtProc499)return;
  window.__vtOtProc499=true;
  var cache=null,loading=false,loadErr="",query="",kindFilter="all";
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
      .then(function(j){cache=j||{items:[]};loading=false;
        if(state.screen==="quy-trinh-quy-dinh")renderPreservingScroll();})
      .catch(function(e){loading=false;loadErr=(e&&e.message)||"Chưa tải được Quy trình & Quy định";
        if(state.screen==="quy-trinh-quy-dinh")renderPreservingScroll();});
  }
  function itemsFor(){
    var dept=viewAll()?(state.rulesDept||state.dept):state.dept;
    var items=(cache&&cache.items)||[];
    return items.filter(function(x){
      if(!(x.dept===dept||x.dept==="all"))return false;
      if(kindFilter!=="all"&&x.kind!==kindFilter)return false;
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
        +'<button type="button" class="btn tinted sm" data-act="rules-edit" data-arg="'+esc(x.id)+'">'+ic("edit","sm")+'<span class="btn-label">Sửa</span></button>'
        +'<button type="button" class="btn danger-tinted sm" data-act="rules-del" data-arg="'+esc(x.id)+'">'+ic("trash","sm")+'<span class="btn-label">Xóa</span></button></span>':"")
      +'</div>'+bodyHTML(x)
      +'<div class="vt499-meta">'+esc(fmtAt(x.updatedAt))+(x.updatedBy?' · '+esc(x.updatedBy):"")+'</div>'
      +'</article>';
  }
  function listHTML(){
    if(loading&&!cache)return '<div class="empty"><b>Đang tải Quy trình & Quy định…</b><p>Dữ liệu lấy từ máy chủ, một nguồn duy nhất.</p></div>';
    if(loadErr&&!cache)return '<div class="empty"><b>Chưa tải được</b><p>'+esc(loadErr)+'</p><button type="button" class="btn primary sm" data-act="rules-reload"><span class="btn-label">Tải lại</span></button></div>';
    var items=itemsFor();
    var proc=items.filter(function(x){return x.kind==="quy-trinh";});
    var rules=items.filter(function(x){return x.kind!=="quy-trinh";});
    function panel(title,sub,list,kind){
      return '<section class="vt499-panel"><div class="vt499-panel-head"><h3>'+esc(title)+'</h3><span>'+esc(sub)+'</span>'
        +(canEditLocal()?'<button type="button" class="btn primary sm" data-act="rules-add" data-arg="'+kind+'">'+ic("plus","sm")+'<span class="btn-label">Thêm</span></button>':"")
        +'</div>'+(list.length?list.map(cardHTML).join("")
          :'<div class="empty"><b>Chưa có mục nào</b><p>'+(canEditLocal()?"Bấm Thêm để bổ sung, lưu thẳng máy chủ.":"Admin/HCNS chưa bổ sung mục này.")+'</p></div>')
        +'</section>';
    }
    var h="";
    if(kindFilter!=="quy-dinh")h+=panel("Quy trình","Các bước làm việc theo đúng thứ tự trong ca",proc,"quy-trinh");
    if(kindFilter!=="quy-trinh")h+=panel("Quy định","Quy định khi làm việc trong bộ phận",rules,"quy-dinh");
    return h;
  }
  CUSTOM.rules=function(){
    load(false);
    var dept=viewAll()?(state.rulesDept||state.dept):state.dept;
    var h='<div class="vt499-tools">';
    if(viewAll()){
      h+='<div class="filter-row vt499-depts" role="group" aria-label="Chọn bộ phận">'
        +Object.keys(DEPTS).filter(function(k){return k!=="giamdoc";}).map(function(k){
          return '<button type="button" class="fchip" data-rules-dept="'+k+'" aria-pressed="'+(dept===k)+'">'+esc(DEPTS[k].name)+'</button>';
        }).join("")+'</div>';
    }
    h+='<div class="vt499-searchrow">'
      +'<label class="vt499-search">'+ic("search","sm")+'<input id="vt499Query" type="search" placeholder="Tìm quy trình, quy định…" value="'+esc(query)+'" autocomplete="off"></label>'
      +'<div class="filter-row" role="group" aria-label="Lọc loại">'
      +[["all","Tất cả"],["quy-trinh","Quy trình"],["quy-dinh","Quy định"]].map(function(f){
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
      return origAct(kind,arg,label,el);
    };
    window.handleAct=handleAct;
  }
})();
