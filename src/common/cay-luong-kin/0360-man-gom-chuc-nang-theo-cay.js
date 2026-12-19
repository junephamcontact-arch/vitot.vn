"use strict";
function hrOpenRenew(arg){
  if(!hrGuard()) return;
  var p=hrPerson(arg); if(!p) return;
  hrInit(p);
  var fields=[
    ["months","Thời hạn gia hạn","select",
      ["6 tháng","12 tháng","24 tháng","36 tháng"],
      "12 tháng"],
    ["contractType","Loại hợp đồng sau gia hạn","select",
      ["Xác định thời hạn","Không xác định thời hạn",
       "Cộng tác viên / Parttime"],
      p.contractType==="Không xác định thời hạn"
        ?p.contractType:"Xác định thời hạn"],
    ["end","Ngày hết hạn mới (để trống thì tự cộng)",
      "date","",""],
    ["note","Ghi chú gia hạn (ghi vết)","textarea","",
      "Ví dụ: gia hạn theo đánh giá kỳ…"]
  ];
  openModal("Gia hạn hợp đồng · "+p.name,
    "Hiện tại: "+p.contractType+" · hết hạn "
    +(p.contractEnd||"—")+" · "+hrRemainTxt(p)
    +" · hồ sơ: "+p.doc,
    fields.map(fieldHTML).join(""),
    "Gia hạn hợp đồng",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ thông tin gia hạn");
        return; }
      var oldEnd=p.contractEnd, oldType=p.contractType;
      var newEnd="—";
      if(v.contractType!=="Không xác định thời hạn"){
        if(v.end) newEnd=hrFromIso(v.end);
        else{
          var base=hrParseDate(p.contractEnd);
          if(!base||base<HR_TODAY) base=new Date(HR_TODAY);
          var months=parseInt(v.months,10)||12;
          var d=new Date(base.getFullYear(),
            base.getMonth()+months,base.getDate());
          newEnd=hrFmtDate(d);
        }
        var nd=hrParseDate(newEnd);
        if(!nd||nd<=HR_TODAY){
          toast("err","Ngày hết hạn mới cần sau hôm nay "
            +"15/12/2026"); return;
        }
      }
      p.contractType=v.contractType;
      p.contractEnd=newEnd;
      p.remindedAt=""; p.remindedBy=""; p.remindedTitle="";
      var detail="gia hạn "+v.months+" · "+oldType
        +" hết hạn "+oldEnd+" → "+v.contractType
        +" hết hạn "+newEnd
        +(v.note.trim()?" · "+v.note.trim():"");
      hrTrace(p,"Gia hạn hợp đồng",detail);
      closeModal();
      pushActivity(hrActor().name,
        "Gia hạn hợp đồng "+p.name,detail);
      hrNotify(p,hrActor().label
        +" đã gia hạn hợp đồng của "+p.name,detail);
      state.ktOpen["hop-dong"]=hrId(p);
      toast("ok","Đã gia hạn hợp đồng "+p.name
        +" · hết hạn mới "+newEnd);
      renderPreservingScroll();
    });
}

