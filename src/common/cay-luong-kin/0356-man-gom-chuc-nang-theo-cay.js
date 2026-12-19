"use strict";
function payFineOf(x){
  return typeof unpaidFine==="function"
    ?unpaidFine(x.name):(x.fine||0);
}
function payEnsure(x){
  if(x.kpi==null) x.kpi=x.bonus||0;
  ["mgr","allow","advance","bhxh","lunchH"].forEach(
    function(k){ if(x[k]==null) x[k]=0; });
  return x;
}
function payCalc(x){
  payEnsure(x);
  var cfg=payCfg();
  var pr=(typeof payRows==="function"?payRows():[])
    .filter(function(r){
      return r.dept===x.dept&&r.name===x.name; })[0];
  var days=pr?pr.days:0, otH=pr?pr.ot:0;
  var person=state.ktRoster.filter(function(p){
    return p.name===x.name&&p.dept===x.dept; })[0];
  /* (1) Lương cơ bản tự lấy ở Nhân sự; kỳ đã chốt dùng
     số đã chốt trong bảng lương, sửa Nhân sự áp kỳ sau */
  var base=(state.ktPayroll&&state.ktPayroll.locked)
    ?x.base:(person?wcBaseSalary(person):x.base);
  var dayPay=cfg.stdDays>0
    ?Math.round(base/cfg.stdDays*days):0;
  var otPay=Math.round(otH*cfg.otRate
    +x.lunchH*cfg.lunchRate);
  var fine=payFineOf(x);
  var part=payPartInfo(x,pr);
  var total=dayPay+otPay+part.pay+x.kpi+x.mgr+x.allow
    -x.advance-fine-x.bhxh;
  return {cfg:cfg,pr:pr,base:base,days:days,otH:otH,dayPay:dayPay,
    otPay:otPay,fine:fine,part:part,total:total};
}
function payNetOf(x){ return payCalc(x).total; }
function payActorLabel(){
  return typeof dtActor==="function"?dtActor().label
    :DEPTS[state.dept].user+" ("+DEPTS[state.dept].role+")";
}
function payDec(v){
  var s=String(Math.round(v*10)/10).replace(".",",");
  return s.indexOf(",")<0?s+",0":s;
}
CUSTOM.ktSalary=function(sc){
  var open=state.ktOpen["luong"];
  var cfg=payCfg();
  var canEdit=payCanEdit()&&!state.ktPayroll.locked;
  function errsOf(x){
    return typeof personErrors==="function"
      ?personErrors(x.name):[];
  }
  var sums={base:0,days:0,daypay:0,oth:0,lunchh:0,
    otpay:0,kpi:0,mgr:0,allow:0,advance:0,fine:0,
    bhxh:0,paytotal:0};
  var rows=state.ktSalary.map(function(x){
    var c=payCalc(x), errs=errsOf(x);
    x.fine=c.fine; x.bonus=x.kpi;
    sums.base+=c.base; sums.days+=c.days;
    sums.daypay+=c.dayPay; sums.oth+=c.otH;
    sums.lunchh+=x.lunchH; sums.otpay+=c.otPay;
    sums.kpi+=x.kpi; sums.mgr+=x.mgr;
    sums.allow+=x.allow; sums.advance+=x.advance;
    sums.fine+=c.fine; sums.bhxh+=x.bhxh;
    sums.paytotal+=c.total;
    var st=state.ktPayroll.locked?"Đã chốt"
      :(c.fine>0?"Còn phạt chưa nộp":"Chưa chốt");
    var fineCell;
    if(errs.length){
      var main=c.fine?'<span class="kt-num-neg">'
          +esc(fmtMoney(c.fine))+'</span>'
        :'<span class="fine-zero">—</span>';
      fineCell='<button type="button" class="fine-link" '
        +'data-act="kt-detail" data-arg="luong|'+x.id+'" '
        +'aria-expanded="'+(open===x.id)+'" '
        +'aria-label="Xem chi tiết lỗi phạt của '
        +esc(x.name)+'">'
        +main+'<span class="fine-sub">'+errs.length+' lỗi'
        +(c.fine?" · "+errs.filter(function(e){
            return e.fine&&!e.paid; }).length
          +" chưa nộp":"")
        +' · chi tiết</span></button>';
    }else fineCell="—";
    var sub=KT_DEPT_LBL[x.dept]
      +(c.part.hours>0?" · Parttime "
        +payDec(c.part.hours)+" giờ × "
        +fmtMoney(cfg.partRate)+"/giờ":"")
      +" · "+st
      +(x.editedBy?" · Sửa bởi "+x.editedBy
        +(x.editedAt?" · "+x.editedAt:""):"");
    var acts=[];
    if(canEdit) acts.push(["Sửa lương "+x.name,
      "kt-salary-edit",x.id,"tinted","edit","icon"]);
    acts.push([open===x.id?"Thu gọn":"Chi tiết","kt-detail",
      "luong|"+x.id,open===x.id?"gray":"tinted",
      open===x.id?"chev-up":"eye"]);
    return '<tr data-cat="'+x.dept
      +'" data-kt-row="luong|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "
        +KT_DEPT_LBL[x.dept]+" "+st
        +" phạt lỗi "+errs.map(function(e){
          return e.code; }).join(" ")
        +(x.editedBy?" "+x.editedBy:""))
      +'" data-base="'+c.base+'" data-days="'+c.days
      +'" data-daypay="'+c.dayPay+'" data-oth="'+c.otH
      +'" data-lunchh="'+x.lunchH+'" data-otpay="'+c.otPay
      +'" data-ptpay="'+c.part.pay
      +'" data-kpi="'+x.kpi+'" data-mgr="'+x.mgr
      +'" data-allow="'+x.allow+'" data-advance="'
      +x.advance+'" data-fine="'+c.fine+'" data-bhxh="'
      +x.bhxh+'" data-paytotal="'+c.total+'">'
      +dtNameCell("Nhân viên",x.name,sub)
      +ktMoneyCell("(1) Lương cơ bản",c.base)
      +dtCell("(2) Ngày công",esc(payDec(c.days)),
        "dt-num")
      +ktMoneyCell("(3) Lương ngày công",c.dayPay)
      +dtCell("(4) Giờ OT",c.otH?esc(payDec(c.otH)):"—",
        "dt-num")
      +dtCell("(5) Giờ trực trưa",
        x.lunchH?esc(payDec(x.lunchH)):"—","dt-num")
      +ktMoneyCell("(6) Tiền làm thêm",c.otPay)
      +ktMoneyCell("(7) KPI thưởng DT",x.kpi)
      +ktMoneyCell("(8) Đánh giá QL",x.mgr)
      +ktMoneyCell("(9) Phụ cấp",x.allow)
      +ktMoneyCell("(10) Tạm ứng",x.advance)
      +'<td class="dt-num" data-label="(11) Phạt âm kho/quỹ">'
      +fineCell+'</td>'
      +ktMoneyCell("(12) BHXH",x.bhxh)
      +ktMoneyCell("(13) TỔNG TIỀN",c.total)
      +dtActsCell(acts)
      +'</tr>';
  }).join("");
  var cur=state.ktSalary.filter(function(x){
    return x.id===open; })[0];
  var finePeople=state.ktSalary.filter(function(x){
    return payFineOf(x)>0; }).length;
  var filters=[["all","Tất cả"]].concat(
    ["sale","kho","vandon","ship","ketoan","thungan"]
      .map(function(k){return [k,KT_DEPT_LBL[k]];}));
  function detailHTML(x){
    var c=payCalc(x), errs=errsOf(x);
    var paid=errs.reduce(function(t,e){
      return t+(e.paid?e.fine:0); },0);
    var src=[
      ["(1) Lương cơ bản · tự lấy ở Nhân sự"
        +(state.ktPayroll&&state.ktPayroll.locked
          ?" (kỳ đã chốt giữ số này)":""),
        fmtMoney(c.base)],
      ["(2) Số ngày làm việc · tự lấy chấm công kỳ "
        +"01–15/12/2026",payDec(c.days)+" ngày"
        +(c.pr?" · "+c.pr.hours+" giờ · nghỉ "
          +c.pr.leave+" ngày · thiếu chấm "
          +c.pr.missing+" lượt":" · chưa có công kỳ này")],
      ["(3) Lương theo ngày công = (1) / "
        +c.cfg.stdDays+" ngày chuẩn × (2)",
        fmtMoney(c.dayPay)],
      ["(4) Số giờ làm thêm · tự lấy OT đăng kí đã duyệt"
        +" + giờ dư giải trình đã duyệt",
        payDec(c.otH)+" giờ"
        +(c.pr&&c.pr.excessMin
          ?" · còn "+wcFmt(c.pr.excessMin)
            +" giờ dư chưa tính, chờ giải trình/duyệt":"")],
      ["(5) Số giờ trực trưa · HCNS điền",
        payDec(x.lunchH)+" giờ"],
      ["(6) Tiền làm thêm = (4) × "+fmtMoney(c.cfg.otRate)
        +"/giờ + (5) × "+fmtMoney(c.cfg.lunchRate)+"/giờ",
        fmtMoney(c.otPay)],
      ["Giờ Parttime đăng kí · tự lấy lịch đăng kí kỳ "
        +"01–15/12/2026",
        c.part.sessions
          ?payDec(c.part.regH)+" giờ · "
            +c.part.sessions+" buổi đăng kí Parttime"
          :"0 giờ · không đăng kí Parttime kỳ này"],
      ["Giờ chấm công kỳ · đối chiếu Giám sát tính lương",
        c.pr?payDec(c.part.attH)+" giờ"
          :"Chưa có chấm công kỳ này"],
      ["Lương Parttime = giờ tính "
        +payDec(c.part.hours)+" giờ × "
        +fmtMoney(c.cfg.partRate)+"/giờ (đơn giá cấu hình"
        +" · tính theo chấm công, không vượt đăng kí)",
        fmtMoney(c.part.pay)],
      ["(7) KPI thưởng doanh thu · HCNS điền",
        fmtMoney(x.kpi)],
      ["(8) Đánh giá của quản lí · HCNS điền",
        fmtMoney(x.mgr)],
      ["(9) Phụ cấp · HCNS điền",fmtMoney(x.allow)],
      ["(10) Tạm ứng · HCNS điền",fmtMoney(x.advance)],
      ["(11) Phạt âm kho / âm quỹ · tự lấy lỗi chưa nộp",
        c.fine?fmtMoney(c.fine):"0đ"],
      ["(12) BHXH · HCNS điền",fmtMoney(x.bhxh)],
      ["(13) TỔNG TIỀN = (3)+(6)+lương Parttime+(7)+(8)"
        +"+(9)−(10)−(11)−(12)",fmtMoney(c.total)],
      ["Người sửa lương gần nhất",
        x.editedBy?x.editedBy
          +(x.editedAt?" · "+x.editedAt:"")
          :"Chưa sửa trong kỳ này"]];
    var head='<div class="panel kt-detail">'
      +'<div class="panel-head">'
      +'<span class="chip green">'+ic("money")+'</span>'
      +'<h3>Lương kỳ 12/2026 của '+esc(x.name)+'</h3>'
      +pill(KT_DEPT_LBL[x.dept],"grey")
      +(c.fine?pill("Còn phạt chưa nộp "+fmtMoney(c.fine),
          "amber")
        :pill("Không còn phạt chưa nộp","green"))
      +'</div>'
      +src.map(function(r){
          return '<div class="d-row"><span>'+esc(r[0])
            +'</span><b>'+esc(r[1])+'</b></div>';
        }).join("");
    if(x.payHist&&x.payHist.length)
      head+=x.payHist.slice().reverse().map(function(h){
        return '<div class="d-row"><span>Vết sửa · '
          +esc(h.at)+' · '+esc(h.by)+'</span><b>'
          +esc(h.changes||("(1) "+fmtMoney(h.baseOld)
            +" → "+fmtMoney(h.baseNew)))
          +'</b></div>';
      }).join("");
    if(canEdit)
      head+='<div class="row-actions" style="flex-wrap:wrap;'
        +'margin-top:10px">'
        +actBtn(["Sửa lương "+x.name,"kt-salary-edit",x.id,
          "primary","edit"],true)
        +actBtn(["Giám sát tính lương","hr-go","cham-cong|",
          "gray","clock"],true)
        +'</div>';
    if(!errs.length)
      return head+'<div class="d-row"><span>Lỗi đã ghi</span>'
        +'<b>Chưa ghi lỗi nào</b></div></div>';
    var erows=errs.map(function(e){
      var info=typeof errInfo==="function"?errInfo(e.code)
        :[e.code,e.code,"",e.fine];
      var st2=!e.fine?pill("Nhắc nhở","grey")
        :e.paid?pill("Đã nộp","green")
        :pill("Chưa nộp","amber");
      return '<tr>'
        +dtCell("Mã lỗi",'<b>'+esc(e.code)+'</b> · '
          +esc(info[1]||e.code),"dt-left dt-wrap")
        +dtCell("Ngày",esc(e.time||"—"),"dt-center")
        +dtCell("Nội dung",esc(e.note||"—"),
          "dt-left dt-wrap")
        +dtCell("Người ghi",esc(e.by||"—"),
          "dt-left dt-wrap")
        +dtCell("Số tiền",e.fine?esc(fmtMoney(e.fine))
          :"Nhắc nhở","dt-num")
        +dtCell("Trạng thái",st2,"dt-center")+'</tr>';
    }).join("");
    var foot='<tr>'+dtTotalName("lỗi",errs.length,
        "Đã nộp "+fmtMoney(paid)
        +" · khớp cột (11) Phạt ở dòng trên")
      +dtCell("Ngày","—","dt-center")
      +dtCell("Nội dung","—","dt-left")
      +dtCell("Người ghi","—","dt-left")
      +'<td class="dt-num" data-label="Số tiền">'
      +esc(fmtMoney(c.fine))+'</td>'
      +dtCell("Trạng thái",c.fine?pill("Chưa nộp","amber")
        :pill("Đã đủ","green"),"dt-center")+'</tr>';
    return head+dtTable("Chi tiết lỗi phạt của "+x.name,
      [["Mã lỗi","dt-left"],["Ngày","dt-center"],
       ["Nội dung","dt-left"],["Người ghi","dt-left"],
       ["Số tiền"],["Trạng thái","dt-center"]],
      erows,foot)+'</div>';
  }
  var lockNote="";
  if(state.ktPayroll.locked)
    lockNote='<div class="salary-lock-note">'
      +pill("Đã chốt · khóa sửa","green")
      +'<span>Lương kỳ 12/2026 đã chốt bởi <b>'
      +esc(state.ktPayroll.lockedBy)+'</b>'
      +(state.ktPayroll.lockedAt
        ?" · "+esc(state.ktPayroll.lockedAt):"")
      +'. Mở lại chỉ Admin/HCNS kèm lý do.</span></div>';
  else if(state.ktPayroll.reopenedBy)
    lockNote='<div class="salary-lock-note">'
      +pill("Đã mở lại","amber")
      +'<span>Mở lại bởi <b>'
      +esc(state.ktPayroll.reopenedBy)+'</b>'
      +(state.ktPayroll.reopenedAt
        ?" · "+esc(state.ktPayroll.reopenedAt):"")
      +(state.ktPayroll.reopenReason
        ?" · Lý do: "+esc(state.ktPayroll.reopenReason)
        :"")
      +'</span></div>';
  var formula='<p class="salary-formula">'
    +'<b>(13) TỔNG TIỀN = (3) + (6) + lương Parttime'
    +' + (7) + (8) + (9) − (10) − (11) − (12)</b>'
    +'<span>· (1) tự lấy Lương cơ bản ở Nhân sự,'
    +' (2) tự lấy chấm công theo ca đăng kí,'
    +' (4) tự lấy OT đã duyệt, giờ dư chưa duyệt không tính,'
    +' (11) tự lấy lỗi chưa nộp · bấm icon bút sửa trường'
    +' HCNS điền (5)(7)(8)(9)(10)(12) rồi Lưu</span></p>'
    +'<p class="salary-formula"><span>Cấu hình HCNS: '
    +'ngày công chuẩn <b>'+cfg.stdDays+' ngày</b>'
    +' · đơn giá OT <b>'+fmtMoney(cfg.otRate)+'/giờ</b>'
    +' · trực trưa <b>'+fmtMoney(cfg.lunchRate)
    +'/giờ</b> · Parttime <b>'
    +fmtMoney(cfg.partRate)+'/giờ</b></span>'
    +(canEdit?' <button type="button" class="btn tinted" '
      +'data-act="kt-pay-cfg" data-arg="" '
      +'aria-label="Cấu hình lương">'+ic("edit")
      +'Cấu hình</button>':"")
    +'</p>';
  function totCell(label,key,format){
    return '<td class="dt-num" data-label="'+label
      +'" data-total="'+key+'" data-total-format="'
      +format+'">'
      +esc(format==="money"?fmtMoney(sums[key])
        :payDec(sums[key]))+'</td>';
  }
  var main=ktTableScreen({
    icon:"money",tone:"green",title:"Lương kỳ 12/2026",
    headPill:pill(state.ktSalary.length+" người","grey")
      +(state.ktPayroll.locked
        ?pill("Đã chốt · khóa sửa","green")
        :pill("Chưa chốt","amber"))
      +(sums.fine?pill(finePeople+" người còn phạt "
        +fmtMoney(sums.fine),"amber"):""),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:filters,
    empty:"Bộ phận này chưa có bảng lương",
    table:formula+lockNote+'<div class="salary-table">'
      +dtTable(
      "Bảng lương kỳ 12/2026",
      [["Nhân viên","dt-left"],["(1) Lương cơ bản"],
       ["(2) Ngày công"],["(3) Lương ngày công"],
       ["(4) Giờ OT"],["(5) Giờ trực trưa"],
       ["(6) Tiền làm thêm"],["(7) KPI thưởng DT"],
       ["(8) Đánh giá QL"],["(9) Phụ cấp"],
       ["(10) Tạm ứng"],["(11) Phạt âm kho/quỹ"],
       ["(12) BHXH"],["(13) TỔNG TIỀN"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",state.ktSalary.length,
        "(13) = (3)+(6)+Parttime+(7)+(8)+(9)"
        +"−(10)−(11)−(12)")
      +totCell("(1) Lương cơ bản","base","money")
      +totCell("(2) Ngày công","days","dec1")
      +totCell("(3) Lương ngày công","daypay","money")
      +totCell("(4) Giờ OT","oth","dec1")
      +totCell("(5) Giờ trực trưa","lunchh","dec1")
      +totCell("(6) Tiền làm thêm","otpay","money")
      +totCell("(7) KPI thưởng DT","kpi","money")
      +totCell("(8) Đánh giá QL","mgr","money")
      +totCell("(9) Phụ cấp","allow","money")
      +totCell("(10) Tạm ứng","advance","money")
      +totCell("(11) Phạt âm kho/quỹ","fine","money")
      +totCell("(12) BHXH","bhxh","money")
      +totCell("(13) TỔNG TIỀN","paytotal","money")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?detailHTML(cur):""
  });
  /* Công lương kỳ đang mở từ đơn đã duyệt */
  var drows=state.donTuPay.length
    ?state.donTuPay.map(function(x){
        return '<tr data-search="'
          +esc(x.who+" "+x.kind+" "+x.don)+'">'
          +dtNameCell("Nhân viên",x.who,
            WS_DEPT_LBL[x.dept]||x.dept)
          +dtCell("Khoản công",esc(x.kind),
            "dt-left dt-wrap")
          +dtCell("Số lượng",esc(x.qty),"dt-center")
          +dtCell("Đơn",esc(x.don),"dt-center")
          +dtCell("Người duyệt",esc(x.by),
            "dt-left dt-wrap")+'</tr>';
      }).join("")
    :'<tr>'+dtNameCell("Nhân viên",
        "Chưa có công từ đơn từ",
        "Đơn được duyệt sẽ tự ghi công vào đây")
      +dtCell("Khoản công","—","dt-left")
      +dtCell("Số lượng","—","dt-center")
      +dtCell("Đơn","—","dt-center")
      +dtCell("Người duyệt","—","dt-left")+'</tr>';
  return main+dtPanel("wallet","green",
    "Công lương kỳ 12/2026 từ đơn từ đã duyệt",
    pill(state.donTuPay.length+" khoản công","grey"),
    dtTable("Công lương kỳ 12/2026 từ đơn từ",
      [["Nhân viên","dt-left"],
       ["Khoản công","dt-left"],
       ["Số lượng","dt-center"],["Đơn","dt-center"],
       ["Người duyệt","dt-left"]],drows));
};
/* Nút đầu trang theo quyền + trạng thái chốt kỳ */
function payHeadActs(){
  if(!payCanEdit()) return [];
  return state.ktPayroll.locked
    ?[["Mở lại lương kỳ","kt-payroll-reopen","",
        "gray","key"]]
    :[["Chốt lương kỳ","kt-payroll","","primary","check"]];
}
