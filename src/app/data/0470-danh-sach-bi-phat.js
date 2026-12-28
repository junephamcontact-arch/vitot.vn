"use strict";
/* June 28/12/2026: danh sách bị phạt hiển thị rõ trong
   HCNS > Lương·Thưởng·Phạt > Lỗi & phạt, thêm/sửa/xóa bản ghi.
   Nguồn thật duy nhất: sale_errors qua /api/legacy/sale?part=errors
   + POST sale/error, sale/error-edit (backend kiểm quyền
   Admin/HCNS/Giám đốc/Giám sát). Catalog/mức phạt giữ nguyên
   danh mục hiện có trên màn. */
(function(){
  if(window.__vtPenaltyList281226)return;
  window.__vtPenaltyList281226=true;
  var records=null,loading=false,loadedAt=0,loadErr="";
  var monthFilter="",query="",cache={};
  function todayIso(){
    try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
    catch(e){var d=new Date();return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function deptKeyOf(r){
    var d=String(r.dept||"");
    if(d==="Giao hàng"||d==="Ship")return "ship";
    var k=errDeptKeyFromLabel(d);
    if(ERR_DEPTS.some(function(x){return x[0]===k&&x[1]===d;}))return k;
    return errDeptOfCode(r.code)||k||"sale";
  }
  function dmy(iso){
    var m=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m?m[3]+"/"+m[2]+"/"+m[1]:(iso||"—");
  }
  function norm(list){
    return (Array.isArray(list)?list:[]).map(function(r){
      return {id:String(r.id||""),name:r.name||"",dept:r.dept||"",
        deptKey:deptKeyOf(r),code:r.code||"",date:String(r.date||"").slice(0,10),
        reason:r.reason||"",checker:r.checker||"",fine:Number(r.fine)||0,
        paid:!!r.paid,at:r.at||""};
    }).sort(function(a,b){
      return (b.date+"|"+b.at).localeCompare(a.date+"|"+a.at);
    });
  }
  function syncLocal(){
    if(!records)return;
    (state.salePeople||[]).forEach(function(p){p.errors=[];});
    state.khoErrors={};state.vandonErrors={};state.shipErrors={};
    records.forEach(function(r){
      var e={id:r.id,code:r.code,fine:r.fine,paid:r.paid,
        by:r.checker||"—",time:dmy(r.date),date:r.date,note:r.reason};
      if(r.deptKey==="sale"){
        var p=(state.salePeople||[]).filter(function(x){
          return x.name===r.name;})[0];
        if(p)p.errors.push(e);
      }else{
        var store=errStoreOf(r.deptKey);
        if(store){if(!store[r.name])store[r.name]=[];store[r.name].push(e);}
      }
    });
  }
  function setRecords(list){records=norm(list);loadedAt=Date.now();loadErr="";syncLocal();
    cache[monthFilter||"all"]={at:loadedAt,rows:records};}
  function mergeRecord(j){
    if(j&&j.deletedId){records=(records||[]).filter(function(r){return r.id!==String(j.deletedId);});}
    else if(j&&j.record){var n=norm([j.record])[0];
      records=(records||[]).filter(function(r){return r.id!==n.id;});
      if(!monthFilter||n.date.slice(0,7)===monthFilter)records.push(n);
      records=norm(records);}
    else if(j&&j.sale_errors){setRecords(j.sale_errors);return;}
    loadedAt=Date.now();cache[monthFilter||"all"]={at:loadedAt,rows:records};syncLocal();}
  function load(force){
    if(loading||!window.vitotApiFetch)return;
    if(!monthFilter)monthFilter=todayIso().slice(0,7);
    var hit=cache[monthFilter];
    if(!force&&hit&&Date.now()-hit.at<300000){records=hit.rows;loadedAt=hit.at;syncLocal();return;}
    loading=true;
    window.vitotApiFetch("/api/legacy/sale?part=errors&month="+encodeURIComponent(monthFilter)).then(function(j){
      loading=false;setRecords(j&&j.errors);
      if(typeof renderScreen==="function")renderScreen({preserve:true});
    }).catch(function(e){
      loading=false;loadErr=(e&&e.message)||"Chưa tải được danh sách bị phạt";
      if(typeof renderScreen==="function")renderScreen({preserve:true});
    });
  }
  function months(){
    var seen={},out=[];
    (records||[]).forEach(function(r){
      var m=r.date.slice(0,7);
      if(m&&!seen[m]){seen[m]=1;out.push(m);}
    });
    var cur=todayIso().slice(0,7);
    for(var i=0;i<12;i++){var d=new Date(cur+"-15T00:00:00Z");
      d.setUTCMonth(d.getUTCMonth()-i);var m=d.toISOString().slice(0,7);
      if(!seen[m]){seen[m]=1;out.push(m);}}
    return out.sort().reverse();
  }
  function filtered(){
    var dept=typeof errDeptFilter!=="undefined"?errDeptFilter:"all";
    var q=query.trim().toLowerCase();
    return (records||[]).filter(function(r){
      if(dept!=="all"&&r.deptKey!==dept)return false;
      if(monthFilter&&r.date.slice(0,7)!==monthFilter)return false;
      if(q&&(r.name+" "+r.code+" "+r.reason+" "+r.checker)
        .toLowerCase().indexOf(q)<0)return false;
      return true;
    });
  }
  function listHTML(){
    var rows=filtered();
    var total=rows.reduce(function(t,r){return t+r.fine;},0);
    var unpaid=rows.reduce(function(t,r){return t+(r.paid?0:r.fine);},0);
    var tone={sale:"blue",kho:"green",vandon:"amber",ship:"red"};
    var body;
    if(records===null){
      body='<tr>'+dtNameCell("Nhân viên",loadErr||"Đang tải danh sách bị phạt…",
        loadErr?"Bấm Ghi lỗi hoặc tải lại trang để thử lại":"")
        +dtCell("Bộ phận","—","dt-center")+dtCell("Mã lỗi","—","dt-left")
        +dtCell("Ngày","—","dt-center")+dtCell("Mức phạt","—","dt-num")
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>';
    }else if(!rows.length){
      body='<tr>'+dtNameCell("Nhân viên","Chưa có nhân sự bị phạt",
        "Ghi lỗi từ danh mục bên dưới sẽ hiện tại đây")
        +dtCell("Bộ phận","—","dt-center")+dtCell("Mã lỗi","—","dt-left")
        +dtCell("Ngày","—","dt-center")+dtCell("Mức phạt","—","dt-num")
        +dtCell("Trạng thái",pill("Sạch","green"),"dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>';
    }else{
      body=rows.map(function(r){
        var info=errInfo(r.code);
        var acts='<button type="button" class="btn sm tinted" data-penalty-edit="'
          +esc(r.id)+'">Sửa</button> ';
        if(r.fine&&!r.paid)
          acts+='<button type="button" class="btn sm primary" data-penalty-pay="'
            +esc(r.id)+'">Đã nộp</button> ';
        acts+='<button type="button" class="btn sm danger-tinted" data-penalty-del="'
          +esc(r.id)+'">Xóa</button>';
        return '<tr>'+dtNameCell("Nhân viên",r.name,
            (r.checker?r.checker+" ghi":"")+(r.reason?" · "+r.reason:""))
          +dtCell("Bộ phận",pill(errDeptLabel(r.deptKey),tone[r.deptKey]||"grey"),"dt-center")
          +dtCell("Mã lỗi",'<span class="dt-code">'+esc(r.code)+'</span> '
            +esc(info[1]||""),"dt-left")
          +dtCell("Ngày",esc(dmy(r.date)),"dt-center")
          +dtCell("Mức phạt",r.fine?esc(fmtMoney(r.fine)):"Nhắc nhở","dt-rev")
          +dtCell("Trạng thái",pill(r.fine?(r.paid?"Đã nộp phạt":"Chưa nộp phạt")
            :"Nhắc nhở",r.paid||!r.fine?"green":"amber"),"dt-center")
          +dtCell("Thao tác",acts,"dt-actions")+'</tr>';
      }).join("");
    }
    var controls='<div class="filter-row" style="gap:8px;flex-wrap:wrap">'
      +'<input type="search" data-penalty-q placeholder="Tìm nhân sự, mã lỗi…" '
      +'value="'+esc(query)+'" style="min-width:200px;flex:1">'
      +'<select data-penalty-month aria-label="Lọc tháng">'
      +'<option value="">Tất cả tháng</option>'
      +months().map(function(m){
          return '<option value="'+m+'"'+(monthFilter===m?" selected":"")+'>Tháng '
            +m.slice(5)+"/"+m.slice(0,4)+'</option>';
        }).join("")
      +'</select>'
      +'<button type="button" class="btn sm primary" data-penalty-add>+ Thêm bản ghi phạt</button>'
      +'</div>';
    return dtPanel("flag","red","Danh sách bị phạt",
      pill(rows.length+" bản ghi",rows.length?"amber":"green"),
      controls+dtTable("Danh sách bị phạt",
        [["Nhân viên","dt-left"],["Bộ phận","dt-center"],["Mã lỗi","dt-left"],
         ["Ngày","dt-center"],["Mức phạt"],["Trạng thái","dt-center"],["Thao tác"]],
        body,
        rows.length?'<tr><td class="dt-name" data-label=""><b>TỔNG · '
          +rows.length+' bản ghi</b><span>'
          +(unpaid?"Chưa nộp "+esc(fmtMoney(unpaid)):"Đã nộp đủ")
          +'</span></td>'
          +dtCell("Bộ phận","—","dt-center")+dtCell("Mã lỗi","—","dt-left")
          +dtCell("Ngày","—","dt-center")
          +dtCell("Mức phạt",esc(fmtMoney(total)),"dt-rev")
          +dtCell("Trạng thái","—","dt-center")
          +dtCell("Thao tác","","dt-actions")+'</tr>':""));
  }
  if(window.CUSTOM&&typeof CUSTOM.penalty==="function"){
    var origPenalty=CUSTOM.penalty;
    CUSTOM.penalty=function(){
      load(false);
      var h=origPenalty();
      /* Bỏ panel "Lỗi đã ghi" cũ (trùng danh sách mới, chỉ sửa
         cục bộ) — giữ Danh mục mã lỗi + Chấm thái độ. */
      var oldAt=h.indexOf("Lỗi đã ghi");
      if(oldAt>=0){
        var start=h.lastIndexOf('<div class="panel">',oldAt);
        var next=h.indexOf("Chấm thái độ Sale",oldAt);
        var end=next>=0?h.lastIndexOf('<div class="panel">',next):-1;
        if(start>=0&&end>start)h=h.slice(0,start)+h.slice(end);
      }
      var at=h.indexOf('<div class="filter-row"');
      if(at<0)return listHTML()+h;
      return h.slice(0,at)+listHTML()+h.slice(at);
    };
  }
  function options(list,sel){
    return list.map(function(v){
      return '<option value="'+esc(v)+'"'+(v===sel?" selected":"")+'>'
        +esc(v)+'</option>';
    }).join("");
  }
  function formHTML(deptKey,rec,presetCode){
    var people=errPeopleOf(deptKey);
    var codes=errCatalogOf(deptKey).map(function(e){return e[0];});
    var code=rec?rec.code:(presetCode&&codes.indexOf(presetCode)>=0
      ?presetCode:codes[0]);
    var info=errInfo(code);
    return '<div class="form-grid">'
      +'<label>Bộ phận<select data-pf="dept">'
      +ERR_DEPTS.map(function(d){
          return '<option value="'+d[0]+'"'+(d[0]===deptKey?" selected":"")
            +'>'+esc(d[1])+'</option>';}).join("")
      +'</select></label>'
      +'<label>Nhân viên<select data-pf="who">'
      +options(people,rec?rec.name:people[0])+'</select></label>'
      +'<label>Mã lỗi<select data-pf="code">'
      +errCatalogOf(deptKey).map(function(e){
          return '<option value="'+e[0]+'"'+(e[0]===code?" selected":"")+'>'
            +esc(e[0]+" · "+e[1]+" · "+(e[3]?"phạt "+fmtMoney(e[3]):"nhắc nhở"))
            +'</option>';}).join("")
      +'</select></label>'
      +'<label>Ngày<input type="date" data-pf="date" value="'
      +esc(rec?rec.date:todayIso())+'"></label>'
      +'<label>Trạng thái<select data-pf="paid">'
      +'<option value="0"'+(!rec||!rec.paid?" selected":"")+'>Chưa nộp phạt</option>'
      +'<option value="1"'+(rec&&rec.paid?" selected":"")+'>Đã nộp phạt</option>'
      +'</select></label>'
      +'<label>Mô tả lỗi<textarea data-pf="note" rows="3">'
      +esc(rec?rec.reason:"")+'</textarea></label>'
      +'<p data-pf-fine>Mức phạt: <b>'
      +(info[3]?esc(fmtMoney(info[3])):"Nhắc nhở")+'</b></p></div>';
  }
  function refreshForm(modal){
    var dept=modal.querySelector('[data-pf="dept"]').value;
    var who=modal.querySelector('[data-pf="who"]');
    var code=modal.querySelector('[data-pf="code"]');
    who.innerHTML=options(errPeopleOf(dept),errPeopleOf(dept)[0]);
    code.innerHTML=errCatalogOf(dept).map(function(e){
      return '<option value="'+e[0]+'">'
        +esc(e[0]+" · "+e[1]+" · "+(e[3]?"phạt "+fmtMoney(e[3]):"nhắc nhở"))
        +'</option>';}).join("");
    var info=errInfo(code.value);
    modal.querySelector("[data-pf-fine]").innerHTML="Mức phạt: <b>"
      +(info[3]?esc(fmtMoney(info[3])):"Nhắc nhở")+"</b>";
  }
  function openForm(rec,presetCode){
    var deptKey=rec?rec.deptKey:(presetCode?errDeptOfCode(presetCode)||"sale"
      :(typeof errDeptFilter!=="undefined"&&errDeptFilter!=="all"
        ?errDeptFilter:"sale"));
    openModal(rec?"Sửa bản ghi phạt":"Thêm bản ghi phạt",
      "Mức phạt theo danh mục mã lỗi hiện có · ghi xong nhân viên nhận thông báo",
      formHTML(deptKey,rec,presetCode),
      rec?"Lưu thay đổi":"Ghi lỗi",function(){
        var modal=document.querySelector(".modal");
        var get=function(k){return modal.querySelector('[data-pf="'+k+'"]').value;};
        var code=get("code"),info=errInfo(code);
        var payload={name:get("who"),code:code,date:get("date"),
          reason:get("note"),fine:info[3]||0,paid:get("paid")==="1"};
        if(!payload.name||!payload.date){
          toast("err","Chưa chọn nhân viên hoặc ngày");return;
        }
        var req=rec
          ?window.vitotApiFetch("/api/legacy/sale/error-edit",
            Object.assign({id:rec.id,action:"update"},payload))
          :window.vitotApiFetch("/api/legacy/sale/error",payload);
        req.then(function(j){
          mergeRecord(j);
          if(rec&&payload.paid!==rec.paid){
            return window.vitotApiFetch("/api/legacy/sale/error-edit",
              {id:rec.id,action:"paid",paid:payload.paid})
              .then(function(j2){mergeRecord(j2);});
          }
        }).then(function(){
          closeModal();
          toast("ok",rec?"Đã sửa bản ghi phạt của "+payload.name
            :"Đã ghi lỗi "+code+" cho "+payload.name);
          renderScreen({preserve:true});
        }).catch(function(e){
          toast("err",(e&&e.message)||"Chưa lưu được bản ghi phạt");
        });
      });
    var modal=document.querySelector(".modal");
    if(modal){
      modal.querySelector('[data-pf="dept"]').addEventListener("change",
        function(){refreshForm(modal);});
      modal.querySelector('[data-pf="code"]').addEventListener("change",
        function(){
          var info=errInfo(this.value);
          modal.querySelector("[data-pf-fine]").innerHTML="Mức phạt: <b>"
            +(info[3]?esc(fmtMoney(info[3])):"Nhắc nhở")+"</b>";
        });
    }
  }
  function findRec(id){
    return (records||[]).filter(function(r){return r.id===String(id);})[0];
  }
  document.addEventListener("click",function(e){
    var t=e.target;
    var add=t.closest&&t.closest("[data-penalty-add]");
    var edit=t.closest&&t.closest("[data-penalty-edit]");
    var del=t.closest&&t.closest("[data-penalty-del]");
    var pay=t.closest&&t.closest("[data-penalty-pay]");
    var formBtn=t.closest&&t.closest('[data-act="form:penalty"]');
    if(add){e.preventDefault();e.stopPropagation();openForm(null,"");return;}
    if(edit){e.preventDefault();e.stopPropagation();
      var r=findRec(edit.getAttribute("data-penalty-edit"));
      if(r)openForm(r,"");return;}
    if(pay){e.preventDefault();e.stopPropagation();
      var rp=findRec(pay.getAttribute("data-penalty-pay"));if(!rp)return;
      window.vitotApiFetch("/api/legacy/sale/error-edit",
        {id:rp.id,action:"paid",paid:true}).then(function(j){
          mergeRecord(j);
          toast("ok","Đã ghi nhận "+rp.name+" nộp phạt "+fmtMoney(rp.fine));
          renderScreen({preserve:true});
        }).catch(function(err){
          toast("err",(err&&err.message)||"Chưa ghi nhận được nộp phạt");
        });return;}
    if(del){e.preventDefault();e.stopPropagation();
      var rd=findRec(del.getAttribute("data-penalty-del"));if(!rd)return;
      openModal("Xóa bản ghi phạt "+rd.code+" của "+rd.name,
        "Thao tác này cần xác nhận. Bản ghi sẽ rời danh sách bị phạt.",
        "","Xóa bản ghi",function(){
          window.vitotApiFetch("/api/legacy/sale/error-edit",
            {id:rd.id,action:"delete"}).then(function(j){
              mergeRecord(j);closeModal();
              toast("ok","Đã xóa bản ghi phạt "+rd.code+" của "+rd.name);
              renderScreen({preserve:true});
            }).catch(function(err){
              toast("err",(err&&err.message)||"Chưa xóa được bản ghi phạt");
            });
        });return;}
    if(formBtn){
      e.preventDefault();e.stopPropagation();
      openForm(null,formBtn.getAttribute("data-arg")||"");
    }
  },true);
  document.addEventListener("change",function(e){
    if(e.target.matches&&e.target.matches("[data-penalty-month]")){
      monthFilter=e.target.value||"all";
      if(monthFilter==="all"){var hit=cache.all;
        if(hit&&Date.now()-hit.at<300000){records=hit.rows;renderScreen({preserve:true});return;}
        loading=true;
        window.vitotApiFetch("/api/legacy/sale?part=errors&month=all").then(function(j){
          loading=false;monthFilter="";setRecords(j&&j.errors);monthFilter="";
          cache.all={at:Date.now(),rows:records};renderScreen({preserve:true});});
        return;}
      load(false);renderScreen({preserve:true});
    }
  },true);
  document.addEventListener("input",function(e){
    if(e.target.matches&&e.target.matches("[data-penalty-q]")){
      query=e.target.value;
      var pos=e.target.selectionStart;
      renderScreen({preserve:true});
      var input=document.querySelector("[data-penalty-q]");
      if(input){input.focus();
        try{input.setSelectionRange(pos,pos);}catch(err){}}
    }
  },true);
})();