/* ---------- Nhắc việc thật: thông báo + nhật ký + vết ---------- */
function hrRemind(kind,arg){
  var p=hrPerson(arg);
  if(!p){ toast("err","Chưa tìm thấy nhân sự này"); return; }
  hrInit(p);
  var actor=hrActor(), title="", detail="";
  if(kind==="doc"){
    if(p.doc==="Đủ hồ sơ"){
      toast("ok","Hồ sơ của "+p.name+" đã đủ, không cần nhắc");
      return;
    }
    title="Nhắc bổ sung hồ sơ: "+p.name;
    detail=p.doc+(p.docDue
      ?" · hạn bổ sung "+p.docDue:"")
      +" · "+actor.label+" nhắc";
  }else if(kind==="renew"){
    title="Nhắc gia hạn hợp đồng: "+p.name;
    detail="Hợp đồng hết hạn "+p.contractEnd
      +" · "+hrRemainTxt(p)+" · "+actor.label+" nhắc";
  }else if(kind==="profile"){
    var miss=hrProfileMissing(p);
    if(!miss.length){
      toast("ok",p.name+" đã điền đủ thông tin cá nhân");
      return;
    }
    title="Nhắc điền thông tin cá nhân: "+p.name;
    detail=hrDeptLabel(p.dept)+" · "+p.role
      +" · còn thiếu "+miss.join(", ")
      +" · nhân viên tự điền ở Cài đặt cá nhân"
      +" · "+actor.label+" nhắc";
  }else if(kind==="att"){
    title=ktStatusOf(p)[2]==="chua-vao"
      ?"Nhắc vào ca: "+p.name
      :"Nhắc xử lí chấm công: "+p.name;
    detail=(p.flag?p.flag+" · ":"")
      +"hình thức "+(p.mode||"—")
      +" · "+actor.label+" nhắc";
  }else if(kind==="pay"){
    var r=payRows().filter(function(x){
      return x.dept+"|"+x.name===arg; })[0];
    title="Nhắc bổ sung chấm công: "+p.name;
    detail="Kỳ 01–15/12/2026 còn "
      +(r?r.missing:0)+" lượt thiếu chấm"
      +" · thiếu lượt tính 0 giờ · "+actor.label+" nhắc";
  }else if(kind==="hcns"){
    title="Nhắc HCNS xử lí: "+p.name;
    detail=hrDeptLabel(p.dept)+" · "+p.role
      +" · hợp đồng "+p.contractType
      +" hết hạn "+(p.contractEnd||"—")
      +" · hồ sơ: "+p.doc
      +" · "+actor.label+" nhắc";
    pushNotif("hcns","he-thong",title,detail);
    hrTrace(p,"Nhắc HCNS xử lí",detail);
    pushActivity(actor.name,title,detail);
    toast("ok","Đã nhắc HCNS xử lí hồ sơ của "+p.name);
    renderPreservingScroll();
    return;
  }
  if(p.remindedTitle===title&&p.remindedDay==="15/12/2026"){
    toast("err","Đã nhắc "+p.name+" lúc "
      +(p.remindedAt||"")+" hôm nay · chờ phản hồi");
    return;
  }
  p.remindedTitle=title;
  p.remindedDay="15/12/2026";
  p.remindedAt=nowTime()+" hôm nay";
  p.remindedBy=actor.label;
  hrTrace(p,title,detail);
  pushNotif(p.dept,"he-thong",title,detail);
  if(p.dept!=="hcns"&&state.dept!=="hcns")
    pushNotif("hcns","he-thong",title,detail);
  pushActivity(actor.name,title,detail);
  toast("ok","Đã gửi nhắc tới "+hrDeptLabel(p.dept)
    +" · "+title);
  renderPreservingScroll();
}
function hrRemindLeave(id){
  var x=state.ktLeave.filter(function(v){
    return v.id===id; })[0];
  if(!x||x.st!=="Chờ duyệt") return;
  var actor=hrActor();
  var title="Nhắc Giám đốc duyệt nghỉ phép: "+x.name;
  var detail="Nghỉ "+x.from+" – "+x.to+" · "+x.days
    +" ngày · "+x.reason+" · "+actor.label+" nhắc";
  if(x.remindedDay==="15/12/2026"){
    toast("err","Đã nhắc Giám đốc duyệt đơn của "
      +x.name+" hôm nay · chờ Giám đốc chốt");
    return;
  }
  x.remindedDay="15/12/2026";
  x.remindedBy=actor.label;
  pushNotif("giamdoc","he-thong",title,detail);
  pushActivity(actor.name,title,detail);
  toast("ok","Đã nhắc Giám đốc duyệt đơn nghỉ của "
    +x.name+" ("+x.days+" ngày)");
  renderPreservingScroll();
}
function hrRemindAllContract(){
  var list=state.ktRoster.filter(function(p){
    return hrIsSoon(p)||p.doc!=="Đủ hồ sơ"; });
  if(!list.length){
    toast("ok","Không có hợp đồng sắp hết hay hồ sơ thiếu");
    return;
  }
  if(state.dept==="giamdoc"){
    pushNotif("hcns","he-thong",
      "Giám đốc nhắc HCNS xử lí hợp đồng & hồ sơ",
      list.map(function(p){
        return p.name+" ("+(hrIsSoon(p)
          ?"hết hạn "+p.contractEnd:p.doc)+")";
      }).join(" · "));
    pushActivity(hrActor().name,
      "Nhắc HCNS xử lí hợp đồng & hồ sơ",
      list.length+" người");
    toast("ok","Đã nhắc HCNS xử lí "+list.length
      +" hợp đồng/hồ sơ");
    renderPreservingScroll();
    return;
  }
  if(!hrGuard()) return;
  var sent=0;
  list.forEach(function(p){
    hrInit(p);
    var kind=p.doc!=="Đủ hồ sơ"?"doc":"renew";
    var title=kind==="doc"
      ?"Nhắc bổ sung hồ sơ: "+p.name
      :"Nhắc gia hạn hợp đồng: "+p.name;
    if(p.remindedTitle===title
        &&p.remindedDay==="15/12/2026") return;
    var detail=kind==="doc"
      ?p.doc+(p.docDue?" · hạn "+p.docDue:"")
      :"Hết hạn "+p.contractEnd+" · "+hrRemainTxt(p);
    p.remindedTitle=title;
    p.remindedDay="15/12/2026";
    p.remindedAt=nowTime()+" hôm nay";
    p.remindedBy=hrActor().label;
    hrTrace(p,title,detail);
    pushNotif(p.dept,"he-thong",title,
      detail+" · "+hrActor().label+" nhắc");
    sent++;
  });
  pushActivity(hrActor().name,
    "Nhắc hợp đồng & hồ sơ hàng loạt",
    sent+" người · "+list.map(function(p){
      return p.name; }).join(", "));
  toast("ok",sent
    ?"Đã nhắc "+sent+" người về hợp đồng/hồ sơ"
    :"Đã nhắc tất cả hôm nay rồi, chờ phản hồi");
  renderPreservingScroll();
}

