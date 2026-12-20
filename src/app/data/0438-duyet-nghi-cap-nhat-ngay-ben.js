"use strict";
/* v2.201226.30 (June 20/12/2026): duyệt nghỉ Quỳnh/Kim không
   thấy thay đổi. Gốc: quyết định chỉ sửa state + snapshot,
   không gọi leave-decide của máy chủ; hr.leave thật tải lại
   ghi đè trạng thái, lịch/chấm công/lương không có bản ghi bền.
   Lớp này ghi quyết định lên máy chủ ngay sau khi giao diện đã
   cập nhật tức thì (0352 dtDecide/dtApply), máy chủ ghi cùng
   lượt: trạng thái đơn + lịch nghỉ + chấm công + ngày nghỉ
   lương. Xong mới nạp lại đúng scope people để đối chiếu. */
(function(){
  var inFlight={};
  function isoOf(v){
    var t=String(v||"");
    if(/^\d{4}-\d{2}-\d{2}/.test(t))return t.slice(0,10);
    var m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m?m[3]+"-"+m[2].padStart(2,"0")+"-"
      +m[1].padStart(2,"0"):"";
  }
  function payloadOf(d,ok,reason){
    var rec=(state.ktLeave||[]).filter(function(x){
      return String(x.id)===String(d.linkId||d.id);})[0]||{};
    return {
      action:"leave-decide",
      id:String(d.linkId||rec.id||d.id||""),
      donTuId:String(d.id||""),
      name:d.who||rec.name||"",
      dept:d.dept||rec.dept||"",
      staffId:rec.staffId||"",
      type:d.type||rec.type||"phep",
      from:isoOf(d.from||rec.isoFrom||rec.from),
      to:isoOf(d.to||rec.isoTo||rec.to),
      days:Math.max(1,Math.round(
        (Date.parse(isoOf(d.to||rec.isoTo||rec.to))
        -Date.parse(isoOf(d.from||rec.isoFrom||rec.from)))
        /86400000)+1),
      leaveReason:d.reason||rec.reason||"",
      approve:!!ok,
      reason:String(reason||"").slice(0,300),
      applied:Array.isArray(d.applied)?d.applied.slice(0,20):[]
    };
  }
  function applyRecord(d,rec){
    if(!rec)return;
    var st=rec.st||(rec.state==="ĐÃ DUYỆT"?"Đã duyệt"
      :rec.state==="ĐÃ GHI NHẬN"?"Đã ghi nhận"
      :rec.state==="TỪ CHỐI"?"Từ chối":d.status);
    d.status=st;
    if(st==="Đã ghi nhận")d.autoRecorded=true;
    d.decidedBy=rec.by||rec.decidedBy||d.decidedBy;
    if(st==="Đã duyệt"||st==="Đã ghi nhận")d.approveReason=rec.decisionReason
      ||d.approveReason||"";
    if(st==="Từ chối")d.rejectReason=rec.decisionReason
      ||d.rejectReason||"";
    (state.ktLeave||[]).forEach(function(x){
      if(String(x.id)===String(d.linkId||rec.id)){
        x.st=st;x.by=rec.by||rec.decidedBy||x.by;
        x.decisionReason=rec.decisionReason||x.decisionReason||"";
        x.decidedAt=rec.decidedAt||x.decidedAt||"";
      }
    });
  }
  window.vitotLeaveDecisionPersist=function(d,ok,reason,actor){
    if(!d||!window.vitotApiFetch)return Promise.resolve(null);
    var body=payloadOf(d,ok,reason);
    var key=body.id+"|"+(ok?"ok":"no")+"|"+body.from+"|"+body.to;
    if(inFlight[key])return inFlight[key];
    var attempt=function(n){
      return window.vitotApiFetch("/api/workflow",body)
      .then(function(j){
        applyRecord(d,j&&j.record);
        if(window.vitotPersistSnapshot)
          window.vitotPersistSnapshot("leave-decide",
            (ok?"Duyệt":"Từ chối")+" nghỉ "+body.name,{},true);
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        /* Nạp lại đúng phần liên quan để lịch/chấm công/lương
           hiện bản máy chủ vừa ghi, không tải toàn app. */
        if(window.vitotReloadData)
          return window.vitotReloadData("people")
            .then(function(){return j;});
        return j;
      }).catch(function(e){
        if(n<1&&(!e||!e.status||e.status>=500))
          return new Promise(function(resolve){
            setTimeout(resolve,1500);})
            .then(function(){return attempt(n+1);});
        if(typeof toast==="function")
          toast("err","Chưa lưu được quyết định nghỉ của "
            +body.name+": "+((e&&e.message)||e)
            +" · tải lại kiểm tra trước khi bấm lại");
        if(window.vitotReloadData)window.vitotReloadData("people");
        return null;
      });
    };
    inFlight[key]=attempt(0).then(function(j){
      delete inFlight[key];return j;});
    return inFlight[key];
  };
  /* Tạo đơn nghỉ cũng ghi máy chủ ngay: tải lại trước khi duyệt
     vẫn còn đơn chờ duyệt thật, không chỉ snapshot dùng chung. */
  if(typeof dtCreate==="function"){
    var origDtCreate=dtCreate;
    dtCreate=function(type,v,preset){
      var d=origDtCreate(type,v,preset);
      if(d&&(type==="phep"||type==="dotxuat")
          &&window.vitotApiFetch){
        window.vitotApiFetch("/api/workflow",{
          action:"leave-create",
          id:String(d.linkId||d.id||""),
          donTuId:String(d.id||""),
          name:d.who,dept:d.dept,type:type,
          from:d.from,to:d.to,
          days:Math.max(1,Math.round(
            (Date.parse(d.to)-Date.parse(d.from))/86400000)+1),
          reason:d.reason
        }).then(function(j){
          if(j&&j.record&&j.record.id){
            var oldId=d.linkId;
            d.linkId=j.record.id;
            (state.ktLeave||[]).forEach(function(x){
              if(String(x.id)===String(oldId))x.id=j.record.id;});
            var wasAuto=!!d.autoRecorded;
            applyRecord(d,j.record);
            if(d.status==="Chờ duyệt")d.autoRecorded=false;
            if(wasAuto!==!!d.autoRecorded&&window.vitotReloadData)
              window.vitotReloadData("people");
            if(j.autoRecorded&&typeof toast==="function")
              toast("ok","Nghỉ 1 ngày/tuần đã tự ghi nhận, không cần duyệt");
            if(typeof renderPreservingScroll==="function")
              renderPreservingScroll();
          }
          if(window.vitotPersistSnapshot)
            window.vitotPersistSnapshot("leave-create",
              "Gửi đơn nghỉ "+d.who,{},true);
        }).catch(function(e){
          if(typeof toast==="function")
            toast("err","Đơn nghỉ đã hiện trên màn nhưng chưa "
              +"lưu được máy chủ: "+((e&&e.message)||e));
        });
      }
      return d;
    };
    window.dtCreate=dtCreate;
  }
})();
