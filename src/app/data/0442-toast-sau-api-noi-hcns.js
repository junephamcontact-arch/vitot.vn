"use strict";
/* v2.201226.35: toast thành công của form/act chỉ hiện sau khi
   API ghi bền xong; nối client contract/payroll/proposal/
   improvement-delete vào workflow máy chủ. Không đổi giao diện:
   dùng đúng modal/nút/component sẵn có. */
(function(){
  if(window.__vtToastGate35)return;
  window.__vtToastGate35=true;
  var gate=null;
  function isOkToast(args){
    return args[0]==="ok"||args[1]==="ok"
      ||args[0]==="success"||args[1]==="success";
  }
  function isErrToast(args){
    return args[0]==="err"||args[1]==="err"
      ||args[0]==="error"||args[1]==="error";
  }
  if(typeof toast==="function"){
    var origToast=toast;
    toast=function(){
      var args=Array.prototype.slice.call(arguments);
      if(gate&&isOkToast(args)){gate.held.push(args);return;}
      if(gate&&isErrToast(args))gate.failed=true;
      return origToast.apply(null,args);
    };
    window.toast=toast;
  }
  /* Mọi POST trong lúc gate mở đều là một phần của thao tác:
     toast ok chỉ flush khi tất cả xong và không lỗi. */
  if(typeof window.vitotApiFetch==="function"){
    var origFetch=window.vitotApiFetch;
    window.vitotApiFetch=function(url,body){
      var p=origFetch(url,body);
      if(gate&&body&&p&&typeof p.then==="function")
        gate.promises.push(p);
      return p;
    };
  }
  function beginGate(){
    if(gate)return gate;
    gate={held:[],promises:[],failed:false};
    return gate;
  }
  function settleGate(g){
    if(!g||g.settled)return;
    g.settled=true;
    var held=g.held.slice();
    var finish=function(results){
      var bad=g.failed||results.some(function(r){
        return r.status==="rejected";});
      if(gate===g)gate=null;
      if(bad)return; /* bỏ toast ok, toast lỗi đã hiện */
      held.forEach(function(args){
        if(typeof toast==="function"){
          var keep=gate;gate=null;
          toast.apply(null,args);gate=keep;
        }
      });
    };
    if(!g.promises.length){
      /* Không có API nào khởi động đồng bộ: thao tác cục bộ
         thuần, hiện toast như cũ sau một nhịp ngắn để API
         khởi động muộn (setTimeout) kịp đăng kí. */
      setTimeout(function(){
        if(g.promises.length)
          Promise.allSettled(g.promises).then(finish);
        else finish([]);
      },350);
      return;
    }
    Promise.allSettled(g.promises).then(finish);
  }
  function api(body){
    return window.vitotApiFetch("/api/workflow",body);
  }
  function personByName(name){
    return (state.ktRoster||[]).filter(function(p){
      return p.name===name;})[0]||null;
  }
  function periodOf(text,row){
    var m=String(text||"").match(/(\d{2})\/(\d{4})/);
    if(m)return m[2]+"-"+m[1];
    if(row&&/^\d{4}-\d{2}$/.test(String(row.period||"")))
      return row.period;
    var kp=state.ktPayroll||{};
    m=String(kp.period||"").match(/(\d{2})\/(\d{4})/);
    return m?m[2]+"-"+m[1]:"2026-12";
  }
  function formWiring(title,before){
    var m;
    if((m=title.match(/^(?:Sửa hợp đồng|Cập nhật hồ sơ|Gia hạn hợp đồng) · (.+)$/))){
      var p=personByName(m[1].trim());
      if(!p||JSON.stringify(p)===before.person)return;
      var body={action:"contract-upsert",name:p.name,
        dept:p.dept||"",role:p.role||"",
        contractType:p.contractType||"",doc:p.doc||""};
      if(p.contractEnd&&p.contractEnd!=="—")
        body.contractEnd=p.contractEnd;
      if(p.docDue)body.docDue=p.docDue;
      var base=typeof wcBaseSalary==="function"
        ?wcBaseSalary(p):p.baseSalary;
      if(base)body.baseSalary=Number(base)||0;
      if(p.joined)body.startDate=p.joined;
      api(body).catch(function(e){
        toast("err","Chưa lưu được hợp đồng: "+(e.message||e));});
      return;
    }
    if((m=title.match(/^Sửa lương · (.+)$/))){
      var row=(state.ktSalary||[]).filter(function(x){
        return x.name===m[1].trim();})[0];
      if(!row||JSON.stringify(row)===before.salary)return;
      var total=null;
      try{total=typeof payCalc==="function"
        ?payCalc(row).total:null;}catch(e){}
      var pb={action:"payroll-upsert",name:row.name,
        dept:row.dept||"",role:row.role||"",
        period:periodOf("",row),
        lunchH:Number(row.lunchH)||0,kpi:Number(row.kpi)||0,
        mgr:Number(row.mgr)||0,allow:Number(row.allow)||0,
        advance:Number(row.advance)||0,
        bhxh:Number(row.bhxh)||0};
      if(total!=null)pb.total=total;
      api(pb).catch(function(e){
        toast("err","Chưa lưu được lương: "+(e.message||e));});
      return;
    }
    if((m=title.match(/^Chốt lương kỳ (\d{2}\/\d{4})$/))){
      if(!(state.ktPayroll&&state.ktPayroll.locked)
          ||before.locked)return;
      api({action:"payroll-close",period:periodOf(m[1]),
        confirm:true}).catch(function(e){
        toast("err","Chưa chốt được kỳ lương: "+(e.message||e));});
      return;
    }
    if((m=title.match(/^Mở lại lương kỳ (\d{2}\/\d{4})$/))){
      if(!before.locked
          ||(state.ktPayroll&&state.ktPayroll.locked))return;
      api({action:"payroll-close",period:periodOf(m[1]),
        reopen:true,
        reason:(state.ktPayroll&&state.ktPayroll.reopenReason)
          ||before.reason||""}).catch(function(e){
        toast("err","Chưa mở lại được kỳ lương: "
          +(e.message||e));});
      return;
    }
    if(title==="Tạo đề xuất"){
      if((state.proposals||[]).length<=before.proposals)return;
      var pr=state.proposals[0];
      if(!pr)return;
      if(!/-\w{6,}$/.test(String(pr.id||"")))
        pr.id=String(pr.id||"DXNV")+"-"
          +Date.now().toString(36);
      api({action:"proposal-create",id:pr.id,title:pr.title,
        detail:pr.detail||"",money:Number(pr.money)||0})
        .catch(function(e){
          toast("err","Chưa gửi được đề xuất: "
            +(e.message||e));});
    }
  }
  if(typeof openModal==="function"){
    var origOpenModal=openModal;
    openModal=function(title,sub,bodyHTML,okLabel,onOk){
      if(!onOk)return origOpenModal(title,sub,bodyHTML,okLabel,onOk);
      var wrapped=function(){
        var before={
          proposals:(state.proposals||[]).length,
          locked:!!(state.ktPayroll&&state.ktPayroll.locked),
          reason:""};
        var m=String(title||"").match(/· (.+)$/);
        if(m){
          var p=personByName(m[1].trim());
          if(p)before.person=JSON.stringify(p);
          var row=(state.ktSalary||[]).filter(function(x){
            return x.name===m[1].trim();})[0];
          if(row)before.salary=JSON.stringify(row);
        }
        var reasonEl=document.querySelector(
          '#modalBody [data-field="reason"] textarea,'
          +'#modalBody [data-field="reason"] input');
        if(reasonEl)before.reason=reasonEl.value;
        var g=beginGate();
        var out;
        try{out=onOk();}
        catch(e){g.failed=true;settleGate(g);throw e;}
        try{formWiring(String(title||""),before);}catch(e){}
        settleGate(g);
        return out;
      };
      return origOpenModal(title,sub,bodyHTML,okLabel,wrapped);
    };
    window.openModal=openModal;
  }
  var UI_ONLY={go:1,"ws-cal-nav":1,"ws-week-step":1,
    "kpi-period-step":1,tab:1,filter:1,search:1,page:1,
    copy:1,view:1,open:1,close:1,back:1};
  if(typeof handleAct==="function"){
    var origHandleAct=handleAct;
    handleAct=function(kind,arg,label,el){
      if(kind==="imp-delete"){
        openModal("Xóa đóng góp cải tiến",
          "Đóng góp sẽ bị xóa khỏi danh sách. Không khôi phục được.",
          "","Xóa",function(){
            closeModal();
            api({action:"improvement-delete",id:String(arg||""),
              confirm:true}).then(function(j){
              if(window.vitotReloadImprovements)
                window.vitotReloadImprovements(
                  j&&j.improvements);
              toast("ok","Đã xóa đóng góp cải tiến");
              if(typeof renderPreservingScroll==="function")
                renderPreservingScroll();
            }).catch(function(e){
              toast("err","Chưa xóa được: "+(e.message||e));});
          });
        return;
      }
      if(UI_ONLY[kind])
        return origHandleAct(kind,arg,label,el);
      var g=beginGate();
      var out;
      try{out=origHandleAct(kind,arg,label,el);}
      catch(e){g.failed=true;settleGate(g);throw e;}
      try{
        var parts=String(arg||"").split("|");
        if(parts[0]==="proposal"&&parts[1]){
          var pr=(state.proposals||[]).filter(function(x){
            return x.id===parts[1];})[0];
          if(kind==="approval-prepare"&&pr
              &&pr.status==="Chờ Giám đốc chốt")
            api({action:"proposal-prepare",id:pr.id})
              .catch(function(e){
                toast("err","Chưa trình được đề xuất: "
                  +(e.message||e));});
          else if((kind==="approval-ok"||kind==="approval-no")
              &&pr&&(pr.status==="Đã duyệt"
                ||pr.status==="Từ chối"))
            api({action:"proposal-decide",id:pr.id,
              approve:kind==="approval-ok",
              reason:kind==="approval-ok"?""
                :"Giám đốc từ chối trên app"})
              .catch(function(e){
                toast("err","Chưa chốt được đề xuất: "
                  +(e.message||e));});
        }
      }catch(e){}
      settleGate(g);
      return out;
    };
    window.handleAct=handleAct;
  }
})();