/* ---------- Sửa chấm công hôm nay ---------- */
function hrOpenAttEdit(arg){
  if(!hrGuard()) return;
  var p=hrPerson(arg); if(!p) return;
  hrInit(p);
  var fields=[
    ["mode","Hình thức","select",
      ["Offline","Online","Parttime","Nghỉ","Nghỉ phép"],
      p.mode||"Offline"],
    ["in","Giờ vào ca (HH:MM)","text",p.in||"",
      "Ví dụ: 08:30"],
    ["out","Giờ ra ca (HH:MM)","text",p.out||"",
      "Ví dụ: 18:00"],
    ["flag","Ghi chú / cờ","text",p.flag||"",
      "Để trống nếu không có cờ"],
    ["note","Lý do sửa (cần thiết, ghi vết)","textarea","",
      "Ví dụ: nhân viên quên nhấn ra ca, quản lí xác nhận…",1]
  ];
  openModal("Sửa chấm công · "+p.name,
    hrDeptLabel(p.dept)+" · "+p.role+" · hôm nay 15/12/2026"
    +" · giờ làm = ra ca − vào ca",
    fields.map(fieldHTML).join(""),
    "Lưu chấm công",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập lý do sửa chấm công");
        return; }
      function okTime(s){
        return !s||/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
      }
      if(!okTime(v.in.trim())||!okTime(v.out.trim())){
        toast("err","Giờ vào/ra chưa đúng dạng HH:MM");
        return;
      }
      if(v.out.trim()&&!v.in.trim()){
        toast("err","Có giờ ra ca thì cần có giờ vào ca");
        return;
      }
      if(v.in.trim()&&v.out.trim()
          &&v.out.trim()<=v.in.trim()){
        toast("err","Giờ ra ca cần sau giờ vào ca");
        return;
      }
      var old=p.mode+" vào "+(p.in||"—")
        +" ra "+(p.out||"—");
      p.mode=v.mode;
      p.in=(v.mode==="Nghỉ"||v.mode==="Nghỉ phép")
        ?"":v.in.trim();
      p.out=(v.mode==="Nghỉ"||v.mode==="Nghỉ phép")
        ?"":v.out.trim();
      p.flag=v.flag.trim();
      if(p.dept==="sale"&&state.attendanceToday[p.name]){
        var a=state.attendanceToday[p.name];
        a.mode=p.mode; a.in=p.in; a.out=p.out;
        a.flag=p.flag;
      }
      p.remindedTitle="";
      var detail=old+" → "+p.mode+" vào "+(p.in||"—")
        +" ra "+(p.out||"—")+" · tổng giờ "
        +hrHoursTxt(p)+" · lý do: "+v.note.trim();
      hrTrace(p,"Sửa chấm công",detail);
      closeModal();
      pushActivity(hrActor().name,
        "Sửa chấm công "+p.name,detail);
      hrNotify(p,hrActor().label
        +" đã sửa chấm công của "+p.name,detail);
      state.ktOpen["cham-cong"]=hrId(p);
      toast("ok","Đã lưu chấm công "+p.name
        +" · tổng giờ "+hrHoursTxt(p));
      renderPreservingScroll();
    });
}

