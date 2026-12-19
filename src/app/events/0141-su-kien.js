"use strict";
CUSTOM.ktKhoControl=function(){
  var open=state.ktOpen["kiem-soat-nhap-xuat-kho"];
  function qtyOf(list,prod,status){
    return list.filter(function(x){
      return x.prod===prod&&!x.cancelled
        &&String(x.time||"").indexOf("hôm nay")>=0
        &&(!status||x.status===status);
    }).reduce(function(t,x){return t+(parseFloat(String(x.qty).replace(",","."))||0);},0);
  }
  function slipsOf(list,prod){
    return list.filter(function(x){
      return x.prod===prod&&!x.cancelled
        &&String(x.time||"").indexOf("hôm nay")>=0; });
  }
  function qtyCell(label,v,unit,always){
    return '<td class="dt-num" data-label="'+esc(label)+'">'
      +((v||always)?esc(fmtQty(v)+" "+unit):"—")+'</td>';
  }
  var needCount=0;
  var rows=state.inventory.map(function(x){
    var inQty=qtyOf(state.stockIn,x.prod,"Đã nhập");
    var waitQty=qtyOf(state.stockIn,x.prod,"Chờ hàng về");
    var outQty=qtyOf(state.stockOut,x.prod,"");
    var diff=x.real-x.book;
    var need=diff!==0||x.real<x.min;
    if(need) needCount++;
    var st=diff!==0?["Chênh lệch chờ giải trình","amber"]
      :x.real===0?["Hết hàng · chờ nhập","red"]
      :x.real<x.min?["Dưới mức tối thiểu","amber"]:["Khớp","green"];
    var acts=[[open===x.prod?"Thu gọn":"Chi tiết","kt-detail",
      "kiem-soat-nhap-xuat-kho|"+x.prod,open===x.prod?"gray":"tinted",
      open===x.prod?"chev-up":"eye"]];
    if(diff!==0) acts.push(["Nhắc Kho giải trình","kt-ask-kho",x.prod,"primary","flag"]);
    return '<tr data-cat="'+(need?"can-xu-li":"khop")
      +'" data-kt-row="kiem-soat-nhap-xuat-kho|'+esc(x.prod)+'"'
      +(open===x.prod?' class="kt-open"':"")
      +' data-search="'+esc(x.prod+" "+x.checkedBy+" "+st[0])+'">'
      +dtNameCell("Mặt hàng",x.prod,"Kiểm bởi "+x.checkedBy+" · "+x.checkTime
        +(waitQty?" · chờ nhập "+fmtQty(waitQty)+" "+x.unit:""))
      +qtyCell("Nhập hôm nay",inQty,x.unit)
      +qtyCell("Xuất hôm nay",outQty,x.unit)
      +qtyCell("Tồn sổ",x.book,x.unit,true)
      +qtyCell("Tồn thực tế",x.real,x.unit,true)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(diff?'<span class="kt-num-neg">'+esc((diff>0?"+":"−")+fmtQty(Math.abs(diff))+" "+x.unit)+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtActsCell(acts)
      +'</tr>';
  }).join("");
  var cur=state.inventory.filter(function(x){return x.prod===open;})[0];
  var detail="";
  if(cur){
    var ins=slipsOf(state.stockIn,cur.prod), outs=slipsOf(state.stockOut,cur.prod);
    var check=state.khoChecks.filter(function(c){return c.prod===cur.prod;})[0];
    var diff=cur.real-cur.book;
    detail=ktDetailPanel(cur.prod,diff?"Chênh lệch chờ giải trình":"Khớp",[
      ["Phiếu nhập hôm nay",ins.length?ins.map(function(x){
        return x.id+" · "+x.qty+" "+x.unit+" · "+x.by+" · "+x.status;}).join(" · "):"Không có phiếu nhập hôm nay"],
      ["Phiếu xuất hôm nay",outs.length?outs.map(function(x){
        return x.id+" · "+x.qty+" "+x.unit+" · "+x.why+" · "+x.by;}).join(" · "):"Không có phiếu xuất hôm nay"],
      ["Kiểm kho",check?check.id+" · sổ "+fmtQty(check.book)+" "+check.unit
        +", thực tế "+fmtQty(check.real)+" "+check.unit+" · "+check.by+" · "+check.status
        :"Chưa có phiếu kiểm hôm nay"],
      ["Tồn sổ / tồn thực tế",fmtQty(cur.book)+" "+cur.unit+" / "+fmtQty(cur.real)+" "+cur.unit],
      ["Chênh lệch",diff?(diff>0?"+":"−")+fmtQty(Math.abs(diff))+" "+cur.unit:"0 "+cur.unit],
      ["Mức tối thiểu",fmtQty(cur.min)+" "+cur.unit
        +(cur.real<cur.min?" · đang dưới mức tối thiểu":"")],
      ["Việc cần làm",diff?"Kho giải trình chênh lệch, Kế toán xác nhận chốt trước khi trừ kho"
        :cur.real<cur.min?"Theo dõi phiếu nhập chờ hàng về, nhập bổ sung khi hàng tới"
        :"Không có việc cần xử lí"],
      ["Kế toán kiểm soát","Bùi Linh"]]);
  }
  return ktTableScreen({
    icon:"box",tone:"green",title:"Kiểm soát kho · 15/12/2026",
    headPill:pill(needCount+" mặt hàng cần xử lí",needCount?"amber":"green"),
    search:"Tìm mặt hàng, tên tài khoản người kiểm…",
    filters:[["all","Tất cả"],["can-xu-li","Cần xử lí"],["khop","Khớp"]],
    empty:"Chưa có mặt hàng nào",
    table:dtTable("Bảng kiểm soát nhập xuất kho theo mặt hàng",
      [["Mặt hàng","dt-left"],["Nhập hôm nay"],["Xuất hôm nay"],["Tồn sổ"],
       ["Tồn thực tế"],["Chênh lệch"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("mặt hàng",state.inventory.length,
        "Đơn vị khác nhau theo mặt hàng nên không cộng chung số lượng")
      +dtCell("Nhập hôm nay","—")+dtCell("Xuất hôm nay","—")
      +dtCell("Tồn sổ","—")+dtCell("Tồn thực tế","—")
      +dtCell("Chênh lệch",ktKhoDiffItems().length+" mặt hàng lệch")
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:detail
  });
};

/* ----- Tổng quan nhân sự ----- */
CUSTOM.ktHrHome=function(){
  var dangLam=state.ktRoster.filter(function(p){return ktStatusOf(p)[2]==="dang-lam";});
  var chuaVao=state.ktRoster.filter(function(p){return ktStatusOf(p)[2]==="chua-vao";});
  var wait=ktLeaveWait(), soon=ktContractSoon();
  var h=ktKpis([
    ["users","Tổng nhân viên",state.ktRoster.length+" <small>người</small>",
      "MKT Ads 1 · Sale 9 · Shopee 1 · Kho 3 · Vận đơn 1 · Ship 5 · Kế toán 1 · Thu ngân 1 · Quản trị & Tối ưu 1 · Admin 1","","",""],
    ["check","Đang làm hôm nay",dangLam.length+" <small>người</small>",
      "Đã vào ca, đang trong giờ làm","","",""],
    ["clock","Chưa vào ca",chuaVao.length+" <small>người</small>",
      chuaVao.map(function(p){return p.name;}).join(", ")+" · ca bắt đầu 14:00","warn","",""],
    ["flag","Nghỉ chờ duyệt",wait.length+" <small>đơn</small>",
      wait.length?wait.map(function(x){return x.name;}).join(", "):"Không còn đơn chờ duyệt",
      wait.length?"warn":"","",""],
    ["file","Hợp đồng sắp hết",soon.length+" <small>người</small>",
      soon.map(function(p){return p.name+" "+p.contractEnd;}).join(" · "),"warn","",""]
  ]);
  h+=ktAttention([
    [wait.length+" đơn nghỉ phép chờ duyệt",
     wait.length?wait.map(function(x){return x.name+" "+x.from;}).join(" · "):"Đã duyệt hết đơn nghỉ",
     "nghi-phep","Duyệt nghỉ phép"],
    ["Hợp đồng Hoàng Thị Quỳnh hết hạn 31/12/2026",
     "Còn 16 ngày · còn thiếu bản sao CCCD trong hồ sơ","hop-dong","Xem hợp đồng"],
    ["Hà Thị Kim chưa đặt PIN đăng nhập",
     "Sale · chưa đặt PIN, chưa cài key POS · nhắc đặt PIN trong hôm nay","nhan-su","Xem nhân sự"]
  ]);
  var deptRows=Object.keys(KT_DEPT_LBL).map(function(k){
    var list=state.ktRoster.filter(function(p){return p.dept===k;});
    var on=list.filter(function(p){return ktStatusOf(p)[2]==="dang-lam";}).length;
    return '<div class="row"><div class="r-main"><span>'+esc(KT_DEPT_LBL[k])
      +'</span></div><div class="r-amt">'+on+"/"+list.length+' đang làm</div></div>';
  }).join("");
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("users")
    +'</span><h3>Nhân sự</h3><button type="button" class="link-btn" data-go="nhan-su">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'+deptRows+'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("clock")
    +'</span><h3>Việc HCNS hôm nay</h3><button type="button" class="link-btn" data-go="cham-cong">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>Chưa vào ca</span></div><div class="r-amt">'
    +chuaVao.length+' người · ca 14:00</div></div>'
    +'<div class="row"><div class="r-main"><span>Đang nghỉ phép</span></div><div class="r-amt">1 người · Hà Thị Kim</div></div>'
    +'<div class="row"><div class="r-main"><span>Hồ sơ còn thiếu giấy tờ</span></div><div class="r-amt">2 người</div></div>'
    +'<div class="row"><div class="r-main"><span>Chưa cài key POS</span></div><div class="r-amt">'
    +state.ktRoster.filter(function(p){return p.key==="Chưa cài";}).length+' người</div></div>'
    +'</div></div></div>';
  return h;
};

/* ----- Nhân sự ----- */
CUSTOM.ktStaff=function(){
  var open=state.ktOpen["nhan-su"];
  var rows=state.ktRoster.map(function(p){
    var st=ktStatusOf(p);
    return '<tr data-cat="'+p.dept+'" data-kt-row="nhan-su|'+esc(p.name)+'"'
      +(open===p.name?' class="kt-open"':"")
      +' data-search="'+esc(p.name+" "+KT_DEPT_LBL[p.dept]+" "+p.role+" "+st[0])+'">'
      +dtNameCell("Nhân viên",p.name,p.role)
      +dtCell("Bộ phận / Vai trò",pill(KT_DEPT_LBL[p.dept],KT_DEPT_TONE[p.dept])
        +'<span class="dt-sub">'+esc(p.role)+'</span>',"dt-left")
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtCell("PIN",pill(p.pin,p.pin==="Đã đặt"?"green":"amber"),"dt-center")
      +dtCell("Key POS",pill(p.key,p.key==="Đã cài"?"green":"grey"),"dt-center")
      +dtActsCell([[open===p.name?"Thu gọn":"Chi tiết","kt-detail","nhan-su|"+p.name,
        open===p.name?"gray":"tinted",open===p.name?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.ktRoster.filter(function(p){return p.name===open;})[0];
  var filters=[["all","Tất cả"]].concat(Object.keys(KT_DEPT_LBL).map(function(k){
    return [k,KT_DEPT_LBL[k]]; }));
  return ktTableScreen({
    icon:"users",tone:"green",title:"Nhân sự",
    headPill:pill(state.ktRoster.length+" người","grey"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:filters,
    empty:"Bộ phận này chưa có nhân sự nào",
    table:dtTable("Bảng nhân sự toàn công ty",
      [["Nhân viên","dt-left"],["Bộ phận / Vai trò","dt-left"],
       ["Trạng thái","dt-center"],["PIN","dt-center"],["Key POS","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",state.ktRoster.length,"Cộng các dòng đang hiện")
      +dtCell("Bộ phận / Vai trò","—","dt-left")+dtCell("Trạng thái","—","dt-center")
      +dtCell("PIN","—","dt-center")+dtCell("Key POS","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,KT_DEPT_LBL[cur.dept]+" · "+cur.role,
      [["Trạng thái hôm nay",ktStatusOf(cur)[0]
        +(cur.in?" · vào ca "+cur.in:"")+(cur.mode?" · "+cur.mode:"")],
       ["PIN đăng nhập",cur.pin],["Key POS",cur.key],
       ["Hợp đồng hết hạn",cur.contractEnd],["Hồ sơ",cur.doc],
       ["Người quản lí hồ sơ","Bùi Linh"]]):""
  });
};

/* ----- Chấm công ----- */
CUSTOM.ktAttendance=function(){
  var counts={all:0,"dang-lam":0,"chua-vao":0,nghi:0};
  state.ktRoster.forEach(function(p){ counts.all++; counts[ktStatusOf(p)[2]]++; });
  var rows=state.ktRoster.map(function(p){
    var st=ktStatusOf(p);
    return '<tr data-cat="'+st[2]+'" data-search="'
      +esc(p.name+" "+KT_DEPT_LBL[p.dept]+" "+p.mode+" "+st[0])+'">'
      +dtNameCell("Nhân viên",p.name,KT_DEPT_LBL[p.dept]+" · "+p.role)
      +dtCell("Hình thức",p.mode?pill(p.mode,
        p.mode==="Online"?"blue":p.mode==="Offline"?"green":"grey"):"—","dt-center")
      +dtCell("Vào ca",p.in?esc(p.in):"—","dt-center")
      +dtCell("Ra ca","—","dt-center")
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtCell("Ghi chú",p.flag?esc(p.flag):"—","dt-left dt-wrap")
      +'</tr>';
  }).join("");
  return ktTableScreen({
    icon:"clock",tone:"teal",title:"Chấm công hôm nay · 15/12/2026",
    headPill:pill(counts["dang-lam"]+" đang làm","green"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:[["all","Tất cả ("+counts.all+")"],
      ["dang-lam","Đang làm ("+counts["dang-lam"]+")"],
      ["chua-vao","Chưa vào ca ("+counts["chua-vao"]+")"],
      ["nghi","Nghỉ ("+counts.nghi+")"]],
    empty:"Chưa có ai ở trạng thái này",
    table:dtTable("Bảng chấm công toàn công ty",
      [["Nhân viên","dt-left"],["Hình thức","dt-center"],["Vào ca","dt-center"],
       ["Ra ca","dt-center"],["Tổng giờ"],["Trạng thái","dt-center"],["Ghi chú","dt-left"]],
      rows,
      '<tr>'+dtTotalName("người",counts.all,"Giờ làm = ra ca − vào ca, thiếu 1 lần nhấn = 0 giờ")
      +dtCell("Hình thức","—","dt-center")+dtCell("Vào ca","—","dt-center")
      +dtCell("Ra ca","—","dt-center")+dtCell("Tổng giờ","—")
      +dtCell("Trạng thái","—","dt-center")+dtCell("Ghi chú","—","dt-left")+'</tr>')
  });
};

/* ----- Lịch làm việc mọi bộ phận ----- */
CUSTOM.ktWeek=function(){
  var dow=["T2","T3","T4","T5","T6","T7","CN"];
  var dates=["15/12","16/12","17/12","18/12","19/12","20/12","21/12"];
  var dept=state.ktWeekDept||"all";
  var list=state.ktRoster.filter(function(p){return dept==="all"||p.dept===dept;});
  function modesOf(p){
    if(p.dept==="sale"&&state.scheduleWeek[p.name]) return state.scheduleWeek[p.name];
    if(p.dept==="ship") return ["cty","cty","cty","cty","cty","cty","off"];
    if(p.dept==="kho") return ["cty","cty","cty","cty","cty","online","off"];
    return ["cty","cty","cty","cty","cty","off","off"];
  }
  var chips='<div class="filter-row" role="group" aria-label="Lọc lịch theo bộ phận">'
    +[["all","Tất cả bộ phận"]].concat(Object.keys(KT_DEPT_LBL).map(function(k){
        return [k,KT_DEPT_LBL[k]]; }))
      .map(function(f){
        return '<button type="button" class="fchip" data-act="kt-week-dept" data-arg="'
          +f[0]+'" aria-pressed="'+(dept===f[0])+'">'+esc(f[1])+'</button>';
      }).join("")+'</div>';
  var h=chips+'<div class="panel"><div class="panel-head"><span class="chip blue">'
    +ic("cal")+'</span><h3>Lịch làm việc · tuần 15/12–21/12/2026</h3>'
    +pill(list.length+" người","grey")+'</div>'
    +'<div class="cal-legend" style="margin-bottom:8px">'
    +'<span class="lg"><span class="sw cty"></span>Offline</span>'
    +'<span class="lg"><span class="sw online"></span>Online</span>'
    +'<span class="lg"><span class="sw off"></span>Nghỉ</span></div>'
    +'<div class="kt-week-wrap"><table class="week-table" aria-label="Lịch làm việc mọi bộ phận tuần 15 đến 21 tháng 12">'
    +'<thead><tr><th class="wk-name" scope="col">Nhân viên · bộ phận</th>'
    +dates.map(function(d,i){
      return '<th scope="col"'+(i===0?' class="today"':"")+'>'+dow[i]+'<br>'+d
        +(i===0?'<br>Hôm nay':"")+'</th>';
    }).join("")+'</tr></thead><tbody>';
  list.forEach(function(p){
    var modes=modesOf(p);
    h+='<tr><td class="wk-name"><b>'+esc(p.name)+'</b><span>'
      +esc(KT_DEPT_LBL[p.dept]+" · "+p.role)+'</span></td>'
      +modes.map(function(m,i){
        return '<td class="wk-cell '+m+(i===0?" today":"")+'" aria-label="'
          +esc(p.name+" "+dow[i]+" "+dates[i]+": "+modeLabel(m))+'">'
          +'<span class="wk-full">'+modeLabel(m)+'</span>'
          +'<span class="wk-short">'+(m==="cty"?"Offline":modeLabel(m))+'</span></td>';
      }).join("")+'</tr>';
  });
  h+='</tbody><tfoot><tr><td class="wk-name"><b>TỔNG · '+list.length+' người</b>'
    +'<span>Đếm theo từng ngày</span></td>'
    +dates.map(function(d,i){
      var cty=0,online=0,off=0;
      list.forEach(function(p){
        var m=modesOf(p)[i];
        if(m==="cty") cty++; else if(m==="online") online++; else off++;
      });
      return '<td>Offline '+cty+'<br>Online '+online+'<br>Nghỉ '+off+'</td>';
    }).join("")+'</tr></tfoot></table></div></div>';
  return h;
};

/* ----- Nghỉ phép ----- */
CUSTOM.ktLeave=function(){
  var rows=state.ktLeave.map(function(x){
    var cat=x.st==="Chờ duyệt"?"cho-duyet":x.st==="Đã duyệt"?"da-duyet":"tu-choi";
    var acts=x.st==="Chờ duyệt"
      ?[["Duyệt","kt-leave-ok",x.id,"primary","check"],
        ["Từ chối","kt-leave-no",x.id,"danger-tinted","x"]]
      :[["Chi tiết","kt-detail","nghi-phep|"+x.id,"tinted","eye"]];
    return '<tr data-cat="'+cat+'" data-kt-row="nghi-phep|'+x.id+'"'
      +(state.ktOpen["nghi-phep"]===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+KT_DEPT_LBL[x.dept]+" "+x.reason+" "+x.st)
      +'" data-days="'+x.days+'">'
      +dtNameCell("Nhân viên",x.name,KT_DEPT_LBL[x.dept])
      +dtCell("Giờ nghỉ",esc(x.from===x.to?x.from:x.from+" – "+x.to),"dt-center")
      +dtCell("Số ngày",x.days+" ngày")
      +dtCell("Lý do",esc(x.reason),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(x.st,
        x.st==="Chờ duyệt"?"amber":x.st==="Đã duyệt"?"green":"red"),"dt-center")
      +dtCell("Người duyệt",x.by?esc(x.by):"—","dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var cur=state.ktLeave.filter(function(x){return x.id===state.ktOpen["nghi-phep"];})[0];
  return ktTableScreen({
    icon:"flag",tone:"orange",title:"Đơn nghỉ phép",
    headPill:pill(ktLeaveWait().length+" chờ duyệt","amber"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:[["all","Tất cả"],["cho-duyet","Chờ duyệt"],["da-duyet","Đã duyệt"],["tu-choi","Từ chối"]],
    empty:"Chưa có đơn nghỉ nào",
    table:dtTable("Bảng đơn nghỉ phép",
      [["Nhân viên","dt-left"],["Giờ nghỉ","dt-center"],["Số ngày"],
       ["Lý do","dt-left"],["Trạng thái","dt-center"],["Người duyệt","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("đơn",state.ktLeave.length,"Cộng các dòng đang hiện")
      +dtCell("Giờ nghỉ","—","dt-center")
      +'<td class="dt-num" data-label="Số ngày" data-total="days" data-total-format="ngay">'
      +ktSum(state.ktLeave,"days")+' ngày</td>'
      +dtCell("Lý do","—","dt-left")+dtCell("Trạng thái","—","dt-center")
      +dtCell("Người duyệt","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel("Đơn nghỉ của "+cur.name,cur.st,
      [["Bộ phận",KT_DEPT_LBL[cur.dept]],
       ["Giờ nghỉ",cur.from===cur.to?cur.from:cur.from+" – "+cur.to],
       ["Số ngày",cur.days+" ngày"],["Lý do",cur.reason],
       ["Người duyệt",cur.by||"Chưa duyệt"]]):""
  });
};

/* ----- Hợp đồng & hồ sơ ----- */
CUSTOM.ktContract=function(){
  var soon={"31/12/2026":"Còn 16 ngày","15/01/2027":"Còn 31 ngày","31/01/2027":"Còn 47 ngày"};
  var rows=state.ktRoster.map(function(p){
    var isSoon=soon[p.contractEnd]!=null&&p.contractEnd!=="31/01/2027";
    var cat=isSoon?"sap-het":p.doc!=="Đủ hồ sơ"?"thieu-ho-so":"on-dinh";
    return '<tr data-cat="'+cat+'" data-kt-row="hop-dong|'+esc(p.name)+'"'
      +(state.ktOpen["hop-dong"]===p.name?' class="kt-open"':"")
      +' data-search="'+esc(p.name+" "+KT_DEPT_LBL[p.dept]+" "+p.contractEnd+" "+p.doc)+'">'
      +dtNameCell("Nhân viên",p.name,KT_DEPT_LBL[p.dept]+" · "+p.role)
      +dtCell("Loại hợp đồng",p.contractEnd==="—"?"—":"Xác định thời hạn","dt-center")
      +dtCell("Hết hạn",esc(p.contractEnd),"dt-center")
      +dtCell("Còn lại",soon[p.contractEnd]?pill(soon[p.contractEnd],
        p.contractEnd==="31/12/2026"?"red":"amber"):"—","dt-center")
      +dtCell("Hồ sơ",pill(p.doc,p.doc==="Đủ hồ sơ"?"green":"amber"),"dt-center")
      +dtActsCell([[state.ktOpen["hop-dong"]===p.name?"Thu gọn":"Chi tiết","kt-detail","hop-dong|"+p.name,
        state.ktOpen["hop-dong"]===p.name?"gray":"tinted",
        state.ktOpen["hop-dong"]===p.name?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.ktRoster.filter(function(p){return p.name===state.ktOpen["hop-dong"];})[0];
  return ktTableScreen({
    icon:"file",tone:"blue",title:"Hợp đồng & hồ sơ",
    headPill:pill(ktContractSoon().length+" sắp hết hạn","amber"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:[["all","Tất cả"],["sap-het","Sắp hết hạn"],["thieu-ho-so","Thiếu hồ sơ"],["on-dinh","Ổn định"]],
    empty:"Chưa có hợp đồng nào",
    table:dtTable("Bảng hợp đồng và hồ sơ nhân sự",
      [["Nhân viên","dt-left"],["Loại hợp đồng","dt-center"],["Hết hạn","dt-center"],
       ["Còn lại","dt-center"],["Hồ sơ","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",state.ktRoster.length,"Nhắc gia hạn trước 45 ngày")
      +dtCell("Loại hợp đồng","—","dt-center")+dtCell("Hết hạn","—","dt-center")
      +dtCell("Còn lại","—","dt-center")+dtCell("Hồ sơ","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel("Hợp đồng của "+cur.name,KT_DEPT_LBL[cur.dept]+" · "+cur.role,
      [["Loại hợp đồng",cur.contractEnd==="—"?"—":"Xác định thời hạn"],
       ["Hết hạn",cur.contractEnd],
       ["Còn lại",soon[cur.contractEnd]||"Còn dài"],
       ["Hồ sơ",cur.doc],
       ["Việc cần làm",cur.doc!=="Đủ hồ sơ"?"Bổ sung "+cur.doc.replace("Thiếu ","").toLowerCase()+" trước khi gia hạn"
         :soon[cur.contractEnd]?"Chuẩn bị gia hạn hợp đồng":"Theo dõi định kỳ"],
       ["Người quản lí hồ sơ","Bùi Linh"]]):""
  });
};

/* ----- Lương thưởng/phạt ----- */
/* Lương HCNS: cột Phạt lấy đúng tổng phạt chưa nộp từ
   lỗi đã ghi của từng người (personErrors), bấm khoản
   phạt mở chi tiết lỗi ngay dưới dòng. */
CUSTOM.ktSalary=function(){
  var open=state.ktOpen["luong"];
  function fineOf(x){
    return typeof unpaidFine==="function"?unpaidFine(x.name):x.fine;
  }
  function errsOf(x){
    return typeof personErrors==="function"?personErrors(x.name):[];
  }
  var rows=state.ktSalary.map(function(x){
    var errs=errsOf(x), fine=fineOf(x);
    x.fine=fine;
    var net=x.base+x.bonus-fine;
    var st=fine>0?"Còn phạt chưa nộp"
      :(x.st==="Còn phạt chưa nộp"?"Đã chi":x.st);
    var tone=fine>0?"amber":(st==="Đã chi"?"green":x.tone);
    var fineCell;
    if(errs.length){
      var main=fine?'<span class="kt-num-neg">'
          +esc(fmtMoney(fine))+'</span>'
        :'<span class="fine-zero">—</span>';
      fineCell='<button type="button" class="fine-link" '
        +'data-act="kt-detail" data-arg="luong|'+x.id+'" '
        +'aria-expanded="'+(open===x.id)+'" '
        +'aria-label="Xem chi tiết lỗi phạt của '+esc(x.name)+'">'
        +main+'<span class="fine-sub">'+errs.length+' lỗi'
        +(fine?" · "+errs.filter(function(e){
            return e.fine&&!e.paid; }).length+" chưa nộp":"")
        +' · chi tiết</span></button>';
    }else fineCell="—";
    return '<tr data-cat="'+x.dept+'" data-kt-row="luong|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+KT_DEPT_LBL[x.dept]+" "+st
        +" phạt lỗi "+errs.map(function(e){return e.code;}).join(" "))
      +'" data-base="'+x.base+'" data-bonus="'+x.bonus
      +'" data-fine="'+fine+'" data-net="'+net+'">'
      +dtNameCell("Nhân viên",x.name,KT_DEPT_LBL[x.dept])
      +ktMoneyCell("Lương cơ bản",x.base)
      +ktMoneyCell("Thưởng",x.bonus)
      +'<td class="dt-num" data-label="Phạt">'+fineCell+'</td>'
      +ktMoneyCell("Thực nhận",net)
      +dtCell("Trạng thái",pill(st,tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail",
        "luong|"+x.id,open===x.id?"gray":"tinted",
        open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.ktSalary.filter(function(x){return x.id===open;})[0];
  var totalFine=state.ktSalary.reduce(function(t,x){
    return t+fineOf(x); },0);
  var finePeople=state.ktSalary.filter(function(x){
    return fineOf(x)>0; }).length;
  var filters=[["all","Tất cả"]].concat(
    ["sale","kho","vandon","ship","ketoan","thungan"]
      .map(function(k){return [k,KT_DEPT_LBL[k]];}));
  function detailHTML(x){
    var errs=errsOf(x), fine=fineOf(x);
    var paid=errs.reduce(function(t,e){
      return t+(e.paid?e.fine:0); },0);
    var head='<div class="panel kt-detail"><div class="panel-head">'
      +'<span class="chip red">'+ic("alert")+'</span>'
      +'<h3>Lỗi &amp; phạt của '+esc(x.name)+'</h3>'
      +pill(KT_DEPT_LBL[x.dept],"grey")
      +(fine?pill("Còn phạt chưa nộp "+fmtMoney(fine),"amber")
        :pill("Không còn phạt chưa nộp","green"))
      +'</div>'
      +[["Lương cơ bản",fmtMoney(x.base)],
        ["Thưởng",fmtMoney(x.bonus)],
        ["Phạt chưa nộp",fine?fmtMoney(fine):"0đ"],
        ["Thực nhận",fmtMoney(x.base+x.bonus-fine)],
        ["Người lập bảng lương","Bùi Linh"]]
        .map(function(r){
          return '<div class="d-row"><span>'+esc(r[0])
            +'</span><b>'+esc(r[1])+'</b></div>';
        }).join("");
    if(!errs.length)
      return head+'<div class="d-row"><span>Lỗi đã ghi</span>'
        +'<b>Chưa ghi lỗi nào</b></div></div>';
    var erows=errs.map(function(e){
      var info=typeof errInfo==="function"?errInfo(e.code)
        :[e.code,e.code,"",e.fine];
      var st=!e.fine?pill("Nhắc nhở","grey")
        :e.paid?pill("Đã nộp","green"):pill("Chưa nộp","amber");
      return '<tr>'
        +dtCell("Mã lỗi",'<b>'+esc(e.code)+'</b> · '
          +esc(info[1]||e.code),"dt-left dt-wrap")
        +dtCell("Ngày",esc(e.time||"—"),"dt-center")
        +dtCell("Nội dung",esc(e.note||"—"),"dt-left dt-wrap")
        +dtCell("Người ghi",esc(e.by||"—"),"dt-left dt-wrap")
        +dtCell("Số tiền",e.fine?esc(fmtMoney(e.fine))
          :"Nhắc nhở","dt-num")
        +dtCell("Trạng thái",st,"dt-center")+'</tr>';
    }).join("");
    var foot='<tr>'+dtTotalName("lỗi",errs.length,
        "Đã nộp "+fmtMoney(paid)
        +" · khớp cột Phạt ở dòng trên")
      +dtCell("Ngày","—","dt-center")
      +dtCell("Nội dung","—","dt-left")
      +dtCell("Người ghi","—","dt-left")
      +'<td class="dt-num" data-label="Số tiền">'
      +esc(fmtMoney(fine))+'</td>'
      +dtCell("Trạng thái",fine?pill("Chưa nộp","amber")
        :pill("Đã đủ","green"),"dt-center")+'</tr>';
    return head+dtTable("Chi tiết lỗi phạt của "+x.name,
      [["Mã lỗi","dt-left"],["Ngày","dt-center"],
       ["Nội dung","dt-left"],["Người ghi","dt-left"],
       ["Số tiền"],["Trạng thái","dt-center"]],
      erows,foot)+'</div>';
  }
  return ktTableScreen({
    icon:"money",tone:"green",title:"Lương kỳ 11/2026",
    headPill:pill(state.ktSalary.length+" người","grey")
      +(totalFine?pill(finePeople+" người còn phạt "
        +fmtMoney(totalFine),"amber"):""),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:filters,
    empty:"Bộ phận này chưa có bảng lương",
    table:dtTable("Bảng lương thưởng phạt kỳ 11/2026",
      [["Nhân viên","dt-left"],["Lương cơ bản"],["Thưởng"],["Phạt"],
       ["Thực nhận"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",state.ktSalary.length,
        "Thực nhận = lương cơ bản + thưởng − phạt chưa nộp")
      +'<td class="dt-num" data-label="Lương cơ bản" data-total="base" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktSalary,"base")))+'</td>'
      +'<td class="dt-num" data-label="Thưởng" data-total="bonus" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktSalary,"bonus")))+'</td>'
      +'<td class="dt-num" data-label="Phạt" data-total="fine" data-total-format="money">'
      +esc(fmtMoney(totalFine))+'</td>'
      +'<td class="dt-num" data-label="Thực nhận" data-total="net" data-total-format="money">'
      +esc(fmtMoney(state.ktSalary.reduce(function(t,x){
          return t+x.base+x.bonus-fineOf(x); },0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>')
      +'</div>',
    detail:cur?detailHTML(cur):""
  });
};

/* ----- Thu ngân: dữ liệu riêng, số khớp COD và phí ship của Kế toán ----- */
state.tnTien=[
  {id:"tm1",name:"Tiền mặt tại quầy",cat:"tien-mat",catLbl:"Tiền mặt",src:"Khách mua tại cửa hàng",count:"—",amount:2418000,st:"Đã kiểm đếm",tone:"green",
   detail:[["Nguồn thu","Tiền mặt khách mua tại cửa hàng"],["Người bàn giao","Vũ Thùy Linh"],["Chứng từ","Phiếu thu PT-1512-03"],["Người thu","Thu ngân trực ca"]]},
  {id:"tm2",name:"Quỹ tiền mặt đầu ca",cat:"tien-mat",catLbl:"Tiền mặt",src:"Bàn giao ca sáng 07:30",count:"—",amount:2000000,st:"Đã bàn giao",tone:"blue",
   detail:[["Nội dung","Quỹ tiền mặt tại quầy đầu ca, dùng trả phí ship book và hoàn tiền khách"],["Bàn giao lúc","07:30 · ca sáng"],["Người nhận","Thu ngân trực ca"]]},
  {id:"ck1",name:"Chuyển khoản khách hàng",cat:"chuyen-khoan",catLbl:"Chuyển khoản",src:"Khách chuyển khoản trước khi giao",count:"41 giao dịch",amount:16920580,st:"Đã đối chiếu sao kê",tone:"green",
   detail:[["Nguồn thu","Khách chuyển khoản vào tài khoản công ty"],["Số giao dịch","41 giao dịch trong buổi sáng"],["Chứng từ","Sao kê ngân hàng 11:40"],["Người đối chiếu","Thu ngân trực ca"]]},
  {id:"ck2",name:"COD ship nộp vào tài khoản công ty",cat:"chuyen-khoan",catLbl:"Chuyển khoản",src:"Ship nhà nộp COD theo bill",count:"5 ship",amount:25602500,st:"Còn thiếu 2.960.000đ",tone:"amber",
   detail:[["COD cần nộp","28.562.500đ"],["Đã nộp","25.602.500đ"],["Còn thiếu","2.960.000đ · Nguyễn Bá Dần 1.460.000đ, Nguyễn Xuân Hoàng 1.500.000đ"],["Hạn bổ sung","Trước 22:00 hôm nay"],["Người đối chiếu","Thu ngân trực ca"]]},
  {id:"ck3",name:"Thu công nợ khách sỉ",cat:"chuyen-khoan",catLbl:"Chuyển khoản",src:"Nhà hàng khách sỉ trả một phần",count:"1 giao dịch",amount:900000,st:"Còn nợ 12.450.000đ",tone:"amber",
   detail:[["Đối tượng","Nhà hàng khách sỉ"],["Đã thu","900.000đ"],["Còn cần thu","12.450.000đ · hạn 20/12/2026 · Kế toán theo dõi"],["Người thu","Thu ngân trực ca"]]}
];
state.tnDoiSoat=[
  {id:"ds1",name:"COD ship nộp",sys:28562500,real:25602500,st:"Còn thiếu",tone:"amber",
   detail:[["Số hệ thống","28.562.500đ COD cần nộp theo bill"],["Thực tế đã nộp","25.602.500đ vào tài khoản công ty"],["Còn thiếu","2.960.000đ · Nguyễn Bá Dần 1.460.000đ, Nguyễn Xuân Hoàng 1.500.000đ"],["Việc cần làm","Nhắc 2 ship bổ sung đủ trước 22:00, phí ship trả riêng không trừ vào COD"],["Người đối soát","Thu ngân trực ca"]]},
  {id:"ds2",name:"Tiền mặt tại quầy",sys:2418000,real:2418000,st:"Khớp",tone:"green",
   detail:[["Số hệ thống","2.418.000đ phiếu thu tiền mặt"],["Thực tế kiểm đếm","2.418.000đ"],["Chênh lệch","0đ"],["Người đối soát","Thu ngân trực ca"]]},
  {id:"ds3",name:"Chuyển khoản khách hàng",sys:16920580,real:16920580,st:"Khớp",tone:"green",
   detail:[["Số hệ thống","16.920.580đ · 41 giao dịch"],["Sao kê ngân hàng","16.920.580đ"],["Chênh lệch","0đ"],["Người đối soát","Thu ngân trực ca"]]},
  {id:"ds4",name:"Phí ship tại quầy",sys:1645500,real:1285000,st:"Còn cần trả",tone:"amber",
   detail:[["Phí book thực tế đối tác","1.645.500đ"],["Đã trả tại quầy","1.285.000đ"],["Còn cần trả","360.500đ · Ahamove 322.500đ, GrabExpress 38.000đ"],["Việc cần làm","Trả nốt tại quầy ngay khi đối tác giao xong, ghi rõ đơn vị"],["Người đối soát","Thu ngân trực ca"]]},
  {id:"ds5",name:"Hoàn tiền khách hủy đơn",sys:860000,real:860000,st:"Khớp",tone:"green",
   detail:[["Đơn hàng","#251102 khách hủy trước giao"],["Đã hoàn","860.000đ chuyển khoản"],["Người duyệt","June (Admin)"],["Người đối soát","Thu ngân trực ca"]]}
];
state.tnPhiQuay=[
  {id:"pq1",name:"SHIP NỘI THÀNH",type:"Đối tác",orders:12,feeBook:565000,paid:565000,st:"Đã trả đủ tại quầy",tone:"green",
   detail:[["Đơn hôm nay","12 đơn"],["Phí book thực tế","565.000đ"],["Đã trả tại quầy","565.000đ · trả ngay sau giao"],["Còn cần trả","0đ"],["Người trả","Thu ngân trực ca"]]},
  {id:"pq2",name:"Ahamove",type:"Đối tác",orders:15,feeBook:742500,paid:420000,st:"Còn cần trả",tone:"amber",
   detail:[["Đơn hôm nay","15 đơn"],["Phí book thực tế","742.500đ"],["Đã trả tại quầy","420.000đ"],["Còn cần trả","322.500đ · trả nốt khi đối tác giao xong các đơn còn lại"],["Người trả","Thu ngân trực ca"]]},
  {id:"pq3",name:"GrabExpress",type:"Đối tác",orders:8,feeBook:338000,paid:300000,st:"Còn cần trả",tone:"amber",
   detail:[["Đơn hôm nay","8 đơn"],["Phí book thực tế","338.000đ"],["Đã trả tại quầy","300.000đ"],["Còn cần trả","38.000đ"],["Người trả","Thu ngân trực ca"]]},
  {id:"pq4",name:"SHIP VITOT",type:"Ship nhà",orders:54,feeBook:2160000,paid:0,st:"Trả ngày hôm sau",tone:"blue",
   detail:[["Đơn hôm nay","54 đơn"],["Phí ship nhà","2.160.000đ"],["Đã trả tại quầy","0đ · phí ship nhà trả ngày hôm sau, không trả tại quầy"],["Người theo dõi","Thu ngân trực ca"]]}
];
state.tnCa=[
  {id:"ca1",name:"Ca sáng 15/12 · 07:30–15:00",by:"Thu ngân trực ca",thu:26450000,cod:14820000,tienMat:1540000,chuyenKhoan:10090000,phiQuay:760000,st:"Đã bàn giao",tone:"green"},
  {id:"ca2",name:"Ca chiều 15/12 · 15:00–22:00",by:"Thu ngân trực ca",thu:18491080,cod:10782500,tienMat:878000,chuyenKhoan:6830580,phiQuay:525000,st:"Đang trong ca",tone:"blue"},
  {id:"ca3",name:"Cả ngày 14/12",by:"Thu ngân trực ca",thu:41985000,cod:24120000,tienMat:2865000,chuyenKhoan:15000000,phiQuay:1190000,st:"Đã chốt",tone:"green"},
  {id:"ca4",name:"Cả ngày 13/12",by:"Thu ngân trực ca",thu:44710000,cod:25940000,tienMat:3120000,chuyenKhoan:15650000,phiQuay:1245000,st:"Đã chốt",tone:"green"}
];
function tnCodThieu(){ return state.ktCod.reduce(function(t,x){return t+(x.must-x.paid);},0); }
function tnPhiConTra(){
  return state.tnPhiQuay.filter(function(x){return x.type==="Đối tác";})
    .reduce(function(t,x){return t+(x.feeBook-x.paid);},0);
}

/* ----- Tổng quan thu tiền ----- */
CUSTOM.tnHome=function(){
  var codPaid=ktSum(state.ktCod,"paid"), codThieu=tnCodThieu();
  var shipThieu=state.ktCod.filter(function(x){return x.must>x.paid;}).length;
  var tienMat=2418000, chuyenKhoan=16920580;
  var phiPaid=ktSum(state.tnPhiQuay,"paid"), phiCon=tnPhiConTra();
  var h=ktKpis([
    ["money","Tổng thu",fmtMoney(codPaid+tienMat+chuyenKhoan).replace("đ","<small>đ</small>"),
      "COD ship nộp, tiền mặt tại quầy và chuyển khoản khách","","",""],
    ["receipt","COD ship đã nộp",fmtMoney(codPaid).replace("đ","<small>đ</small>"),
      "Còn thiếu "+fmtMoney(codThieu)+" của "+shipThieu+" ship · hạn 22:00","warn","",""],
    ["wallet","Tiền mặt tại quầy",fmtMoney(tienMat).replace("đ","<small>đ</small>"),
      "Đã kiểm đếm · quỹ đầu ca 2.000.000đ","","",""],
    ["check","Chuyển khoản khách",fmtMoney(chuyenKhoan).replace("đ","<small>đ</small>"),
      "41 giao dịch · đã đối chiếu sao kê","","",""],
    ["truck","Phí ship tại quầy",fmtMoney(phiPaid).replace("đ","<small>đ</small>"),
      "Còn cần trả "+fmtMoney(phiCon)+" cho đối tác","warn","",""]
  ]);
  h+=ktAttention([
    ["COD còn thiếu "+fmtMoney(codThieu)+" của "+shipThieu+" ship",
     "Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · chốt trước 22:00",
     "cod-ship-nop","Xem COD ship nộp"],
    ["Phí ship book còn cần trả tại quầy "+fmtMoney(phiCon),
     "Ahamove còn 322.500đ · GrabExpress còn 38.000đ · trả ngay sau giao",
     "phi-ship-quay","Xem phí trả quầy"],
    ["Đối soát cuối ngày chưa chốt",
     "Tiền mặt và chuyển khoản đã khớp · còn COD thiếu và phí chưa trả đủ",
     "doi-soat-cuoi-ngay","Đối soát cuối ngày"]
  ]);
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("money")
    +'</span><h3>Thu theo nguồn</h3><button type="button" class="link-btn" data-go="tien-mat-chuyen-khoan">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>COD ship nộp vào tài khoản công ty</span></div><div class="r-amt">'
    +esc(fmtMoney(codPaid))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Chuyển khoản khách hàng</span></div><div class="r-amt">'
    +esc(fmtMoney(chuyenKhoan))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Tiền mặt tại quầy</span></div><div class="r-amt">'
    +esc(fmtMoney(tienMat))+'</div></div>'
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("check")
    +'</span><h3>Việc cuối ca</h3><button type="button" class="link-btn" data-go="bao-cao-ca">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>Ship đã nộp đủ COD</span></div><div class="r-amt">'
    +(state.ktCod.length-shipThieu)+"/"+state.ktCod.length+' ship</div></div>'
    +'<div class="row"><div class="r-main"><span>Đối tác đã trả đủ phí tại quầy</span></div><div class="r-amt">1/3 đơn vị</div></div>'
    +'<div class="row"><div class="r-main"><span>Ca chiều đang thu</span></div><div class="r-amt">15:00–22:00</div></div>'
    +'</div></div></div>';
  return h;
};

/* ----- COD ship nộp (cùng bảng đối soát COD với Kế toán) ----- */
CUSTOM.tnCod=function(){ return CUSTOM.ktCod("COD ship nộp · 15/12/2026"); };

/* ----- Tiền mặt · CK ----- */
CUSTOM.tnTien=function(){
  var open=state.ktOpen["tien-mat-chuyen-khoan"];
  var rows=state.tnTien.map(function(x){
    return '<tr data-cat="'+x.cat+'" data-kt-row="tien-mat-chuyen-khoan|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.catLbl+" "+x.src+" "+x.st)
      +'" data-amount="'+x.amount+'">'
      +dtNameCell("Khoản thu",x.name,x.src)
      +dtCell("Hình thức",pill(x.catLbl,x.cat==="tien-mat"?"green":"blue"),"dt-center")
      +dtCell("Số giao dịch",esc(x.count),"dt-center")
      +ktMoneyCell("Số tiền",x.amount)
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","tien-mat-chuyen-khoan|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnTien.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"money",tone:"green",title:"Tiền mặt · CK · 15/12/2026",
    headPill:pill(state.tnTien.length+" khoản","grey"),
    search:"Tìm khoản thu, nguồn thu…",
    filters:[["all","Tất cả"],["tien-mat","Tiền mặt"],["chuyen-khoan","Chuyển khoản"]],
    empty:"Chưa có khoản thu nào",
    table:dtTable("Bảng tiền mặt và chuyển khoản tại quầy",
      [["Khoản thu","dt-left"],["Hình thức","dt-center"],["Số giao dịch","dt-center"],
       ["Số tiền"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("khoản",state.tnTien.length,"Cộng các dòng đang hiện")
      +dtCell("Hình thức","—","dt-center")+dtCell("Số giao dịch","—","dt-center")
      +'<td class="dt-num" data-label="Số tiền" data-total="amount" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnTien,"amount")))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.catLbl,
      [["Số tiền",fmtMoney(cur.amount)],["Trạng thái",cur.st]].concat(cur.detail)):""
  });
};

/* ----- Đối soát cuối ngày ----- */
CUSTOM.tnDoiSoat=function(){
  var open=state.ktOpen["doi-soat-cuoi-ngay"];
  var rows=state.tnDoiSoat.map(function(x){
    var lech=x.real-x.sys;
    return '<tr data-cat="'+(lech?"con-lech":"khop")+'" data-kt-row="doi-soat-cuoi-ngay|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.st)+'" data-sys="'+x.sys
      +'" data-real="'+x.real+'" data-lech="'+lech+'">'
      +dtNameCell("Hạng mục",x.name,"Đối soát cuối ngày 15/12/2026")
      +ktMoneyCell("Số hệ thống",x.sys)
      +ktMoneyCell("Thực tế",x.real)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(lech?'<span class="kt-num-neg">'+esc(ktSigned(lech))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","doi-soat-cuoi-ngay|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnDoiSoat.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"check",tone:"green",title:"Đối soát cuối ngày · 15/12/2026",
    headPill:pill("Chưa chốt","amber"),
    search:"Tìm hạng mục đối soát…",
    filters:[["all","Tất cả"],["khop","Đã khớp"],["con-lech","Còn lệch"]],
    empty:"Chưa có hạng mục đối soát nào",
    table:dtTable("Bảng đối soát cuối ngày của Thu ngân",
      [["Hạng mục","dt-left"],["Số hệ thống"],["Thực tế"],["Chênh lệch"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("hạng mục",state.tnDoiSoat.length,"Chênh lệch = thực tế − số hệ thống")
      +'<td class="dt-num" data-label="Số hệ thống" data-total="sys" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnDoiSoat,"sys")))+'</td>'
      +'<td class="dt-num" data-label="Thực tế" data-total="real" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnDoiSoat,"real")))+'</td>'
      +'<td class="dt-num" data-label="Chênh lệch" data-total="lech" data-total-format="money">'
      +esc(fmtMoney(state.tnDoiSoat.reduce(function(t,x){return t+(x.real-x.sys);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.st,cur.detail):""
  });
};

/* ----- Phí ship tại quầy ----- */
CUSTOM.tnPhiQuay=function(){
  var open=state.ktOpen["phi-ship-quay"];
  var rows=state.tnPhiQuay.map(function(x){
    var con=x.feeBook-x.paid;
    return '<tr data-cat="'+(x.type==="Ship nhà"?"ship-nha":"doi-tac")
      +'" data-kt-row="phi-ship-quay|'+x.id+'"'+(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.type+" "+x.st)+'" data-orders="'+x.orders
      +'" data-feebook="'+x.feeBook+'" data-paid="'+x.paid+'" data-con="'+con+'">'
      +dtNameCell("Đơn vị",x.name,x.type)
      +dtCell("Tổng đơn",x.orders+" đơn")
      +ktMoneyCell("Phí book thực tế",x.feeBook)
      +ktMoneyCell("Đã trả tại quầy",x.paid)
      +'<td class="dt-num" data-label="Còn cần trả">'
      +(con?'<span class="kt-num-neg">'+esc(fmtMoney(con))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","phi-ship-quay|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnPhiQuay.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"truck",tone:"green",title:"Phí ship tại quầy · 15/12/2026",
    headPill:pill("Còn cần trả "+fmtMoney(tnPhiConTra()),"amber"),
    search:"Tìm đơn vị giao hàng…",
    filters:[["all","Tất cả"],["doi-tac","Đối tác"],["ship-nha","Ship nhà"]],
    empty:"Chưa có đơn vị giao nào",
    table:dtTable("Bảng phí ship book trả tại quầy",
      [["Đơn vị","dt-left"],["Tổng đơn"],["Phí book thực tế"],
       ["Đã trả tại quầy"],["Còn cần trả"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("đơn vị",state.tnPhiQuay.length,
        "Phí book đối tác trả tại quầy ngay sau giao · phí ship nhà trả ngày hôm sau")
      +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'
      +ktSum(state.tnPhiQuay,"orders")+' đơn</td>'
      +'<td class="dt-num" data-label="Phí book thực tế" data-total="feebook" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnPhiQuay,"feeBook")))+'</td>'
      +'<td class="dt-num" data-label="Đã trả tại quầy" data-total="paid" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnPhiQuay,"paid")))+'</td>'
      +'<td class="dt-num" data-label="Còn cần trả" data-total="con" data-total-format="money">'
      +esc(fmtMoney(state.tnPhiQuay.reduce(function(t,x){return t+(x.feeBook-x.paid);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name+" — phí trả tại quầy",cur.type,cur.detail):""
  });
};

/* ----- Báo cáo ca ----- */
CUSTOM.tnCa=function(){
  var open=state.ktOpen["bao-cao-ca"];
  var rows=state.tnCa.map(function(x){
    return '<tr data-kt-row="bao-cao-ca|'+x.id+'"'+(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.by+" "+x.st)+'" data-thu="'+x.thu
      +'" data-cod="'+x.cod+'" data-tienmat="'+x.tienMat
      +'" data-chuyenkhoan="'+x.chuyenKhoan+'" data-phiquay="'+x.phiQuay+'">'
      +dtNameCell("Ca",x.name,x.by)
      +ktMoneyCell("Tổng thu",x.thu)
      +ktMoneyCell("COD ship nộp",x.cod)
      +ktMoneyCell("Tiền mặt",x.tienMat)
      +ktMoneyCell("Chuyển khoản",x.chuyenKhoan)
      +ktMoneyCell("Phí trả tại quầy",x.phiQuay)
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","bao-cao-ca|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnCa.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"chart",tone:"green",title:"Báo cáo ca thu ngân",
    headPill:pill(state.tnCa.length+" ca","grey"),
    search:"Tìm theo ca, tên tài khoản thu ngân…",
    empty:"Chưa có báo cáo ca nào",
    table:dtTable("Bảng báo cáo ca thu ngân",
      [["Ca","dt-left"],["Tổng thu"],["COD ship nộp"],["Tiền mặt"],
       ["Chuyển khoản"],["Phí trả tại quầy"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("ca",state.tnCa.length,"Tổng thu = COD ship nộp + tiền mặt + chuyển khoản")
      +'<td class="dt-num" data-label="Tổng thu" data-total="thu" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"thu")))+'</td>'
      +'<td class="dt-num" data-label="COD ship nộp" data-total="cod" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"cod")))+'</td>'
      +'<td class="dt-num" data-label="Tiền mặt" data-total="tienmat" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"tienMat")))+'</td>'
      +'<td class="dt-num" data-label="Chuyển khoản" data-total="chuyenkhoan" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"chuyenKhoan")))+'</td>'
      +'<td class="dt-num" data-label="Phí trả tại quầy" data-total="phiquay" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"phiQuay")))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.st,
      [["Tổng thu",fmtMoney(cur.thu)],["COD ship nộp",fmtMoney(cur.cod)],
       ["Tiền mặt tại quầy",fmtMoney(cur.tienMat)],
       ["Chuyển khoản khách",fmtMoney(cur.chuyenKhoan)],
       ["Phí ship tại quầy",fmtMoney(cur.phiQuay)],
       ["Người thu",cur.by]]):""
  });
};


/* ================= QUẢN TRỊ & TỐI ƯU · MKT ADS · SHOPEE =================
   Ba bộ phận riêng, menu riêng, tab Mobile riêng, thông báo và
   Quy trình & Quy định riêng. Quản trị & Tối ưu ngang
   HCNS và Kế toán, báo cáo Giám đốc vận hành.
   MKT Ads và Shopee ngang Sale trong vận hành hằng ngày.
   Cùng mẫu chuẩn: 5 số chính, Cần chú ý, bảng gọn có TỔNG,
   chi tiết mở rộng ngay bên dưới bảng. Số liệu là dữ liệu demo
   để June kiểm tra giao diện, chưa dựng app thật. */
DEPTS.quantri={name:"Quản trị & Tối ưu", user:"June", role:"Quản trị & Tối ưu", initial:"J",
  home:"tong-quan-he-thong", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-he-thong","Tổng quan","settings"],["van-de-he-thong","Vấn đề","alert"],
        ["cai-tien","Cải tiến","refresh"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Quản trị & Tối ưu",[["tong-quan-he-thong","Tổng quan hệ thống","settings"],
      ["luong-kin-diem-nghen","Luồng kín","route"],
      ["van-de-he-thong","Vấn đề hệ thống","alert"],
      ["bao-cao-giam-doc","Báo cáo Giám đốc","chart"],
      ["app-du-lieu-ket-noi","App & kết nối","globe"],
      ["cai-tien","Cải tiến đang làm","refresh"]],"settings"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.mkt={name:"MKT Ads", user:"MKT Ads trực ca", role:"Quảng cáo & lead", initial:"M",
  home:"tong-quan-ads", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-ads","Tổng quan","megaphone"],["chien-dich","Chiến dịch","target"],
        ["lead-ban-giao","Lead","users"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["MKT Ads",[["tong-quan-ads","Tổng quan quảng cáo","megaphone"],
      ["chien-dich","Chiến dịch","target"],
      ["lead-ban-giao","Lead bàn giao Sale","users"],
      ["chi-phi-quang-cao","Chi phí quảng cáo","money"],
      ["bao-cao-ads","Báo cáo hiệu quả","chart"]],"megaphone"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.shopee={name:"Shopee", user:"Shopee trực ca", role:"Kênh bán Shopee", initial:"S",
  home:"tong-quan-shopee", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-shopee","Tổng quan","store"],["don-shopee","Đơn sàn","receipt"],
        ["doi-soat-san","Đối soát","money"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Shopee",[["tong-quan-shopee","Tổng quan Shopee","store"],
      ["don-shopee","Đơn Shopee","receipt"],
      ["ban-giao-kho-san","Bàn giao đối tác","box"],
      ["hoan-huy-san","Hoàn / hủy đơn sàn","refresh"],
      ["doi-soat-san","Đối soát tiền sàn","money"]],"store"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
["quantri","mkt","shopee"].forEach(function(dk){
  DEPTS[dk].groups.forEach(function(g){ g[1].forEach(function(it){
    TITLES[dk+":"+it[0]]=it[1]; }); });
  TITLES[dk+":chuc-nang"]="Tất cả chức năng";
});
state.deptNotifs.quantri=[
  {type:"he-thong",t:"Điểm nghẽn: 17 đơn Mới tồn ở Sale",s:"Đơn Mới tồn lâu nhất từ 14/12 · Sale xử lí, Quản trị & Tối ưu theo dõi khép vòng",unread:true},
  {type:"he-thong",t:"Vấn đề hệ thống mức cao còn 2 việc",s:"COD ship còn thiếu và tồn kho lệch sổ · hạn chốt trong ngày, báo cáo Giám đốc vận hành",unread:true},
  {type:"he-thong",t:"Kết nối Pancake Inbox page chính cần chú ý",s:"Một page chưa đọc được tin · kiểm tra kết nối, không kết luận Sale không làm việc",unread:false}
];
state.deptNotifs.mkt=[
  {type:"he-thong",t:"24 lead hôm nay Sale chưa liên hệ",s:"Lead bàn giao từ MKT Ads · Sale liên hệ trong ca, kết quả chốt quay về MKT Ads",unread:true},
  {type:"he-thong",t:"Chiến dịch Tôm sú tỉ lệ chốt thấp",s:"29 lead chốt 6 đơn (20,7%) · chi phí 120.000đ/đơn, cân nhắc giảm ngân sách",unread:true},
  {type:"he-thong",t:"Ngân sách Facebook Ads sắp chạm trần ngày",s:"Đã chi 4.100.000đ / 4.500.000đ · còn 400.000đ cho hôm nay",unread:false}
];
state.deptNotifs.shopee=[
  {type:"he-thong",t:"6 đơn Shopee chờ Kho đóng hàng",s:"Đơn sàn xuống Kho đóng, đối tác sàn lấy giao · Vận đơn chỉ theo dõi ngoại lệ",unread:true},
  {type:"he-thong",t:"3 đơn hoàn / hủy chờ xử lí",s:"Hàng hoàn về Kho kiểm lại, tiền hoàn đối soát với Thu ngân và Kế toán",unread:true},
  {type:"he-thong",t:"Tiền sàn đợt 14/12 còn lệch 185.000đ",s:"Phí sàn và hoàn hủy chưa khớp · Thu ngân/Kế toán đối soát trước khi chốt",unread:false}
];
RULES.quantri={
  process:[
    ["Tổng quan hệ thống đầu ngày","xem luồng kín có khép không, điểm nghẽn ở bộ phận nào, vấn đề mức cao nào còn mở; việc tắc ở đâu ghi rõ bộ phận giữ việc và hạn xử lí."],
    ["Kiểm soát luồng kín","theo dõi từng điểm bàn giao MKT Ads → Sale → Kho → Vận đơn → Ship → Thu ngân → Kế toán, nhánh Shopee → Kho → đối tác sàn → Thu ngân/Kế toán; ngoại lệ quay về đúng bộ phận."],
    ["Vấn đề hệ thống","mỗi vấn đề ghi mã, bộ phận liên quan, mức độ, người phụ trách và hạn chốt; xử lí xong ghi kết quả, không xóa vết."],
    ["App, dữ liệu và kết nối","theo dõi kết nối POS, Inbox, cơ sở dữ liệu, Sheets gương và Drive ảnh; kết nối lỗi ghi rõ ảnh hưởng, không để nhân viên tự đoán."],
    ["Cải tiến và báo cáo Giám đốc","đề xuất cải tiến kèm số liệu trước/sau, việc lớn chờ Giám đốc vận hành duyệt; báo cáo ngày gồm điểm nghẽn, vấn đề còn mở và cải tiến đang làm."]
  ],
  rules:[
    "Quản trị & Tối ưu ngang HCNS và Kế toán, cùng báo cáo Giám đốc vận hành; không làm thay việc tác nghiệp hằng ngày của bộ phận.",
    "Không thay đổi dữ liệu trên hệ thống thật khi chưa được June cho phép rõ ràng; demo chỉ để kiểm tra giao diện.",
    "Mọi thay đổi quy trình cần ghi rõ bộ phận chịu trách nhiệm, điểm bàn giao và cách kiểm soát sau khi đổi.",
    "Thông tin kỹ thuật chi tiết chỉ hiện ở màn Quản trị & Tối ưu và Admin, không hiện trên màn nhân viên."
  ]
};
RULES.mkt={
  process:[
    ["Chạy chiến dịch theo ngân sách ngày","mỗi chiến dịch ghi kênh, sản phẩm, ngân sách và chi phí đã chi; chạm trần ngân sách thì dừng hoặc xin duyệt tăng."],
    ["Bàn giao lead cho Sale","lead mới bàn giao ngay cho Sale theo phân công, ghi rõ nguồn chiến dịch để tính tỉ lệ chốt đúng nguồn."],
    ["Khép vòng kết quả với Sale","Sale báo lại lead đã liên hệ, đơn chốt và doanh thu; MKT Ads tính tỉ lệ chốt, chi phí/đơn và doanh thu trên chi phí quảng cáo."],
    ["Tối ưu ngân sách","chiến dịch tỉ lệ chốt thấp hoặc chi phí/đơn cao thì giảm ngân sách, đổi nội dung hoặc tắt; chiến dịch tốt mới tăng chi."]
  ],
  rules:[
    "MKT Ads tạo lead/đơn và chịu trách nhiệm chi phí quảng cáo; Sale chịu trách nhiệm liên hệ và chốt đơn. Hai bên khép vòng bằng số lead, tỉ lệ chốt và doanh thu.",
    "MKT Ads không nằm dưới Sale: số lead và chi phí cần độc lập để kiểm soát được hiệu quả quảng cáo.",
    "Chi phí quảng cáo ghi theo kênh và chiến dịch trong ngày, không gộp chung một khoản cuối tháng.",
    "Lead chưa được Sale liên hệ trong ca cần hiện rõ số lượng và Sale đang giữ lead."
  ]
};
RULES.shopee={
  process:[
    ["Nhận đơn sàn","đơn Shopee về ghi rõ mã đơn sàn, sản phẩm, giá trị và hạn đóng hàng; đơn sàn là kênh bán riêng ngang Sale."],
    ["Bàn giao Kho đóng hàng","đơn sàn xuống Kho đóng như đơn thường, Kho in bill và đóng gói; xong bàn giao đối tác của sàn lấy hàng."],
    ["Đối tác sàn giao hàng","đối tác sàn giao và cập nhật kết quả; Vận đơn không điều phối ship nhà cho đơn sàn, chỉ theo dõi ngoại lệ."],
    ["Hoàn / hủy","đơn hoàn về Kho kiểm hàng lại, ghi rõ lý do; tiền hoàn và phí phát sinh đối soát với Thu ngân và Kế toán."],
    ["Đối soát tiền sàn","mỗi đợt đối chiếu doanh thu sàn, phí sàn, phí vận chuyển, hoàn hủy và tiền thực về; lệch ghi rõ khoản và hạn chốt."]
  ],
  rules:[
    "Shopee là kênh bán riêng ngang Sale: đơn sàn → Kho đóng → đối tác sàn giao → Thu ngân/Kế toán đối soát tiền, phí và hoàn hủy.",
    "Vận đơn chỉ theo dõi ngoại lệ đơn sàn, không gán ship nhà cho đơn Shopee.",
    "Tiền sàn chỉ chốt khi phí sàn, phí vận chuyển và hoàn hủy đã khớp từng đợt.",
    "Hàng hoàn về cần qua Kho kiểm lại trước khi nhập lại tồn hoặc ghi hao hụt."
  ]
};

/* ----- Hàm dùng chung cho 3 bộ phận mới ----- */
function nbPct(a,b){ return b?dtDec(a*100/b)+"%":"—"; }
function nbMoney(v){ return fmtMoney(v).replace("đ","<small>đ</small>"); }
function nbRow(screen,id,cat,search,cells,acts,attrs){
  var open=state.ktOpen[screen]===id;
  return '<tr data-cat="'+esc(cat)+'" data-kt-row="'+esc(screen+"|"+id)+'"'
    +(open?' class="kt-open"':"")+' data-search="'+esc(search)+'" '+(attrs||"")+'>'
    +cells+dtActsCell(acts)+'</tr>';
}
function nbDetailAct(screen,id,extra){
  var open=state.ktOpen[screen]===id;
  var acts=[[open?"Thu gọn":"Chi tiết","kt-detail",screen+"|"+id,
    open?"gray":"tinted",open?"chev-up":"eye"]];
  if(extra) acts=acts.concat(extra);
  return acts;
}
function nbFoot(name,count,sub,cells){
  return '<tr>'+dtTotalName(name,count,sub)+cells
    +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>';
}
function nbTotalCell(label,key,format,text){
  return '<td class="dt-num" data-label="'+esc(label)+'" data-total="'+key
    +'" data-total-format="'+format+'">'+esc(text)+'</td>';
}
