"use strict";
/* ============================================================
   02 · VAI TRÒ & PHÂN QUYỀN — HOẠT ĐỘNG THẬT, TÙY CHỈNH ĐƯỢC
   (June chốt 01/01/2027)
   - Ma trận chức năng thật từ /api/legacy/permissions:
     Xem/Tạo/Sửa/Xóa/Duyệt/Xuất + phạm vi dữ liệu.
   - Áp cho một bộ phận (chuẩn bộ phận) hoặc một người
     (ngoại lệ cá nhân thắng chuẩn). Mặc định cũ giữ nguyên
     tới khi Admin bấm Lưu ma trận; không chạm luồng vận hành.
   - Mẫu Admin/Ban lãnh đạo khóa; Quản lí/Nhân viên/Giám sát
     là mẫu áp vào đối tượng đang chọn rồi Admin lưu.
   - Cấu hình hệ thống chỉ Admin; server chặn cấp ra ngoài.
   - Lưu có lịch sử + khôi phục bản trước; nhật ký phía server.
   - Khối điều chỉnh mức quyền cũ đã bỏ 01/01/2027 cho gọn;
     dữ liệu mức Quản lí/Nhân viên hiện có vẫn giữ hiệu lực
     cho duyệt việc theo bộ phận, ma trận là nơi chỉnh quyền.
   ============================================================ */