/* ---------- Sửa / chốt công tính lương ---------- */
function hrPayAdj(arg){
  state.hrPayAdjust[arg]=state.hrPayAdjust[arg]
    ||{hist:[]};
  if(!state.hrPayAdjust[arg].hist)
    state.hrPayAdjust[arg].hist=[];
  return state.hrPayAdjust[arg];
}
function hrOpenPayEdit(arg){
  if(!hrGuard()) return;
  var r=payRows().filter(function(x){
    return x.dept+"|"+x.name===arg; })[0];
  if(!r) return;
  if(r.confirmedBy){
    toast("err","Công của "+r.name+" đã chốt bởi "
      +r.confirmedBy+" · mở chốt kèm lý do trước khi sửa");
    return;
  }
  var fields=[
    ["days","Ngày công","text",String(r.days),"Ví dụ: 11",1],
    ["hours","Tổng giờ làm (dấu phẩy thập phân)","text",
      String(r.hours).replace(".",","),"Ví dụ: 104,5",1],
    ["ot","Giờ OT đã duyệt (dấu phẩy thập phân)","text",
      String(r.ot).replace(".",","),"Ví dụ: 2,5",1],
    ["leave","Ngày nghỉ đã duyệt","text",
      String(r.leave),"Ví dụ: 1",1],
    ["missing","Lượt thiếu chấm","text",
      String(r.missing),"Ví dụ: 0",1],
    ["note","Lý do sửa công (cần thiết, ghi vết)",
      "textarea","",
      "Ví dụ: bổ sung lượt ra ca theo xác nhận quản lí…",1]
  ];
  openModal("Sửa công · "+r.name,
    hrDeptLabel(r.dept)+" · kỳ 01–15/12/2026"
    +" · sửa xong tổng bộ phận và file CSV tính lại",
    fields.map(fieldHTML).join(""),
    "Lưu công",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ số công và lý do sửa");
        return; }
      function num(s){
        return Number(String(s).replace(/\./g,"")
          .replace(",","."));
      }
      /* Ô number bị readForm bỏ dấu chấm ngăn cách:
         giờ thập phân nhập bằng dấu phẩy */
      var vals={days:num(v.days),hours:num(v.hours),
        ot:num(v.ot),leave:num(v.leave),
        missing:num(v.missing)};
      var bad=Object.keys(vals).some(function(k){
        return isNaN(vals[k])||vals[k]<0; });
      if(bad){ toast("err","Số công chưa đúng, kiểm tra lại");
        return; }
      if(vals.days>31||vals.leave>31||vals.missing>62
          ||vals.hours>vals.days*24+24){
        toast("err","Số công vượt giới hạn kỳ, kiểm tra lại");
        return;
      }
      var adj=hrPayAdj(arg);
      var old="công "+r.days+" ngày · "
        +payFmtHours(r.hours)+" giờ · OT "
        +payFmtHours(r.ot)+" · nghỉ "+r.leave
        +" · thiếu "+r.missing;
      Object.keys(vals).forEach(function(k){
        adj[k]=vals[k]; });
      adj.editedBy=hrActor().label;
      adj.editedAt=nowTime()+" hôm nay";
      var detail=old+" → công "+vals.days+" ngày · "
        +payFmtHours(vals.hours)+" giờ · OT "
        +payFmtHours(vals.ot)+" · nghỉ "+vals.leave
        +" · thiếu "+vals.missing
        +" · lý do: "+v.note.trim();
      adj.hist.push({t:nowTime()+" hôm nay",
        by:hrActor().label,act:"Sửa công",detail:detail});
      closeModal();
      pushActivity(hrActor().name,
        "Sửa công tính lương "+r.name,detail);
      var p=hrPerson(arg);
      if(p) hrNotify(p,hrActor().label
        +" đã sửa công tính lương của "+r.name,detail);
      state.ktOpen["tinh-luong"]=arg;
      toast("ok","Đã lưu công "+r.name+" · "
        +vals.days+" ngày · "
        +payFmtHours(vals.hours)+" giờ");
      renderPreservingScroll();
    });
}
function hrPayConfirm(arg,reopen){
  if(!hrGuard()) return;
  var r=payRows().filter(function(x){
    return x.dept+"|"+x.name===arg; })[0];
  if(!r) return;
  if(!reopen&&r.missing>0){
    toast("err",r.name+" còn "+r.missing
      +" lượt thiếu chấm · bổ sung/sửa công trước khi chốt");
    return;
  }
  var fields=reopen?[["note",
    "Lý do mở chốt công (cần nhập)","textarea","",
    "Nhập lý do cụ thể",1]]:[];
  openModal((reopen?"Mở chốt công · ":"Chốt công · ")
      +r.name,
    hrDeptLabel(r.dept)+" · kỳ 01–15/12/2026 · "
    +r.days+" ngày công · "+payFmtHours(r.hours)
    +" giờ · OT "+payFmtHours(r.ot)+" giờ",
    fields.map(fieldHTML).join(""),
    reopen?"Mở chốt công":"Chốt công",function(){
      var v=fields.length?readForm(fields):{};
      if(fields.length&&!v){
        toast("err","Chưa nhập lý do mở chốt công");
        return;
      }
      var adj=hrPayAdj(arg);
      if(reopen){
        var by=adj.confirmedBy||"";
        adj.confirmedBy=""; adj.confirmedAt="";
        adj.hist.push({t:nowTime()+" hôm nay",
          by:hrActor().label,act:"Mở chốt công",
          detail:"đã chốt bởi "+by
            +" · lý do: "+v.note.trim()});
      }else{
        adj.confirmedBy=hrActor().label;
        adj.confirmedAt=nowTime()+" hôm nay";
        adj.hist.push({t:nowTime()+" hôm nay",
          by:hrActor().label,act:"Chốt công",
          detail:r.days+" ngày · "
            +payFmtHours(r.hours)+" giờ"});
      }
      closeModal();
      pushActivity(hrActor().name,
        (reopen?"Mở chốt công ":"Chốt công ")+r.name,
        "Kỳ 01–15/12/2026"
        +(reopen?" · lý do: "+v.note.trim():""));
      var p=hrPerson(arg);
      if(p) hrNotify(p,hrActor().label+" đã "
        +(reopen?"mở chốt công":"chốt công")
        +" của "+r.name,"Kỳ 01–15/12/2026");
      state.ktOpen["tinh-luong"]=arg;
      toast("ok","Đã "+(reopen?"mở chốt":"chốt")
        +" công "+r.name+" kỳ 01–15/12/2026");
      renderPreservingScroll();
    });
}