(function(){
  if(window.__vitotPerm02Installed)return;
  window.__vitotPerm02Installed=true;
  var selectedTemplate="manager";
  var targetType="dept";
  var selectedDept="";
  var selectedStaffId="";
  var previewStaffId="";
  var data=null,loading=false,loadError="",saving=false,rollbackArm=false;
  var draft={}; /* key: dept:<boPhan>|<feature> / person:<id>|<feature> */

  var TEMPLATES=[
    {id:"admin",name:"Admin",sub:"Toàn quyền hệ thống",state:"Khóa · Chỉ Admin",tone:"blue",locked:true},
    {id:"director",name:"Ban lãnh đạo",sub:"Xem toàn hệ thống",state:"Khóa · Cấu hình chỉ Admin",tone:"green",locked:true},
    {id:"manager",name:"Quản lí bộ phận",sub:"Duyệt, xuất trong bộ phận",state:"Áp dụng được",tone:"green"},
    {id:"staff",name:"Nhân viên",sub:"Việc được giao trong bộ phận",state:"Áp dụng được",tone:"grey"},
    {id:"supervisor",name:"Giám sát độc lập",sub:"Chỉ xem, báo cáo ngoại lệ",state:"Áp dụng được",tone:"amber"}
  ];
  var ACTIONS=[["view","Xem"],["create","Tạo"],["edit","Sửa"],
    ["delete","Xóa"],["approve","Duyệt"],["export","Xuất"]];
  var SCOPES=[["own","Việc của mình"],["dept","Bộ phận mình"],["all","Toàn hệ thống"]];

  function staff(){return data&&Array.isArray(data.staff)?data.staff:[];}
  function departments(){
    var list=data&&Array.isArray(data.departments)?data.departments:[];
    return list.filter(function(x){return x!=="Admin"&&!/giám đốc/i.test(x);});
  }
  function ensureSelection(){
    var depts=departments();
    if(!selectedDept||depts.indexOf(selectedDept)<0)
      selectedDept=depts.indexOf("Sale")>=0?"Sale":(depts[0]||"");
    var people=staff();
    if(!selectedStaffId||!people.some(function(p){return p.id===selectedStaffId;}))
      selectedStaffId=people.length?people[0].id:"";
    if(!previewStaffId||!people.some(function(p){return p.id===previewStaffId;}))
      previewStaffId=selectedStaffId;
  }
  function targetKey(){
    return targetType==="person"?"person:"+selectedStaffId:"dept:"+selectedDept;
  }
  function targetLabel(){
    if(targetType==="person"){
      var p=staff().filter(function(x){return x.id===selectedStaffId;})[0];
      return p?p.name+" · "+p.boPhan:"Chưa chọn người";
    }
    return "Bộ phận "+selectedDept;
  }
  function baseValue(feature){
    var row=null;
    if(data){
      if(targetType==="person")
        row=data.effective&&data.effective[selectedStaffId]
          ?data.effective[selectedStaffId][feature]:null;
      else
        row=data.deptStandard&&data.deptStandard[selectedDept]
          ?data.deptStandard[selectedDept][feature]:null;
    }
    var a=row&&row.actions?row.actions:{};
    return {
      actions:{
        view:a.view!==undefined?!!a.view:!!(row&&row.view),
        create:a.create!==undefined?!!a.create:!!(row&&row.act),
        edit:a.edit!==undefined?!!a.edit:!!(row&&row.act),
        delete:a.delete!==undefined?!!a.delete:!!(row&&row.act),
        approve:a.approve!==undefined?!!a.approve:!!(row&&row.act),
        export:a.export!==undefined?!!a.export:!!(row&&row.act)
      },
      scope:(row&&row.scope)||a.scope||"dept"
    };
  }
  function valueOf(feature){
    var d=draft[targetKey()+"|"+feature];
    return d?JSON.parse(JSON.stringify(d)):baseValue(feature);
  }
  function dirtyFeatures(){
    var prefix=targetKey()+"|";
    return Object.keys(draft).filter(function(k){
      return k.indexOf(prefix)===0;
    }).map(function(k){return k.slice(prefix.length);});
  }
  function isConfigFeature(key){
    return key.indexOf("settings-")===0&&key!=="settings-khocat";
  }
  function load(){
    if(loading||data||typeof window.vitotApiFetch!=="function")return;
    loading=true;loadError="";
    window.vitotApiFetch("/api/legacy/permissions").then(function(j){
      data=j;loading=false;ensureSelection();
      if(typeof renderScreen==="function")renderScreen({preserve:true});
    }).catch(function(e){
      loading=false;loadError=e&&e.message?e.message:String(e);
      if(typeof renderScreen==="function")renderScreen({preserve:true});
    });
  }
  function templateCount(id){
    if(id==="admin"||id==="director")return 1;
    var levels={};
    try{levels=settingsDraft().permLevels||{};}catch(e){}
    if(id==="supervisor")
      return Object.keys(levels).filter(function(k){
        return levels[k]==="Giám sát độc lập";}).length;
    var want=id==="manager"?"Quản lí bộ phận":"Nhân viên";
    return (Array.isArray(state.staffList)?state.staffList:[])
      .filter(function(p){
        try{return permLevelOf(levels,p)===want;}catch(e){return false;}
      }).length;
  }
  function templatesHTML(){
    return '<aside class="vt-perm-col vt-perm-templates set-item" '
      +'data-search="mẫu quyền admin ban lãnh đạo quản lí nhân viên giám sát độc lập">'
      +'<div class="vt-perm-col-head"><b>Mẫu quyền</b>'
      +'<span>Áp mẫu rồi bấm Lưu</span></div>'
      +TEMPLATES.map(function(t){
        var active=t.id===selectedTemplate;
        return '<button type="button" class="vt-perm-template'
          +(active?" active":"")+'" data-vt-perm-template="'+t.id+'" '
          +'aria-pressed="'+(active?"true":"false")+'">'
          +'<span class="vt-perm-template-top"><b>'+esc(t.name)+'</b>'
          +pill(templateCount(t.id)+" người",t.tone)+'</span>'
          +'<span class="vt-perm-template-sub">'+esc(t.sub)+'</span>'
          +'<span class="vt-perm-template-state'+(t.locked?" locked":"")+'">'
          +esc(t.state)+'</span></button>';
      }).join("")
      +'<div class="vt-perm-target">'
      +'<b>Áp dụng cho</b>'
      +'<div class="vt-perm-segment" role="group" aria-label="Đối tượng phân quyền">'
      +'<button type="button" data-vt-perm-target="dept" class="'
      +(targetType==="dept"?"active":"")+'">Bộ phận</button>'
      +'<button type="button" data-vt-perm-target="person" class="'
      +(targetType==="person"?"active":"")+'">Một người</button></div>'
      +(targetType==="dept"
        ?'<select data-vt-perm-dept aria-label="Chọn bộ phận">'
          +departments().map(function(d){
            return '<option value="'+esc(d)+'"'
              +(d===selectedDept?" selected":"")+'>'+esc(d)+'</option>';
          }).join("")+'</select>'
        :'<select data-vt-perm-staff aria-label="Chọn nhân viên">'
          +staff().map(function(p){
            return '<option value="'+esc(p.id)+'"'
              +(p.id===selectedStaffId?" selected":"")+'>'
              +esc(p.name)+" · "+esc(p.boPhan)+'</option>';
          }).join("")+'</select>')
      +'<button type="button" class="vt-perm-btn" data-vt-perm-apply-template>Áp mẫu đang chọn</button>'
      +'</div>'
      +'<p class="vt-perm-note"><b>Cấu hình hệ thống chỉ Admin.</b> '
      +'Admin và Ban lãnh đạo khóa chuẩn; mẫu còn lại chỉ đổi nháp, '
      +'bấm Lưu ma trận mới có hiệu lực.</p>'
      +'</aside>';
  }
  function matrixHTML(){
    if(loading&&!data)
      return '<section class="vt-perm-col vt-perm-matrix set-item">'
        +'<div class="vt-perm-col-head"><b>Ma trận quyền</b>'
        +'<span>Đang tải quyền thật…</span></div></section>';
    if(loadError&&!data)
      return '<section class="vt-perm-col vt-perm-matrix set-item">'
        +'<div class="vt-perm-col-head"><b>Ma trận quyền</b>'
        +'<span>Chưa tải được</span></div>'
        +'<p class="vt-perm-note">'+esc(loadError)+'</p>'
        +'<button type="button" class="vt-perm-btn" data-vt-perm-retry>Tải lại</button></section>';
    var features=data&&Array.isArray(data.features)?data.features:[];
    var dirty=dirtyFeatures();
    var lastGroup="";
    var rows=features.map(function(f){
      var v=valueOf(f.key),locked=isConfigFeature(f.key);
      var group=f.group&&f.group!==lastGroup
        ?'<tr class="vt-perm-group"><th colspan="8">'+esc(f.group)+'</th></tr>':"";
      lastGroup=f.group||lastGroup;
      return group+'<tr'+(dirty.indexOf(f.key)>=0?' class="vt-perm-dirty"':"")+'>'
        +'<th scope="row">'+esc(f.label)
        +(locked?' <small>· chỉ Admin</small>':"")+'</th>'
        +ACTIONS.map(function(a){
          var on=locked?false:!!v.actions[a[0]];
          return '<td><input type="checkbox" data-vt-perm-action '
            +'data-feature="'+esc(f.key)+'" data-action="'+a[0]+'" '
            +'aria-label="'+esc(a[1]+" "+f.label)+'"'
            +(on?" checked":"")+(locked?" disabled":"")+'></td>';
        }).join("")
        +'<td><select data-vt-perm-scope data-feature="'+esc(f.key)+'" '
        +'aria-label="Phạm vi '+esc(f.label)+'"'+(locked?" disabled":"")+'>'
        +SCOPES.map(function(s){
          return '<option value="'+s[0]+'"'
            +(v.scope===s[0]?" selected":"")+'>'+s[1]+'</option>';
        }).join("")+'</select></td></tr>';
    }).join("");
    return '<section class="vt-perm-col vt-perm-matrix set-item" '
      +'data-search="ma trận quyền xem tạo sửa xóa duyệt xuất phạm vi">'
      +'<div class="vt-perm-col-head"><b>Ma trận quyền · '+esc(targetLabel())+'</b>'
      +'<span data-vt-perm-dirty-label>'
      +(dirty.length?dirty.length+" chức năng chưa lưu":"Đã đồng bộ quyền thật")
      +'</span></div>'
      +'<div class="vt-perm-table-wrap"><table class="vt-perm-table">'
      +'<thead><tr><th>Chức năng</th>'
      +ACTIONS.map(function(a){return '<th>'+a[1]+'</th>';}).join("")
      +'<th>Phạm vi</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
      +'<div class="vt-perm-actions">'
      +'<button type="button" class="vt-perm-btn primary" data-vt-perm-save '
      +(dirty.length&&!saving?"":"disabled")+'>'
      +(saving?"Đang lưu…":"Lưu ma trận")+'</button>'
      +'<button type="button" class="vt-perm-btn" data-vt-perm-discard '
      +(dirty.length?"":"disabled")+'>Bỏ thay đổi</button>'
      +(targetType==="person"
        ?'<button type="button" class="vt-perm-btn" data-vt-perm-reset-person>Về chuẩn bộ phận</button>':"")
      +'<button type="button" class="vt-perm-btn danger" data-vt-perm-rollback '
      +((data&&data.history&&data.history.length)?"":"disabled")+'>'
      +(rollbackArm?"Bấm lại để khôi phục bản trước":"Khôi phục bản trước")+'</button>'
      +'</div>'
      +'<p class="vt-perm-note">Gạt công tắc chỉ sửa nháp. '
      +'Lưu xong quyền áp ngay cho đối tượng đã chọn; '
      +'mọi lượt lưu đều có lịch sử khôi phục và nhật ký. '
      +'Phạm vi dữ liệu đi kèm từng chức năng.</p>'
      +'</section>';
  }
  function sideHTML(){
    var diff=data&&Array.isArray(data.exceptions)?data.exceptions:[];
    var p=staff().filter(function(x){return x.id===previewStaffId;})[0]
      ||staff()[0]||null;
    var preview="";
    if(p){
      var eff=data&&data.effective?data.effective[p.id]||{}:{};
      var view=0,act=0;
      Object.keys(eff).forEach(function(k){
        if(eff[k].view)view++; if(eff[k].act)act++;
      });
      var isDiff=diff.some(function(x){return x.staffId===p.id;});
      preview='<label class="vt-perm-preview-label">Xem thử theo người'
        +'<select data-vt-perm-person aria-label="Xem thử quyền theo người">'
        +staff().map(function(x){
          return '<option value="'+esc(x.id)+'"'
            +(x.id===p.id?" selected":"")+'>'+esc(x.name)
            +' · '+esc(x.boPhan)+'</option>';
        }).join("")+'</select></label>'
        +'<div class="vt-perm-preview-card"><b>'+esc(p.name)+'</b>'
        +'<span>'+esc(p.boPhan)+(p.role?" · "+esc(p.role):"")+'</span>'
        +'<dl><div><dt>Chức năng được xem</dt><dd>'+view+'</dd></div>'
        +'<div><dt>Chức năng thao tác</dt><dd>'+act+'</dd></div>'
        +'<div><dt>Cấu hình hệ thống</dt><dd>Khóa · chỉ Admin</dd></div></dl>'
        +(isDiff?pill("Khác chuẩn","amber"):pill("Đúng chuẩn","green"))
        +'</div>';
    }
    var history=data&&Array.isArray(data.history)?data.history:[];
    return '<aside class="vt-perm-col vt-perm-side set-item" '
      +'data-search="ngoại lệ khác chuẩn xem thử quyền từng người lịch sử khôi phục">'
      +'<div class="vt-perm-col-head"><b>Ngoại lệ & xem thử</b>'
      +'<span>'+diff.length+' người khác chuẩn</span></div>'
      +'<div class="vt-perm-exceptions">'
      +(diff.length?diff.map(function(x){
          return '<div class="vt-perm-exception"><b>'+esc(x.name)+'</b>'
            +'<span>'+esc(x.boPhan)+' · '+(x.diffs?x.diffs.length:0)
            +' điểm khác chuẩn</span></div>';
        }).join("")
        :'<p class="vt-perm-note">Mọi người đang đúng chuẩn bộ phận.</p>')
      +'</div>'+preview
      +'<p class="vt-perm-note">Lịch sử khôi phục: '
      +(history.length?esc(history[0].label||"Bản trước")+" · "
        +esc(String(history[0].at||"").slice(0,16).replace("T"," "))
        :"chưa có bản trước")
      +'. Xem thử không đăng nhập thay người khác.</p>'
      +'</aside>';
  }
  function panelHTML(){
    ensureSelection();load();
    return '<div class="vt-perm02">'
      +'<div class="vt-perm02-banner set-item" '
      +'data-search="vai trò phân quyền chỉ admin cấu hình hệ thống">'
      +'<b>02 · Vai trò & phân quyền</b>'
      +'<span>Hoạt động thật: chọn bộ phận hoặc một người, '
      +'tùy chỉnh ma trận rồi Lưu. Mặc định hiện tại giữ nguyên '
      +'tới khi Admin lưu thay đổi.</span>'
      +pill("Cấu hình chỉ Admin","blue")+'</div>'
      +'<div class="vt-perm02-grid">'
      +templatesHTML()+matrixHTML()+sideHTML()
      +'</div></div>';
  }
  function refresh(){
    if(typeof renderScreen==="function")renderScreen({preserve:true});
  }
  function setDraft(feature,value){
    draft[targetKey()+"|"+feature]=JSON.parse(JSON.stringify(value));
    var label=document.querySelector("[data-vt-perm-dirty-label]");
    if(label)label.textContent=dirtyFeatures().length+" chức năng chưa lưu";
    var save=document.querySelector("[data-vt-perm-save]");
    if(save)save.disabled=false;
    var discard=document.querySelector("[data-vt-perm-discard]");
    if(discard)discard.disabled=false;
  }
  function applyTemplate(){
    var t=TEMPLATES.filter(function(x){return x.id===selectedTemplate;})[0];
    if(!t||t.locked){
      if(typeof toast==="function")
        toast("info","Mẫu "+(t?t.name:"")+" khóa chuẩn, không áp cho bộ phận/người khác.");
      return;
    }
    if(!data)return;
    data.features.forEach(function(f){
      if(isConfigFeature(f.key))return;
      var v=valueOf(f.key),has=v.actions.view||v.actions.create||v.actions.edit;
      if(t.id==="supervisor"){
        v.actions={view:true,create:false,edit:false,delete:false,
          approve:false,export:false};
        v.scope="all";
      }else if(t.id==="manager"){
        if(has)v.actions={view:true,create:true,edit:true,
          delete:v.actions.delete,approve:true,export:true};
        v.scope="dept";
      }else if(t.id==="staff"){
        if(has)v.actions={view:true,create:true,edit:true,
          delete:false,approve:false,export:v.actions.export};
        v.scope="own";
      }
      draft[targetKey()+"|"+f.key]=v;
    });
    if(typeof toast==="function")
      toast("info","Đã áp mẫu "+t.name+" vào nháp · bấm Lưu ma trận để có hiệu lực.");
    refresh();
  }
  function post(body,okText,onOk){
    if(saving)return;
    saving=true;refresh();
    window.vitotApiFetch("/api/legacy/permissions",body).then(function(j){
      saving=false;rollbackArm=false;
      if(data){
        ["grants","deptGrants","deptStandard","exceptions","effective","history"]
          .forEach(function(k){if(j[k]!==undefined)data[k]=j[k];});
      }
      if(onOk)onOk();
      if(typeof toast==="function")toast("ok",okText);
      refresh();
    }).catch(function(e){
      saving=false;
      if(typeof toast==="function")
        toast("err","Chưa lưu được phân quyền: "+(e&&e.message?e.message:e));
      refresh();
    });
  }
  function saveMatrix(){
    var features=dirtyFeatures();
    if(!features.length)return;
    var changes=features.map(function(feature){
      var v=valueOf(feature);
      return {feature:feature,actions:v.actions,scope:v.scope};
    });
    var prefix=targetKey()+"|";
    post({scope:"matrix",targetType:targetType,boPhan:selectedDept,
      staffId:selectedStaffId,changes:changes},
      "Đã lưu ma trận quyền cho "+targetLabel(),function(){
        Object.keys(draft).forEach(function(k){
          if(k.indexOf(prefix)===0)delete draft[k];});
      });
  }

  var originalSettingsGroup=CUSTOM.settingsGroup;
  if(typeof originalSettingsGroup==="function"){
    CUSTOM.settingsGroup=function(sc){
      var html=originalSettingsGroup(sc);
      if(!sc||sc.setGroup!=="phan-quyen")return html;
      try{if(typeof isDirector==="function"&&isDirector())return html;}
      catch(e){}
      try{
        var doc=new DOMParser().parseFromString(
          "<div>"+html+"</div>","text/html");
        var panel=doc.querySelector("#set-phan-quyen");
        var body=panel&&panel.querySelector(".set-body");
        if(!panel||!body)return html;
        body.innerHTML=panelHTML();
        /* Bỏ thanh Lưu/Hoàn tác + badge của khối mức quyền cũ:
           ma trận có nút Lưu/Khôi phục riêng, tránh hai đường lưu. */
        var foot=panel.querySelector(".set-foot");
        if(foot)foot.remove();
        panel.querySelectorAll(".set-head .pill,.set-head [data-set-dirty]")
          .forEach(function(el){el.remove();});
        var title=panel.querySelector(".set-head h3");
        if(title)title.textContent="Vai trò & phân quyền";
        var sum=panel.querySelector(".set-head .set-sum");
        if(sum)sum.textContent="Ma trận thật Xem/Tạo/Sửa/Xóa/Duyệt/Xuất + phạm vi · lưu/khôi phục";
        return doc.body.firstElementChild.innerHTML;
      }catch(e){return html;}
    };
  }

  document.addEventListener("click",function(e){
    var el=e.target&&e.target.closest?e.target:null;
    if(!el)return;
    var btn=el.closest("[data-vt-perm-template]");
    if(btn){selectedTemplate=btn.getAttribute("data-vt-perm-template")||"manager";refresh();return;}
    btn=el.closest("[data-vt-perm-target]");
    if(btn){targetType=btn.getAttribute("data-vt-perm-target")||"dept";rollbackArm=false;refresh();return;}
    if(el.closest("[data-vt-perm-apply-template]")){applyTemplate();return;}
    if(el.closest("[data-vt-perm-retry]")){data=null;loadError="";load();refresh();return;}
    if(el.closest("[data-vt-perm-save]")){saveMatrix();return;}
    if(el.closest("[data-vt-perm-discard]")){
      var prefix=targetKey()+"|";
      Object.keys(draft).forEach(function(k){
        if(k.indexOf(prefix)===0)delete draft[k];});
      refresh();return;
    }
    if(el.closest("[data-vt-perm-reset-person]")){
      post({scope:"reset-staff",staffId:selectedStaffId},
        "Đã đưa "+targetLabel()+" về chuẩn bộ phận");
      return;
    }
    if(el.closest("[data-vt-perm-rollback]")){
      if(!rollbackArm){rollbackArm=true;refresh();return;}
      draft={};
      post({scope:"rollback"},"Đã khôi phục bản phân quyền trước");
    }
  });
  document.addEventListener("change",function(e){
    var el=e.target&&e.target.closest?e.target:null;
    if(!el)return;
    var sel=el.closest("[data-vt-perm-dept]");
    if(sel){selectedDept=sel.value;rollbackArm=false;refresh();return;}
    sel=el.closest("[data-vt-perm-staff]");
    if(sel){selectedStaffId=sel.value;previewStaffId=sel.value;rollbackArm=false;refresh();return;}
    sel=el.closest("[data-vt-perm-person]");
    if(sel){previewStaffId=sel.value;refresh();return;}
    var box=el.closest("[data-vt-perm-action]");
    if(box){
      var feature=box.getAttribute("data-feature");
      var action=box.getAttribute("data-action");
      var v=valueOf(feature);
      v.actions[action]=!!box.checked;
      if(action==="view"&&!box.checked){
        ["create","edit","delete","approve","export"]
          .forEach(function(k){v.actions[k]=false;});
        refresh();
      }else if(action!=="view"&&box.checked&&!v.actions.view){
        v.actions.view=true;refresh();
      }
      setDraft(feature,v);
      return;
    }
    sel=el.closest("[data-vt-perm-scope]");
    if(sel){
      var f=sel.getAttribute("data-feature"),val=valueOf(f);
      val.scope=sel.value;setDraft(f,val);
    }
  });
})();