/* ---------- Sửa khoản công từ đơn ---------- */
function hrOpenCongEdit(arg){
  if(!hrGuard()) return;
  var x=state.donTuPay[Number(arg)];
  if(!x) return;
  var fields=[
    ["kind","Khoản công","text",x.kind,"",1],
    ["qty","Số lượng","text",x.qty,
      "Ví dụ: 1 ngày / 2 giờ",1],
    ["note","Lý do sửa (cần thiết, ghi vết)","textarea","",
      "Nhập lý do cụ thể",1]
  ];
  openModal("Sửa khoản công · "+x.who,
    "Đơn "+x.don+" · kỳ "+(x.period||"12/2026")
    +" · người duyệt "+x.by,
    fields.map(fieldHTML).join(""),
    "Lưu khoản công",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ khoản công và lý do");
        return; }
      var detail=x.kind+" "+x.qty+" → "
        +v.kind.trim()+" "+v.qty.trim()
        +" · lý do: "+v.note.trim();
      x.kind=v.kind.trim(); x.qty=v.qty.trim();
      x.editedBy=hrActor().label;
      x.editedAt=nowTime()+" hôm nay";
      x.hist=x.hist||[];
      x.hist.push({t:nowTime()+" hôm nay",
        by:hrActor().label,act:"Sửa khoản công",
        detail:detail});
      closeModal();
      pushActivity(hrActor().name,
        "Sửa khoản công "+x.who,detail);
      var p=hrPerson(x.dept+"|"+x.who);
      if(p) hrNotify(p,hrActor().label
        +" đã sửa khoản công của "+x.who,detail);
      state.ktOpen["cong-luong"]=String(arg);
      toast("ok","Đã lưu khoản công của "+x.who
        +" · "+x.kind+" "+x.qty);
      renderPreservingScroll();
    });
}

/* ---------- Nút đầu trang theo quyền ---------- */
