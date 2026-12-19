"use strict";
function formSaveHook(name,arg,v,photoState){
  var actor=DEPTS[state.dept].user;
  if(name==="kpiplan"){
    if(state.kpiPlan.locked){ toast("err","Kế hoạch KPI đã chốt khóa, mở khóa trước khi sửa"); return "stop"; }
    var tk=teamKpiScore(), newRev=Number(v.rev)*1000000, newOrders=Number(v.orders);
    state.salePeople.forEach(function(p){
      p.month.revTarget=Math.round(p.month.revTarget/tk.revT*newRev);
      p.month.profitTarget=Math.round(p.month.revTarget*0.18);
      p.month.ordersTarget=Math.round(p.month.ordersTarget/tk.ordersT*newOrders);
    });
    state.kpiPlan.tier=Number(v.tier);
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã cập nhật kế hoạch KPI tháng","Mục tiêu đội "+fmtMoney(Number(v.rev))+" · "+v.orders+" đơn");
    pushActivity(MY_ADMIN,"Sửa kế hoạch KPI tháng","Mục tiêu đội "+fmtMoney(Number(v.rev))+" · "+v.orders+" đơn");
    return "act";
  }
  if(name==="kpi-weights"){
    var sum=Number(v.dt)+Number(v.ln)+Number(v.chot)+Number(v.gttb)+Number(v.thaido);
    if(sum!==100){ toast("err","Tổng trọng số cần bằng 100, hiện đang "+sum); return "stop"; }
    state.kpiPlan.weights={dt:Number(v.dt),ln:Number(v.ln),chot:Number(v.chot),gttb:Number(v.gttb),thaido:Number(v.thaido)};
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã sửa trọng số điểm KPI","Doanh thu "+v.dt+" · Lợi nhuận "+v.ln+" · Thái độ "+v.thaido);
    pushActivity(MY_ADMIN,"Sửa trọng số điểm KPI","Tổng 100 · doanh thu "+v.dt+" · lợi nhuận "+v.ln+" · chốt "+v.chot+" · GTTB "+v.gttb+" · thái độ "+v.thaido);
    return "act";
  }
  if(name==="report-edit"&&arg&&salePerson(arg)){
    if(Number(v.newOrders)>Number(v.orders)){ toast("err","Đơn lead mới không lớn hơn Tổng đơn"); return "stop"; }
    if(Number(v.lead)<Number(v.newOrders)){ toast("err","Lead không nhỏ hơn Đơn lead mới"); return "stop"; }
    var p=salePerson(arg), before=p.today.orders+" đơn";
    var rdParts=String(v.date||"2026-12-15").split("-"), rdShort=rdParts[2]+"/"+rdParts[1];
    p.today.reportDate=v.date; p.today.orders=Number(v.orders); p.today.lead=Number(v.lead);
    p.today.newOrders=Number(v.newOrders); p.today.rev=Number(v.rev);
    p.today.reported=true; if(!p.today.reportTime) p.today.reportTime=nowTime();
    p.today.edited=MY_ADMIN+" (Admin) đã sửa lúc "+nowTime()+" · "+before+" thành "+v.orders+" đơn";
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã sửa báo cáo "+rdShort+" của "+arg,p.today.edited+" · KPI tính lại");
    pushActivity(MY_ADMIN,"Sửa báo cáo Sale của "+arg,p.today.edited);
    return "act";
  }
  if(name==="sale-mode"&&arg&&salePerson(arg)){
    var sp=salePerson(arg); sp.mode=v.mode;
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã sửa hình thức mặc định của "+arg,"Mặc định "+v.mode);
    pushActivity(MY_ADMIN,"Sửa hình thức mặc định của "+arg,"Mặc định "+v.mode);
    return "act";
  }
  if(name==="schedule-edit"&&arg){
    var idx=WEEK_DAYS.indexOf(v.day); if(idx<0) idx=0;
    var key=v.mode==="Offline"?"cty":v.mode==="Online"?"online":"off";
    if(!state.scheduleWeek[arg]) state.scheduleWeek[arg]=["cty","cty","cty","cty","cty","online","off"];
    state.scheduleWeek[arg][idx]=key;
    if(arg===MY_SALE) state.calModes[calKey(2026,11,15+idx)]=key;
    if(idx===0&&state.attendanceToday[arg]&&state.attendanceToday[arg].mode!=="Nghỉ phép")
      state.attendanceToday[arg].mode=v.mode;
    var sp3=salePerson(arg);
    if(sp3&&String(v.hours||"").trim()) sp3.workHours=String(v.hours).trim();
    pushNotif("sale","he-thong",actor+" đã sửa đăng ký lịch của "+arg,v.day+": "+v.mode+" · giờ làm "+(sp3?sp3.workHours:v.hours));
    pushActivity(actor,"Sửa đăng ký lịch của "+arg,v.day+": "+v.mode+" · giờ làm "+(sp3?sp3.workHours:v.hours));
    return "act";
  }
  if(name==="penalty"){
    var code=v.code.split(" ")[0], info=errInfo(code);
    var dept=errDeptKeyFromLabel(v.dept);
    if(errDeptOfCode(code)!==dept||errPeopleOf(dept).indexOf(v.who)<0){
      toast("err","Mã lỗi và nhân viên cần thuộc đúng bộ phận đã chọn"); return "stop";
    }
    var entry={code:code,fine:info[3],paid:info[3]===0,by:MY_ADMIN+" (Admin)",time:nowTime()+" hôm nay",note:v.note};
    if(dept==="sale") salePerson(v.who).errors.unshift(entry);
    else {
      var store=errStoreOf(dept);
      if(!store[v.who]) store[v.who]=[];
      store[v.who].unshift(entry);
    }
    pushNotif(dept,"loi",MY_ADMIN+" (Admin) đã ghi lỗi "+code+" cho "+v.who,
      errDeptLabel(dept)+" · "+info[1]+" · "+(info[3]?"phạt "+fmtMoney(info[3]):"nhắc nhở")+" · "+v.note);
    pushActivity(MY_ADMIN,"Ghi lỗi "+code+" cho "+v.who,errDeptLabel(dept)+" · "+info[1]+" · "+v.note);
    return "act";
  }
  if(name==="ip-add"){
    var ip=String(v.ip||"").trim();
    if(!/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(ip)){
      toast("err","IP chưa đúng dạng, kiểm tra lại"); return "stop";
    }
    if(state.ipAllowlist.indexOf(ip)>=0){ toast("err","IP "+ip+" đã có trong danh sách rồi"); return "stop"; }
    state.ipAllowlist.push(ip);
    pushActivity(MY_ADMIN,"Thêm IP nội bộ "+ip,"Danh sách IP nội bộ có "+state.ipAllowlist.length+" mục");
    return "act";
  }
  if(name==="temp-pin"){
    state.pinRequests=state.pinRequests.filter(function(r){return r.name!==v.who;});
    pushNotif(personDeptKey(v.who)||"admin","he-thong",
      MY_ADMIN+" (Admin) đã cấp PIN tạm cho "+v.who,
      "PIN dùng một lần, hết hạn 30 phút · đăng nhập xong đổi PIN mới ngay");
    pushActivity(MY_ADMIN,"Cấp PIN tạm cho "+v.who,"PIN dùng một lần, hết hạn 30 phút");
    return "act";
  }
  if(name==="attitude"){
    var vals=[v.a1,v.a2,v.a3,v.a4].map(Number);
    if(vals.some(function(x){return isNaN(x)||x<0||x>5;})){ toast("err","Điểm thái độ mỗi mục cần từ 0 đến 5"); return "stop"; }
    var ap=salePerson(v.who); ap.attitude=vals; ap.attitudeBy=MY_ADMIN+" (Admin)";
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã chấm thái độ cho "+v.who,"Tổng "+vals.reduce(function(s,x){return s+x;},0)+"/20");
    pushActivity(MY_ADMIN,"Chấm thái độ cho "+v.who,"Tổng "+vals.reduce(function(s,x){return s+x;},0)+"/20");
    return "act";
  }
  if(name==="review"){
    if(Number(v.score)<0||Number(v.score)>10){ toast("err","Điểm đánh giá cần từ 0 đến 10"); return "stop"; }
    var vp=salePerson(v.who);
    vp.review={score:Number(v.score),note:v.note,by:MY_ADMIN+" (Admin)",period:"Tháng 12/2026"};
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã đánh giá năng lực "+v.who,v.score+"/10 · "+v.note);
    pushActivity(MY_ADMIN,"Đánh giá năng lực "+v.who,v.score+"/10 · "+v.note);
    return "act";
  }
  if(name==="promo"){
    var data={name:v.name,price:Number(v.price),salePrice:Number(v.sale),img:v.img,from:v.from,to:v.to,
      status:v.status,note:v.note,by:MY_ADMIN+" (Admin)"};
    if(arg!==""&&arg!=null&&state.promos[Number(arg)]){
      data.by=state.promos[Number(arg)].by;
      state.promos[Number(arg)]=data;
      pushActivity(MY_ADMIN,"Sửa chương trình Sale "+v.name,fmtMoney(data.salePrice)+" · "+v.status);
    }else{
      state.promos.unshift(data);
      pushActivity(MY_ADMIN,"Thêm chương trình Sale "+v.name,fmtMoney(data.salePrice)+" · "+v.from.split("-").reverse().join("/")+" – "+v.to.split("-").reverse().join("/"));
    }
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã cập nhật chương trình "+v.name,"Giá KM "+fmtMoney(data.salePrice)+" · "+v.status);
    return "act";
  }
  if(name==="mismatch"&&arg!==""&&arg!=null&&state.recon.mismatch[Number(arg)]){
    var mi=Number(arg), m=state.recon.mismatch[mi];
    if(v.how==="Khớp lại đúng sản phẩm"){
      var x=invFind(m.prod)||state.inventory.filter(function(i){return normText(m.prod).indexOf(normText(i.prod))>=0||normText(i.prod).indexOf(normText(m.prod))>=0;})[0];
      if(x){
        var qty=m.unit==="g"?m.qty/1000:m.qty;
        invAdjust(x.prod,-qty,MY_ADMIN+" (Admin)","Đối soát khớp lại dòng "+m.prod+" đơn "+m.order);
      }
      state.recon.mismatch.splice(mi,1); state.recon.matchedCount++;
      pushNotif("kho","he-thong",MY_ADMIN+" (Admin) đã khớp lại dòng "+m.prod,"Đơn "+m.order+" · đã trừ kho · "+v.note);
      pushActivity(MY_ADMIN,"Khớp lại dòng không khớp "+m.prod,"Đơn "+m.order+" · "+v.note);
    }else if(v.how==="Báo Kho kiểm lại"){
      state.recon.mismatch.splice(mi,1);
      pushNotif("kho","he-thong",MY_ADMIN+" (Admin) báo Kho kiểm lại dòng "+m.prod,"Đơn "+m.order+" · "+m.why+" · "+v.note);
      pushActivity(MY_ADMIN,"Báo Kho kiểm lại dòng "+m.prod,"Đơn "+m.order+" · "+v.note);
    }else{
      state.recon.mismatch.splice(mi,1);
      pushNotif("kho","he-thong",MY_ADMIN+" (Admin) đã hủy dòng không khớp "+m.prod,"Đơn "+m.order+" · "+v.note);
      pushActivity(MY_ADMIN,"Hủy dòng không khớp "+m.prod,"Đơn "+m.order+" · "+v.note);
    }
    return "act";
  }
  if(name==="ot"){
    var ot={id:"OT-"+Date.now(),who:MY_SALE,day:v.day,from:v.from,to:v.to,mode:v.mode,why:v.why,status:"Chờ duyệt",by:""};
    state.otList.unshift(ot);
    pushNotif("admin","he-thong",MY_SALE+" đăng ký OT "+v.day.split("-").reverse().join("/")+" "+v.from+"–"+v.to,v.mode+" · "+v.why+" · chờ duyệt trong màn Lịch Sale");
    pushActivity(MY_SALE,"Đăng ký OT "+v.from+"–"+v.to,v.day.split("-").reverse().join("/")+" · "+v.mode+" · "+v.why);
    return "act";
  }
  if(name==="weigh-take"&&arg){
    var wp=String(arg).split("|"), t=weighTicket(wp[0]), line=t?t.lines[Number(wp[1])]:null;
    if(!t||!line||line.st!=="da-can"){ toast("err","Dòng này chưa cân xong, chưa xác nhận lấy được"); return "stop"; }
    line.st="da-lay"; line.order=v.order; line.takenBy=MY_SALE;
    updateWeighStatus(t);
    var kgNum=Number(String(line.kg).replace(",","."));
    if(kgNum>0) invAdjust(line.prod,-kgNum,MY_SALE,"Xác nhận lấy hàng cân phiếu "+t.id+" gắn mã đơn "+v.order);
    pushNotif("kho","he-thong",MY_SALE+" xác nhận lấy "+line.prod+" phiếu "+t.id,"Mã đơn "+v.order+" · "+line.kg+" kg · đã trừ kho theo dòng");
    pushActivity(MY_SALE,"Xác nhận lấy hàng cân phiếu "+t.id,line.prod+" "+line.kg+" kg · mã đơn "+v.order);
    return "act";
  }
  if(name==="weigh-do"&&arg&&weighTicket(arg)){
    var wt=weighTicket(arg);
    var lineIdx=Number(String(v.line).replace(/^Dòng (\d+).*/,"$1"))-1;
    var wl=wt.lines[lineIdx];
    if(!wl||wl.st!=="cho"){ toast("err","Dòng sản phẩm này không còn chờ cân"); return "stop"; }
    if(Number(v.kg)<=0){ toast("err","Số kg cân thực tế cần lớn hơn 0"); return "stop"; }
    wl.kg=fmtKg(Number(v.kg)); wl.st="da-can"; wl.khoBy=MY_KHO; wl.photo=photoState.url;
    updateWeighStatus(wt);
    pushNotif("sale","he-thong",MY_KHO+" đã cân xong "+wl.prod+" phiếu "+wt.id,
      wl.kg+" kg · phiếu của "+wt.sale+" · xác nhận lấy theo dòng gắn mã đơn");
    pushActivity(MY_KHO,"Cân xong phiếu "+wt.id,wl.prod+" "+wl.kg+" kg · Sale "+wt.sale+" tạo phiếu");
    return "act";
  }
  if(name==="stock-in"||name==="stock-out"){
    var isIn=name==="stock-in", qtyNum=Number(v.qty);
    if(qtyNum<=0){ toast("err","Số lượng cần lớn hơn 0"); return "stop"; }
    var inv=invFind(v.prod);
    if(!isIn&&inv&&inv.real<qtyNum){
      toast("err","Xuất vượt tồn: "+v.prod+" còn "+fmtQty(inv.real)+" "+inv.unit+", không xuất "+v.qty+" "+v.unit+" được");
      return "stop";
    }
    var waiting=isIn&&v.expect&&v.expect>"2026-12-15";
    var slip={id:nextSlipId(isIn?"PN":"PX",isIn?state.stockIn:state.stockOut),
      prod:v.prod,qty:String(v.qty).replace(".",","),unit:v.unit,
      by:MY_KHO,time:nowTime()+" hôm nay",
      status:isIn?(waiting?"Chờ hàng về":"Đã nhập"):(v.why==="Sang chế biến"?"Còn tồn":"Đã xuất"),
      tone:waiting?"blue":"green",photo:photoState.url,hasPhoto:!!photoState.url,
      photoLabel:photoState.url?(isIn?"Ảnh nhập hàng ":"Ảnh xuất hàng ")+v.prod.toLowerCase():"",
      note:v.note||"",expect:isIn?(v.expect||""):"",cancelled:""};
    if(!isIn) slip.why=v.why;
    (isIn?state.stockIn:state.stockOut).unshift(slip);
    if(isIn&&!waiting) invAdjust(v.prod,qtyNum,MY_KHO,"Phiếu nhập "+slip.id+(photoState.url?" kèm ảnh":" không ảnh"));
    if(!isIn) invAdjust(v.prod,-qtyNum,MY_KHO,"Phiếu xuất "+slip.id+" · "+v.why+(photoState.url?" kèm ảnh":" không ảnh"));
    if(isIn&&arg&&String(arg).indexOf("suggest|")===0){
      var g=state.khoSuggests.filter(function(x){return x.id===String(arg).split("|")[1];})[0];
      if(g) g.status="Đã nhập";
    }
    pushActivity(MY_KHO,(isIn?"Tạo phiếu nhập ":"Tạo phiếu xuất ")+slip.id,
      slip.prod+" "+slip.qty+" "+slip.unit+(slip.why?" · "+slip.why:"")+(waiting?" · chờ hàng về "+v.expect.split("-").reverse().join("/"):"")+(photoState.url?" · kèm ảnh":" · không ảnh"));
    if(waiting) pushNotif("admin","he-thong",MY_KHO+" tạo phiếu nhập đặt trước "+slip.prod,
      slip.qty+" "+slip.unit+" · hàng về dự kiến "+v.expect.split("-").reverse().join("/"));
    return "act";
  }
  if(name==="stock-check"){
    var x2=invFind(v.prod); if(!x2){ toast("err","Sản phẩm chưa có trong danh mục kho"); return "stop"; }
    var real=Number(v.real), diff=Math.round((real-x2.book)*100)/100;
    var check={id:nextSlipId("KK",state.khoChecks),prod:v.prod,by:MY_KHO,book:x2.book,real:real,diff:diff,
      unit:x2.unit,status:diff===0?"Khớp":"Chờ giải trình",explain:"",explainBy:"",approvedBy:"",
      time:nowTime()+" hôm nay",note:v.note||""};
    state.khoChecks.unshift(check);
    x2.real=real; x2.checkedBy=MY_KHO; x2.checkTime=nowTime()+" hôm nay";
    x2.history.unshift({time:nowTime()+" hôm nay",by:MY_KHO,txt:"Kiểm kho phiếu "+check.id+" · thực tế "+fmtQty(real)+" "+x2.unit,delta:diff});
    if(diff!==0) pushNotif("admin","loi",MY_KHO+" kiểm "+v.prod+" lệch "+fmtQty(diff)+" "+x2.unit,
      "Tồn sổ "+fmtQty(check.book)+" · thực tế "+fmtQty(real)+" · chờ giải trình");
    pushActivity(MY_KHO,"Kiểm kho "+v.prod,"Thực tế "+fmtQty(real)+" "+x2.unit+(diff!==0?" · lệch "+fmtQty(diff)+" "+x2.unit:" · khớp tồn"));
    return "act";
  }
  if(name==="process"){
    var slipId=String(v.slip).split(" ")[0];
    var slip2=state.stockOut.filter(function(x){return x.id===slipId;})[0];
    if(!slip2){ toast("err","Chưa có phiếu xuất sang chế biến còn tồn, tạo phiếu xuất sang chế biến trước"); return "stop"; }
    var usedKg=state.khoProcess.filter(function(b){return b.slipId===slipId;}).reduce(function(s,b){return s+b.inKg;},0);
    var remainSlip=Number(String(slip2.qty).replace(",","."))-usedKg;
    if(Number(v.kg)<=0||Number(v.kg)>remainSlip+0.001){
      toast("err","Kg đưa vào chế biến cần từ 0 đến "+fmtKg(remainSlip)+" kg còn tồn của phiếu "+slipId);
      return "stop";
    }
    var batch={id:nextSlipId("CB",state.khoProcess),title:"Chế biến "+slip2.prod.charAt(0).toLowerCase()+slip2.prod.slice(1),
      prod:slip2.prod,by:MY_KHO,inKg:Number(v.kg),outKg:0,leftKg:0,wasteKg:0,
      status:"Đang chế biến",slipId:slipId,time:nowTime()+" hôm nay"};
    state.khoProcess.unshift(batch);
    if(remainSlip-Number(v.kg)<=0.001) slip2.status="Đã chế biến hết";
    pushActivity(MY_KHO,"Tạo mẻ chế biến "+batch.id,slip2.prod+" "+fmtKg(Number(v.kg))+" kg từ phiếu "+slipId);
    return "act";
  }
  if(name==="process-kg"||name==="process-left"||name==="process-waste"){
    var b=state.khoProcess.filter(function(x){return x.id===arg;})[0];
    if(!b){ toast("err","Mẻ chế biến này không còn nữa"); return "stop"; }
    var val=Number(name==="process-kg"?v.out:name==="process-left"?v.left:v.waste);
    if(val<=0||val>batchRemain(b)+0.001){
      toast("err","Số kg ghi cần từ 0 đến "+fmtKg(batchRemain(b))+" kg còn lại của mẻ "+b.id);
      return "stop";
    }
    if(name==="process-kg"){ b.outKg=Math.round((b.outKg+val)*100)/100;
      pushActivity(MY_KHO,"Ghi thành phẩm mẻ "+b.id,fmtKg(val)+" kg · tổng thành phẩm "+fmtKg(b.outKg)+" kg"); }
    if(name==="process-left"){ b.leftKg=Math.round((b.leftKg+val)*100)/100;
      pushActivity(MY_KHO,"Ghi phần dư mẻ "+b.id,fmtKg(val)+" kg ghi riêng, không gộp hao hụt"); }
    if(name==="process-waste"){ b.wasteKg=Math.round((b.wasteKg+val)*100)/100;
      pushNotif("admin","he-thong",MY_KHO+" ghi hàng hủy mẻ "+b.id,fmtKg(val)+" kg · lý do: "+v.why+" · kèm ảnh chụp");
      pushActivity(MY_KHO,"Ghi hàng hủy mẻ "+b.id,fmtKg(val)+" kg · lý do: "+v.why); }
    if(batchRemain(b)<=0.001) b.status="Đã xong";
    return "act";
  }
  if(name==="suggest"){
    var prodLabel=v.prod;
    var sugg={id:nextSlipId("DX",state.khoSuggests),prod:prodLabel.charAt(0).toLowerCase()+prodLabel.slice(1),
      prodLabel:prodLabel,qty:v.qty+" "+v.unit,qtyNum:Number(v.qty),unit:v.unit,
      by:MY_KHO,note:v.why,status:"Chờ duyệt",approvedBy:"",rejectReason:"",time:nowTime()+" hôm nay"};
    state.khoSuggests.unshift(sugg);
    pushNotif("admin","he-thong",MY_KHO+" đề xuất nhập "+prodLabel,"Số lượng "+sugg.qty+" · chờ June (Admin) duyệt · "+v.why);
    pushActivity(MY_KHO,"Đề xuất nhập "+prodLabel,sugg.qty+" · "+v.why);
    return "act";
  }
  if(name==="remind"){
    var whoName=v.who.replace(/ \(.*\)$/,"");
    var deptKey=SALE9.indexOf(whoName)>=0?"sale":KHO_STAFF.indexOf(whoName)>=0?"kho"
      :whoName===MY_VANDON?"vandon":SHIP5.indexOf(whoName)>=0?"ship":"admin";
    state.reminders.unshift({id:"NV-"+Date.now(),who:whoName,dept:deptKey,by:actor,title:v.title,due:v.due,done:false,doneBy:""});
    pushNotif(deptKey,"he-thong",actor+" giao việc cho "+whoName,v.title+" · hạn "+v.due);
    pushActivity(actor,"Giao nhắc việc cho "+whoName,v.title+" · hạn "+v.due);
    return "act";
  }
  if(name==="explain"&&arg){
    var c=state.khoChecks.filter(function(x){return x.id===arg;})[0];
    if(!c){ toast("err","Phiếu kiểm này không còn nữa"); return "stop"; }
    c.explain=v.reason; c.explainBy=MY_KHO; c.status="Đã giải trình";
    pushNotif("admin","he-thong",MY_KHO+" đã giải trình lệch tồn "+c.prod,v.reason+" · chờ quản lí Kho duyệt");
    pushActivity(MY_KHO,"Giải trình lệch tồn "+c.prod,v.reason);
    return "act";
  }
  if(name==="recon-scan"){
    if(state.recon.closed){ toast("err","Phiên đối soát đã chốt, mở phiên mới trước khi quét thêm"); return "stop"; }
    var xi=invFind(v.prod), qty3=Number(v.qty);
    if(xi&&xi.unit===v.unit){
      state.recon.matched.unshift({prod:v.prod,qty:qty3,unit:v.unit,order:"#"+String(v.order).replace(/^#/,"")});
      state.recon.matchedCount++;
      pushActivity(MY_KHO,"Quét dòng đối soát khớp "+v.prod,fmtQty(qty3)+" "+v.unit+" · đơn "+v.order);
    }else{
      state.recon.mismatch.unshift({prod:v.prod,qty:qty3,unit:v.unit,
        why:xi?("Đơn vị "+v.unit+" chưa khớp "+xi.unit+" trong kho"):"Tên sản phẩm chưa khớp danh mục kho",
        order:"#"+String(v.order).replace(/^#/,"")});
      pushNotif("admin","loi",MY_KHO+" quét dòng không khớp "+v.prod,"Đơn "+v.order+" · chờ June (Admin) xử lí, chưa trừ kho");
      pushActivity(MY_KHO,"Quét dòng đối soát không khớp "+v.prod,fmtQty(qty3)+" "+v.unit+" · đơn "+v.order);
    }
    return "act";
  }
  if(name==="att-mode"&&arg){
    if(!state.attendanceToday[arg]) state.attendanceToday[arg]={mode:v.mode,in:"",out:"",flag:""};
    state.attendanceToday[arg].mode=v.mode;
    if(v.mode==="Nghỉ"||v.mode==="Nghỉ phép"){ state.attendanceToday[arg].in=""; state.attendanceToday[arg].out=""; }
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã sửa hình thức hôm nay của "+arg,"Hình thức: "+v.mode);
    pushActivity(MY_ADMIN,"Sửa hình thức chấm công của "+arg,v.mode);
    return "act";
  }
  if(name==="kho-unit"||name==="kho-stage"){
    var list=name==="kho-unit"?state.khoSettings.units:state.khoSettings.stages;
    if(list.some(function(x){return normText(x)===normText(v.name.trim());})){ toast("err","Mục này đã có rồi"); return "stop"; }
    list.push(v.name.trim());
    pushActivity(MY_ADMIN,name==="kho-unit"?"Thêm đơn vị tính "+v.name:"Thêm công đoạn "+v.name,"Cài đặt Kho");
    return "act";
  }
  if(name==="kho-norm"){
    state.khoSettings.norms.push({prod:v.prod,from:v.from,to:v.to,ratio:v.ratio,by:MY_ADMIN+" (Admin)"});
    pushActivity(MY_ADMIN,"Thêm định mức quy đổi "+v.prod,"1 "+v.from+" = "+v.ratio+" "+v.to);
    return "act";
  }
  if(name==="kho-min"&&arg&&invFind(arg)){
    invFind(arg).min=Number(v.min);
    pushActivity(MY_ADMIN,"Sửa mức tồn tối thiểu "+arg,v.min+" "+invFind(arg).unit);
    return "act";
  }
  if(name==="kho-sched"){
    var di=WEEK_DAYS.indexOf(v.day); if(di<0) di=0;
    if(!state.khoWeek[MY_KHO]) state.khoWeek[MY_KHO]=["Sáng","Sáng","Sáng","Sáng","Sáng","Sáng","Nghỉ"];
    state.khoWeek[MY_KHO][di]=v.ca;
    pushActivity(MY_KHO,"Đăng ký ca Kho "+v.day,"Ca "+v.ca);
    return "act";
  }
  if(name==="device"){
    if(!state.devices[actor]) state.devices[actor]=[];
    state.devices[actor].push({name:v.name,by:actor,time:"vừa xong",status:"Chờ duyệt"});
    pushNotif("admin","he-thong",actor+" đăng ký thiết bị mới",v.name+" · chờ Admin duyệt, vẫn dùng và chấm công được");
    pushActivity(actor,"Đăng ký thiết bị "+v.name,"Chờ Admin duyệt");
    return "act";
  }
  return "";
}

/* ================= Thao tác Sale / Kho ================= */
function handleActSaleKho(kind,arg,label,el){
  var actor=DEPTS[state.dept].user;
  /* Giám đốc không sửa Cài đặt hệ thống: Kết nối, Bảo mật, Phân
     quyền bị khóa, Vận hành chỉ xem. Cá nhân (đổi PIN, giao diện)
     vẫn dùng bình thường. */
  if(isDirector()&&["settings-save","settings-revert","settings-conn","conn-edit","conn-add",
      "perm-reset","settings-gemini-check","settings-add-my-ip","settings-del-ip",
      "pin-approve","pin-reject","device-approve","device-revoke","force-logout",
      "form:ip-add","form:temp-pin","form:kho-unit","form:kho-stage","form:kho-norm","form:kho-min"
     ].indexOf(kind)>=0){
    toast("err","Mục Cài đặt này chỉ Admin thấy đầy đủ · Giám đốc xem tổng quan Kết nối, chỉ xem Vận hành và Cá nhân");
    return true;
  }
  if(kind==="save-report"){
    var d=$("repDate").value, orders=Number($("repOrders").value), lead=Number($("repLead").value),
        newOrders=Number($("repNew").value), rev=Number(String($("repRevenue").value).replace(/[.\s]/g,""));
    if(!d||$("repOrders").value===""||$("repLead").value===""||$("repNew").value===""||$("repRevenue").value===""){
      toast("err","Chưa đủ ngày, số đơn, lead và doanh thu, kiểm tra lại"); return true;
    }
    if(orders<0||lead<0||newOrders<0||rev<0){ toast("err","Số liệu báo cáo không âm, kiểm tra lại"); return true; }
    if(newOrders>orders){ toast("err","Đơn lead mới không lớn hơn Tổng đơn"); return true; }
    if(lead<newOrders){ toast("err","Lead không nhỏ hơn Đơn lead mới"); return true; }
    var dateTxt=d.split("-").reverse().join("/");
    if(d==="2026-12-15"){
      var me=mySale();
      me.today.orders=orders; me.today.lead=lead; me.today.newOrders=newOrders; me.today.rev=rev;
      me.today.reported=true; if(!me.today.reportTime) me.today.reportTime=nowTime();
    }else{
      var old=state.myReports[d];
      state.myReports[d]={orders:orders,lead:lead,newOrders:newOrders,rev:rev,reported:true,
        reportTime:(old&&old.reportTime)?old.reportTime:nowTime(),
        edited:old?MY_SALE+" đã sửa lúc "+nowTime():""};
    }
    reportEditDate=d;
    pushNotif("admin","he-thong",MY_SALE+" nộp báo cáo ngày "+dateTxt,orders+" đơn · lead "+lead+" · đơn lead mới "+newOrders+" · "+fmtTr(rev));
    pushActivity(MY_SALE,"Nộp báo cáo ngày "+dateTxt,orders+" đơn · "+fmtTr(rev));
    toast("ok",MY_SALE+" đã lưu báo cáo ngày "+dateTxt+" · "+orders+" đơn (sửa trực tiếp, không cộng dồn)");
    renderScreen(); return true;
  }
  if(kind==="report-load"){ reportEditDate=arg; renderScreen(); return true; }
  if(["add-weigh-line","remove-weigh-line","submit-weigh"].indexOf(kind)>=0&&el){
    if(el._weighBusy) return true;
    el._weighBusy=true;
    setTimeout(function(){ el._weighBusy=false; },0);
  }
  if(kind==="add-weigh-line"){
    addWeighLine(true);
    return true;
  }
  if(kind==="remove-weigh-line"){
    var wLine=el?el.closest(".weigh-line"):null;
    if(wLine&&document.querySelectorAll(".weigh-line").length>1){
      wLine.remove();
    }else if(wLine){
      var wCombo=wLine.querySelector("[data-prod-combo]");
      var wNote=wLine.querySelector(".weigh-note");
      if(wCombo) comboClear(wCombo,false);
      if(wNote) wNote.value="";
      var wInput=wLine.querySelector("[data-prod-input]");
      if(wInput){ wInput.focus({preventScroll:true}); comboRenderMenu(wCombo,true); }
    }
    return true;
  }
  if(kind==="submit-weigh"){
    var lineEls=document.querySelectorAll(".weigh-line"), lines=[];
    var badLine=null;
    lineEls.forEach(function(le){
      var inp=le.querySelector("[data-prod-input]");
      var note=le.querySelector(".weigh-note");
      var prod=inp?(inp.getAttribute("data-selected")
        ||(productByValue(inp.value)||{}).value||""):"";
      var field=le.querySelector(".field");
      if(field) field.classList.toggle("invalid",!prod);
      if(!prod&&!badLine) badLine=le;
      if(prod) lines.push({prod:prod,note:note?note.value.trim():"",st:"cho",kg:"",khoBy:"",photo:"",order:"",recall:0,takenBy:""});
    });
    if(badLine){
      toast("err","Có dòng chưa chọn sản phẩm, gõ tìm rồi bấm gợi ý để chọn luôn");
      var badInput=badLine.querySelector("[data-prod-input]");
      if(badInput){
        badInput.focus({preventScroll:true});
        comboRenderMenu(badLine.querySelector("[data-prod-combo]"),true);
      }
      return true;
    }
    if(!lines.length){ toast("err","Chưa có dòng sản phẩm nào trong phiếu cân"); return true; }
    var maxId=state.weighTickets.reduce(function(s,t){return Math.max(s,Number(t.id.replace("PC-",""))||0);},1043);
    var nowD=new Date();
    var ticket={id:"PC-"+(maxId+1),sale:MY_SALE,created:nowTime(),createdMin:nowD.getHours()*60+nowD.getMinutes(),
      wait:"vừa tạo",status:"Chờ cân",prod:"",kg:"",khoBy:"",lines:lines};
    updateWeighStatus(ticket);
    state.weighTickets.unshift(ticket);
    pushNotif("kho","he-thong",MY_SALE+" tạo phiếu cân "+ticket.id+" chờ cân",
      lines.map(function(l){return l.prod;}).join(", ")+" · tạo lúc "+nowTime()+" · loa Kho báo có đơn chờ cân");
    pushActivity(MY_SALE,"Tạo phiếu cân "+ticket.id,lines.length+" sản phẩm · tạo lúc "+nowTime());
    toast("ok",MY_SALE+" đã gửi phiếu cân "+ticket.id+" ("+lines.length+" sản phẩm), Kho nghe báo có phiếu chờ cân");
    renderScreen(); return true;
  }
  if(kind==="check-in"){
    var a=attOf(MY_SALE);
    a.in=nowTime(); a.mode=CAL_MODES[calMode(2026,11,15)][0];
    state.attendanceIn=true; state.checkedOut=false;
    pushActivity(MY_SALE,"Vào ca",a.mode+" · "+a.in);
    toast("ok",MY_SALE+" đã vào ca thành công lúc "+a.in); renderScreen(); return true;
  }
  if(kind==="check-out"){
    openModal("Ra ca","Xác nhận ra ca hôm nay? Giờ làm tính từ lúc vào ca.","","Ra ca",function(){
      var a2=attOf(MY_SALE); a2.out=nowTime(); state.checkedOut=true; closeModal();
      pushActivity(MY_SALE,"Ra ca","Vào "+a2.in+" · ra "+a2.out+" · tổng "+attHours(a2));
      toast("ok",MY_SALE+" đã ra ca · tổng giờ hôm nay "+attHours(a2)); renderScreen(); });
    return true;
  }
  if(kind==="loc-confirm"){
    var ask=state.locAsk[MY_SALE]; delete state.locAsk[MY_SALE];
    attOf(MY_SALE).flag="";
    pushNotif("admin","he-thong",MY_SALE+" đã xác nhận vị trí","Yêu cầu của "+(ask?ask.by:"Admin")+" lúc "+(ask?ask.time:"")+" · đang làm online đúng vị trí");
    pushActivity(MY_SALE,"Xác nhận vị trí","Theo yêu cầu của "+(ask?ask.by:"Admin"));
    toast("ok",MY_SALE+" đã xác nhận vị trí"); renderScreen(); return true;
  }
  if(kind==="att-date"){ attViewDate=arg; renderScreen(); return true; }
  if(kind==="att-ask-loc"){
    state.locAsk[arg]={by:MY_ADMIN+" (Admin)",time:nowTime()};
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) yêu cầu "+arg+" xác nhận vị trí","Bấm xác nhận vị trí trong màn Chấm công");
    pushActivity(MY_ADMIN,"Hỏi vị trí của "+arg,"Sale online đang trong ca");
    toast("ok","Đã gửi yêu cầu xác nhận vị trí cho "+arg); renderScreen(); return true;
  }
  if(kind==="att-del-in"||kind==="att-del-out"){
    var isIn=kind==="att-del-in";
    openModal("Xóa lượt "+(isIn?"vào":"ra")+" ca của "+arg,
      "Thao tác này cần xác nhận. Dữ liệu đã xóa vẫn giữ vết để đối soát.","","Xóa lượt chấm",function(){
        var aa=state.attendanceToday[arg]; if(aa){ if(isIn) aa.in=""; else aa.out=""; }
        closeModal();
        pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã xóa lượt "+(isIn?"vào":"ra")+" ca của "+arg,"Có giữ vết để đối soát");
        pushActivity(MY_ADMIN,"Xóa lượt "+(isIn?"vào":"ra")+" ca của "+arg,"Có giữ vết để đối soát");
        toast("ok",MY_ADMIN+" (Admin) đã xóa lượt "+(isIn?"vào":"ra")+" ca của "+arg);
        renderScreen();
      });
    return true;
  }
  if(kind==="kpi-lock"||kind==="kpi-unlock"){
    var locking=kind==="kpi-lock";
    openModal(locking?"Chốt khóa kế hoạch KPI":"Mở khóa kế hoạch KPI",
      locking?"Chốt khóa để cố định mục tiêu KPI tháng này?":"Mở khóa để sửa kế hoạch KPI? Thao tác này ghi nhật ký.","","Xác nhận",function(){
        state.kpiPlan.locked=locking; closeModal();
        pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã "+(locking?"chốt khóa":"mở khóa")+" kế hoạch KPI tháng","Mục tiêu đội "+fmtTr(teamKpiScore().revT));
        pushActivity(MY_ADMIN,(locking?"Chốt khóa":"Mở khóa")+" kế hoạch KPI tháng","Mục tiêu đội "+fmtTr(teamKpiScore().revT));
        toast("ok",MY_ADMIN+" (Admin) đã "+(locking?"chốt khóa":"mở khóa")+" kế hoạch KPI");
        renderScreen();
      });
    return true;
  }
  if(kind==="promo-end"||kind==="promo-del"){
    var pi=Number(arg), promo=state.promos[pi]; if(!promo) return true;
    if(kind==="promo-end"){
      promo.status="Đã kết thúc";
      pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã kết thúc chương trình "+promo.name,"Sale không gửi chương trình này cho khách nữa");
      pushActivity(MY_ADMIN,"Kết thúc chương trình Sale "+promo.name,"");
      toast("ok","Đã kết thúc chương trình "+promo.name); renderScreen(); return true;
    }
    openModal("Xóa chương trình "+promo.name,"Thao tác này cần xác nhận. Dữ liệu đã xóa vẫn giữ vết để đối soát.","","Xóa chương trình",function(){
      state.promos.splice(pi,1); closeModal();
      pushActivity(MY_ADMIN,"Xóa chương trình Sale "+promo.name,"Có giữ vết để đối soát");
      toast("ok",MY_ADMIN+" (Admin) đã xóa chương trình "+promo.name); renderScreen();
    });
    return true;
  }
  if(kind==="ot-cancel"||kind==="ot-approve"||kind==="ot-reject"){
    var ot=state.otList.filter(function(o){return o.id===arg;})[0]; if(!ot) return true;
    if(kind==="ot-cancel"){
      ot.status="Đã hủy";
      pushNotif("admin","he-thong",MY_SALE+" đã hủy đăng ký OT "+ot.day.split("-").reverse().join("/")+" "+ot.from+"–"+ot.to,ot.why);
      pushActivity(MY_SALE,"Hủy đăng ký OT "+ot.from+"–"+ot.to,ot.day.split("-").reverse().join("/"));
      toast("ok",MY_SALE+" đã hủy đăng ký OT"); renderScreen(); return true;
    }
    if(kind==="ot-approve"){
      ot.status="Đã duyệt"; ot.by=MY_ADMIN+" (Admin)";
      pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã duyệt OT của "+ot.who,ot.day.split("-").reverse().join("/")+" "+ot.from+"–"+ot.to+" · "+ot.mode);
      pushActivity(MY_ADMIN,"Duyệt OT của "+ot.who,ot.day.split("-").reverse().join("/")+" "+ot.from+"–"+ot.to);
      toast("ok","Đã duyệt OT của "+ot.who); renderScreen(); return true;
    }
    openReason("Từ chối OT của "+ot.who,MY_ADMIN+" (Admin) đã từ chối OT của "+ot.who,false);
    ot.status="Từ chối"; ot.by=MY_ADMIN+" (Admin)";
    pushNotif("sale","he-thong",MY_ADMIN+" (Admin) đã từ chối OT của "+ot.who,ot.day.split("-").reverse().join("/")+" "+ot.from+"–"+ot.to+" · xem lý do trong nhật ký");
    return true;
  }
  if(kind==="remind-done"){
    var r=state.reminders.filter(function(x){return x.id===arg;})[0]; if(!r) return true;
    r.done=true; r.doneBy=actor;
    pushActivity(actor,"Đánh dấu xong việc: "+r.title,"Việc của "+r.who+" · hạn "+r.due);
    toast("ok",actor+" đã đánh dấu xong việc “"+r.title+"”"); renderScreen(); return true;
  }
  if(kind==="settings-save"||kind==="settings-revert"){
    var block=arg, d=settingsDraft();
    if(!SET_BLOCKS[block]) return true;
    if(kind==="settings-revert"){
      SET_BLOCKS[block].keys.forEach(function(k){
        d[k]=JSON.parse(JSON.stringify(state.settings[k]));
      });
      if(typeof clearSettingsTouched==="function")clearSettingsTouched(block);
      toast("ok","Đã hoàn tác mục "+SET_BLOCKS[block].label+" về giá trị đã lưu");
      renderScreen(); return true;
    }
    var changed=SET_BLOCKS[block].keys.filter(function(k){
      return JSON.stringify(d[k])!==JSON.stringify(state.settings[k]);
    });
    SET_BLOCKS[block].keys.forEach(function(k){
      state.settings[k]=JSON.parse(JSON.stringify(d[k]));
    });
    if(typeof clearSettingsTouched==="function")clearSettingsTouched(block);
    pushActivity(MY_ADMIN,"Lưu cài đặt mục "+SET_BLOCKS[block].label,
      changed.length?changed.length+" mục đã thay đổi":"Không có thay đổi");
    toast("ok",MY_ADMIN+" (Admin) đã lưu mục "+SET_BLOCKS[block].label);
    renderScreen(); return true;
  }
  if(kind==="conn-edit"||kind==="conn-add"){
    if(state.dept!=="admin"){ toast("err","Chỉ Admin mới sửa cấu hình cổng kết nối"); return true; }
    openConnForm(kind==="conn-edit"?connById(arg):null);
    return true;
  }
  if(kind==="settings-conn"){
    var conn=connById(arg);
    if(!conn) return true;
    var now=nowTime()+" hôm nay";
    conn.last=now; conn.lastKind=conn.id==="pos"?"đồng bộ":conn.id==="sheets"?"ghi":conn.id==="drive"?"lưu":"kiểm tra";
    if(conn.id==="oracle"){
      pushActivity(MY_ADMIN,"Kiểm tra cổng Oracle Cloud",
        "Vẫn đang chờ hỗ trợ 261216-000770 · chưa phải đường chính");
      toast("ok","Oracle vẫn đang chờ hỗ trợ 261216-000770 · app không chạy qua cổng này");
    }else if(conn.id==="sheets"&&!state.settings.googleConnected){
      toast("err","Google chưa kết nối · kiểm tra cổng Google Drive trước");
      renderPreservingScroll(); return true;
    }else{
      if(conn.id==="drive"){
        state.settings.googleConnected=true;
        if(state.settingsDraft) state.settingsDraft.googleConnected=true;
      }
      var wasError=connStatus(conn)==="error";
      conn.status="run";
      pushActivity(MY_ADMIN,"Kiểm tra cổng kết nối "+conn.name,
        "Phục vụ "+(conn.dept||"Toàn hệ thống")+" · đang chạy lúc "+nowTime());
      toast("ok",conn.name+(wasError?" đã kết nối lại":" đang chạy")
        +(conn.id==="pos"?" · đã đồng bộ lúc "+nowTime():" · kiểm tra lúc "+nowTime()));
    }
    renderPreservingScroll(); return true;
  }
  if(kind==="perm-reset"){
    var pp=state.staffList.filter(function(x){return x.name===arg;})[0];
    if(!pp) return true;
    if(typeof markSettingsTouched==="function")markSettingsTouched("permLevels");
    settingsDraft().permLevels[arg]=permStdLevel(pp);
    toast("ok","Đã đưa "+arg+" về chuẩn "+permStdLevel(pp)+" · bấm Lưu phân quyền để áp dụng");
    renderScreen(); return true;
  }
  if(kind==="settings-gemini-check"){
    pushActivity(MY_ADMIN,"Kiểm tra máy đọc kg từ ảnh cân","Máy đọc số sẵn sàng cho ca cân");
    toast("ok","Máy đọc kg sẵn sàng · Kho vẫn kiểm tra số trước khi chốt");
    return true;
  }
  if(kind==="settings-add-my-ip"){
    var myIp="192.168.1.10";
    if(state.ipAllowlist.indexOf(myIp)>=0){ toast("err","IP "+myIp+" đã có trong danh sách rồi"); return true; }
    state.ipAllowlist.push(myIp);
    pushActivity(MY_ADMIN,"Thêm IP nội bộ "+myIp,"IP hiện tại của June (Admin) tại văn phòng");
    toast("ok","Đã thêm IP hiện tại "+myIp+" vào danh sách IP nội bộ");
    renderScreen(); return true;
  }
  if(kind==="settings-del-ip"){
    state.ipAllowlist=state.ipAllowlist.filter(function(ip){return ip!==arg;});
    pushActivity(MY_ADMIN,"Xóa IP nội bộ "+arg,"Danh sách IP nội bộ còn "+state.ipAllowlist.length+" mục");
    toast("ok","Đã xóa IP "+arg+" khỏi danh sách IP nội bộ");
    renderScreen(); return true;
  }
  if(kind==="pin-approve"||kind==="pin-reject"){
    var req=state.pinRequests.filter(function(r){return r.name===arg;})[0];
    if(kind==="pin-reject"){
      openModal("Từ chối cấp PIN tạm cho "+arg,"Ghi lý do, nhân viên nhận thông báo ngay",
        fieldHTML(["reason","Lý do từ chối","textarea","","Nhập lý do cụ thể",1]),
        "Từ chối",function(){
          var v=readForm([["reason","Lý do","textarea","","",1]]);
          if(!v){ toast("err","Chưa nhập lý do từ chối"); return; }
          state.pinRequests=state.pinRequests.filter(function(r){return r.name!==arg;});
          closeModal();
          pushNotif(personDeptKey(arg)||"admin","he-thong",
            MY_ADMIN+" (Admin) đã từ chối cấp PIN tạm cho "+arg,"Lý do: "+v.reason);
          pushActivity(MY_ADMIN,"Từ chối cấp PIN tạm cho "+arg,"Lý do: "+v.reason);
          toast("ok","Đã từ chối cấp PIN tạm cho "+arg);
          renderScreen();
        });
      return true;
    }
    state.pinRequests=state.pinRequests.filter(function(r){return r.name!==arg;});
    var tempPin=String(Math.floor(100000+Math.random()*900000));
    pushNotif(personDeptKey(arg)||"admin","he-thong",
      MY_ADMIN+" (Admin) đã cấp PIN tạm cho "+arg,
      "PIN dùng một lần, hết hạn 30 phút · đăng nhập xong đổi PIN mới ngay");
    pushActivity(MY_ADMIN,"Cấp PIN tạm cho "+arg,
      (req?req.dept+" · ":"")+"PIN dùng một lần, hết hạn 30 phút");
    openModal("PIN tạm của "+arg,
      "Hiện một lần cho June (Admin) · dùng một lần, hết hạn 30 phút · không gửi PIN qua Facebook",
      '<div class="photo-box done"><div><div style="font-size:30px;font-weight:800;letter-spacing:.18em">'
      +tempPin+'</div><div>PIN cũ và mọi phiên của '+esc(arg)+' đã mất hiệu lực</div></div></div>',
      "Đã ghi nhận",function(){ closeModal(); renderScreen(); });
    return true;
  }
  if(kind==="device-approve"||kind==="device-revoke"){
    var dp=String(arg).split("|"), dName=dp[0], dIdx=Number(dp[1]);
    var dev=(state.devices[dName]||[])[dIdx]; if(!dev) return true;
    if(kind==="device-approve"){
      dev.status="Đang dùng";
      pushNotif(personDeptKey(dName)||"admin","he-thong",
        MY_ADMIN+" (Admin) đã duyệt thiết bị "+dev.name+" của "+dName,"Thiết bị đã ghi nhận để chấm công");
      pushActivity(MY_ADMIN,"Duyệt thiết bị của "+dName,dev.name);
      toast("ok","Đã duyệt thiết bị "+dev.name+" của "+dName);
    }else{
      dev.status="Đã thu hồi";
      pushNotif(personDeptKey(dName)||"admin","he-thong",
        MY_ADMIN+" (Admin) đã thu hồi thiết bị "+dev.name+" của "+dName,"Thiết bị này không chấm công được nữa");
      pushActivity(MY_ADMIN,"Thu hồi thiết bị của "+dName,dev.name);
      toast("ok","Đã thu hồi thiết bị "+dev.name+" của "+dName);
    }
    renderScreen(); return true;
  }
  if(kind==="force-logout"){
    var ou=state.onlineUsers.filter(function(o){return o.name===arg;})[0];
    state.onlineUsers=state.onlineUsers.filter(function(o){return o.name!==arg;});
    if(ou) pushNotif(personDeptKey(arg)||"admin","he-thong",
      MY_ADMIN+" (Admin) đã đăng xuất phiên của "+arg,ou.device+" · IP "+ou.ip);
    pushActivity(MY_ADMIN,"Đăng xuất phiên của "+arg,ou?ou.dept+" · "+ou.device:"");
    toast("ok","Đã đăng xuất phiên của "+arg);
    renderScreen(); return true;
  }
  if(kind==="err-pay"||kind==="err-del"){
    var ep=String(arg).split("|"), who=ep[0], ei=Number(ep[1]);
    var list=personErrors(who), entry=list[ei]; if(!entry) return true;
    if(kind==="err-pay"){
      entry.paid=true;
      pushNotif(personDeptKey(who)||"admin","he-thong",MY_ADMIN+" (Admin) ghi nhận "+who+" đã nộp phạt lỗi "+entry.code,fmtMoney(entry.fine));
      pushActivity(MY_ADMIN,"Ghi nhận nộp phạt của "+who,"Lỗi "+entry.code+" · "+fmtMoney(entry.fine));
      toast("ok","Đã ghi nhận "+who+" nộp phạt "+fmtMoney(entry.fine)); renderScreen(); return true;
    }
    openModal("Xóa lỗi "+entry.code+" của "+who,"Thao tác này cần xác nhận. Dữ liệu đã xóa vẫn giữ vết để đối soát.","","Xóa lỗi",function(){
      list.splice(ei,1); closeModal();
      pushActivity(MY_ADMIN,"Xóa lỗi "+entry.code+" của "+who,"Có giữ vết để đối soát");
      toast("ok",MY_ADMIN+" (Admin) đã xóa lỗi "+entry.code+" của "+who); renderScreen();
    });
    return true;
  }
  if(kind==="approve-suggest"||kind==="reject-suggest"){
    var g=state.khoSuggests.filter(function(x){return x.id===arg;})[0]; if(!g) return true;
    if(kind==="approve-suggest"){
      g.status="Đã duyệt"; g.approvedBy=MY_ADMIN+" (Admin)";
      pushNotif("kho","he-thong","June (Admin) đã duyệt đề xuất nhập "+g.prod,g.by+" đề xuất · Kho tạo phiếu nhập khi hàng về");
      pushActivity(MY_ADMIN,"Duyệt đề xuất nhập "+g.prod,g.by+" đề xuất · "+g.qty);
      toast("ok","June (Admin) đã duyệt đề xuất nhập "+g.prod+" của "+g.by);
      renderScreen(); return true;
    }
    var body=fieldHTML(["reason","Lý do từ chối (cần nhập)","textarea","","Nhập lý do cụ thể",1]);
    openModal("Từ chối đề xuất nhập "+g.prod,"Ghi lý do, Kho nhận thông báo ngay",body,"Từ chối đề xuất",function(){
      var v=readForm([["reason","Lý do","textarea","","",1]]);
      if(!v){ toast("err","Chưa nhập lý do từ chối"); return; }
      g.status="Từ chối"; g.approvedBy=MY_ADMIN+" (Admin)"; g.rejectReason=v.reason;
      closeModal();
      pushNotif("kho","he-thong","June (Admin) đã từ chối đề xuất nhập "+g.prod,g.by+" đề xuất · lý do: "+v.reason);
      pushActivity(MY_ADMIN,"Từ chối đề xuất nhập "+g.prod,g.by+" đề xuất · lý do: "+v.reason);
      toast("ok","June (Admin) đã từ chối đề xuất nhập "+g.prod);
      renderScreen();
    });
    return true;
  }
  if(kind==="weigh-out"){
    var t=weighTicket(arg); if(!t) return true;
    var pend=t.lines.filter(function(l){return l.st==="cho";})[0];
    if(!pend){ toast("err","Phiếu này không còn dòng chờ cân để báo hết hàng"); return true; }
    var body2=fieldHTML(["reason","Lý do hết hàng (cần nhập)","textarea","","Ví dụ: tôm sú đã hết dưới kho",1]);
    openModal("Báo hết hàng · "+pend.prod,"Sale "+t.sale+" nhận thông báo ngay để đặt hàng hoặc gọi lại cân",body2,"Báo hết hàng",function(){
      var v=readForm([["reason","Lý do","textarea","","",1]]);
      if(!v){ toast("err","Chưa nhập lý do hết hàng"); return; }
      pend.st="het"; pend.khoBy=MY_KHO; pend.hetReason=v.reason;
      updateWeighStatus(t); closeModal();
      pushNotif("sale","he-thong",MY_KHO+" báo hết hàng "+pend.prod+" phiếu "+t.id,"Phiếu của "+t.sale+" · lý do: "+v.reason+" · đặt hàng hoặc gọi lại cân");
      pushActivity(MY_KHO,"Báo hết hàng phiếu "+t.id,pend.prod+" · Sale "+t.sale+" tạo phiếu · lý do: "+v.reason);
      toast("ok",MY_KHO+" đã báo hết hàng "+pend.prod+" cho Sale "+t.sale);
      renderScreen();
    });
    return true;
  }
  if(kind==="weigh-restock"){
    var t2=weighTicket(arg); if(!t2) return true;
    t2.lines.forEach(function(l){ if(l.st==="het"||l.st==="da-dat"){ l.st="cho"; l.khoBy=""; } });
    updateWeighStatus(t2);
    pushNotif("sale","he-thong",MY_KHO+" báo đã có hàng lại phiếu "+t2.id,"Phiếu của "+t2.sale+" quay lại chờ cân");
    pushActivity(MY_KHO,"Báo đã có hàng lại phiếu "+t2.id,"Sale "+t2.sale+" tạo phiếu");
    toast("ok",MY_KHO+" đã báo có hàng lại, phiếu "+t2.id+" quay lại chờ cân");
    renderScreen(); return true;
  }
  if(kind==="weigh-recall"||kind==="weigh-ordered"){
    var rp=String(arg).split("|"), t3=weighTicket(rp[0]), l3=t3?t3.lines[Number(rp[1])]:null;
    if(!t3||!l3) return true;
    if(kind==="weigh-recall"){
      if(l3.st==="da-lay"){ toast("err","Dòng đã xác nhận lấy và trừ kho, cần hoàn kho trước khi gọi lại cân"); return true; }
      if(l3.recall>=2){ toast("err","Phiếu này đã gọi lại cân đủ 2 lần"); return true; }
      l3.recall++; l3.st="cho"; l3.kg=""; l3.khoBy=""; l3.photo="";
      updateWeighStatus(t3);
      pushNotif("kho","he-thong",MY_SALE+" gọi lại cân "+l3.prod+" phiếu "+t3.id,"Lần "+l3.recall+"/2 · phiếu quay lại chờ cân, loa Kho báo lại");
      pushActivity(MY_SALE,"Gọi lại cân phiếu "+t3.id,l3.prod+" · lần "+l3.recall+"/2");
      toast("ok",MY_SALE+" đã gọi lại cân "+l3.prod+" lần "+l3.recall+"/2");
    }else{
      l3.st="da-dat"; l3.orderedBy=MY_SALE;
      updateWeighStatus(t3);
      pushNotif("kho","he-thong",MY_SALE+" đã đặt hàng "+l3.prod+" phiếu "+t3.id,"Hàng về Kho báo lại để cân tiếp");
      pushActivity(MY_SALE,"Đã đặt hàng cho phiếu cân "+t3.id,l3.prod);
      toast("ok",MY_SALE+" đã ghi đã đặt hàng "+l3.prod);
    }
    renderScreen(); return true;
  }
  if(kind==="stock-receive"){
    var s=findStockSlip("in",arg); if(!s||s.status!=="Chờ hàng về") return true;
    s.status="Đã nhập"; s.tone="green";
    invAdjust(s.prod,Number(String(s.qty).replace(",",".")),MY_KHO,"Xác nhận hàng về phiếu nhập "+s.id);
    pushNotif("admin","he-thong",MY_KHO+" xác nhận hàng về phiếu nhập "+s.id,s.prod+" "+s.qty+" "+s.unit+" · tồn đã cộng");
    pushActivity(MY_KHO,"Xác nhận hàng về phiếu nhập "+s.id,s.prod+" "+s.qty+" "+s.unit);
    toast("ok",MY_KHO+" đã xác nhận hàng về "+s.prod+" "+s.qty+" "+s.unit+", tồn đã cộng");
    renderScreen(); return true;
  }
  if(kind==="slip-cancel"){
    var cp=String(arg).split("|"), ckind=cp[0], slip=findStockSlip(ckind,cp[1]);
    if(!slip||slip.cancelled) return true;
    if(ckind==="out"&&slip.why==="Sang chế biến"&&state.khoProcess.some(function(b){return b.slipId===slip.id;})){
      toast("err","Phiếu đã sang chế biến, không hủy được nữa"); return true;
    }
    var body3=fieldHTML(["reason","Lý do hủy phiếu (cần nhập)","textarea","","Ví dụ: tạo nhầm số lượng",1]);
    openModal("Hủy phiếu "+slip.id+" · "+slip.prod,
      "Hủy phiếu giữ vết để đối soát, tồn được hoàn lại. Kho không xóa phiếu, chỉ Admin mới xóa được.",
      body3,"Hủy phiếu",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v){ toast("err","Chưa nhập lý do hủy phiếu"); return; }
        var qtyNum=Number(String(slip.qty).replace(",","."));
        if(ckind==="in"&&slip.status==="Đã nhập") invAdjust(slip.prod,-qtyNum,MY_KHO,"Hủy phiếu nhập "+slip.id+" · "+v.reason);
        if(ckind==="out") invAdjust(slip.prod,qtyNum,MY_KHO,"Hủy phiếu xuất "+slip.id+" · "+v.reason);
        slip.cancelled=MY_KHO+" hủy lúc "+nowTime()+" · lý do: "+v.reason;
        closeModal();
        pushNotif("admin","he-thong",MY_KHO+" đã hủy phiếu "+slip.id,slip.prod+" "+slip.qty+" "+slip.unit+" · lý do: "+v.reason+" · tồn đã hoàn");
        pushActivity(MY_KHO,"Hủy phiếu "+slip.id,slip.prod+" "+slip.qty+" "+slip.unit+" · lý do: "+v.reason);
        toast("ok",MY_KHO+" đã hủy phiếu "+slip.id+", tồn đã hoàn lại");
        renderScreen();
      });
    return true;
  }
  if(kind==="check-approve"){
    var c=state.khoChecks.filter(function(x){return x.id===arg;})[0]; if(!c) return true;
    c.status="Đã duyệt"; c.approvedBy=MY_KHO;
    var x=invFind(c.prod); if(x){ x.book=x.real; }
    pushNotif("admin","he-thong",MY_KHO+" đã duyệt giải trình lệch tồn "+c.prod,c.explainBy+" giải trình: "+c.explain+" · tồn sổ đã chỉnh theo thực tế");
    pushActivity(MY_KHO,"Duyệt giải trình lệch tồn "+c.prod,c.explain||"");
    toast("ok",MY_KHO+" đã duyệt giải trình lệch tồn "+c.prod+", tồn sổ đã chỉnh theo thực tế");
    renderScreen(); return true;
  }
  if(kind==="process-close"){
    var b=state.khoProcess.filter(function(x){return x.id===arg;})[0]; if(!b) return true;
    b.status="Đã xong";
    pushActivity(MY_KHO,"Đóng mẻ chế biến "+b.id,"Thành phẩm "+fmtKg(b.outKg)+" kg · dư "+fmtKg(b.leftKg)+" kg · hủy "+fmtKg(b.wasteKg)+" kg");
    toast("ok",MY_KHO+" đã đóng mẻ chế biến "+b.id); renderScreen(); return true;
  }
  if(kind==="recon-close"){
    var r=state.recon;
    if(r.closed){ toast("err","Phiên đối soát đã chốt rồi"); return true; }
    openModal("Chốt phiên đối soát trừ kho",
      "Chốt phiên mới trừ kho: "+r.matchedCount+" dòng khớp sẽ trừ tồn, "+r.mismatch.length+" dòng không khớp chờ June (Admin) xử lí, chưa trừ.",
      '<div class="d-row"><span>Người chốt phiên</span><b>'+esc(MY_KHO)+'</b></div>'
      +'<div class="d-row"><span>Dòng khớp trừ kho</span><b>'+r.matchedCount+' dòng</b></div>'
      +'<div class="d-row"><span>Dòng không khớp</span><b>'+r.mismatch.length+' dòng · chờ Admin</b></div>',
      "Chốt phiên",function(){
        var slip={id:nextSlipId("PX",state.stockOut),prod:"Hàng đối soát trừ kho",qty:String(r.matchedCount),
          unit:"dòng",why:"Đối soát trừ kho hôm nay",by:MY_KHO,time:nowTime()+" hôm nay",
          status:"Đã chốt phiên",tone:"blue",photo:"",photoLabel:"Ảnh phiếu xuất đối soát trừ kho",
          note:"",expect:"",cancelled:""};
        state.stockOut.unshift(slip);
        r.matched.forEach(function(m){ invAdjust(m.prod,-m.qty,MY_KHO,"Đối soát trừ kho phiếu "+slip.id+" đơn "+m.order); });
        r.closed=true; r.closedBy=MY_KHO; r.slipId=slip.id;
        closeModal();
        pushNotif("admin","he-thong",MY_KHO+" đã chốt phiên đối soát trừ kho","Phiếu xuất "+slip.id+" · "+r.matchedCount+" dòng khớp đã trừ tồn · "+r.mismatch.length+" dòng không khớp chờ xử lí");
        pushActivity(MY_KHO,"Chốt phiên đối soát trừ kho","Phiếu xuất "+slip.id+" · "+r.matchedCount+" dòng khớp");
        toast("ok",MY_KHO+" đã chốt phiên, phiếu xuất trừ kho "+slip.id+" đã tạo");
        renderScreen();
      });
    return true;
  }
  if(kind==="recon-new"){
    state.recon={by:MY_KHO,closed:false,closedBy:"",slipId:"",matchedCount:0,matched:[],mismatch:[]};
    pushActivity(MY_KHO,"Mở phiên đối soát trừ kho mới","");
    toast("ok",MY_KHO+" đã mở phiên đối soát mới, quét dòng hàng để đối soát");
    renderScreen(); return true;
  }
  if(kind==="inv-detail"){
    var x2=invFind(arg); if(!x2) return true;
    var diff=Math.round((x2.real-x2.book)*100)/100;
    var body4='<div class="d-row"><span>Tồn sổ</span><b>'+fmtQty(x2.book)+" "+esc(x2.unit)+'</b></div>'
      +'<div class="d-row"><span>Tồn thực tế</span><b>'+fmtQty(x2.real)+" "+esc(x2.unit)+'</b></div>'
      +'<div class="d-row"><span>Lệch tồn</span><b>'+(diff===0?"Khớp":fmtQty(diff)+" "+esc(x2.unit))+'</b></div>'
      +'<div class="d-row"><span>Mức tối thiểu</span><b>'+fmtQty(x2.min)+" "+esc(x2.unit)+'</b></div>'
      +'<div class="d-row"><span>Người kiểm gần nhất</span><b>'+esc(x2.checkedBy)+' · '+esc(x2.checkTime)+'</b></div>'
      +'<h3 style="margin:14px 0 4px;font-size:14px">Lịch sử biến động tồn</h3><div class="rows">'
      +x2.history.map(function(hx){
        return rowHTML({t:hx.txt,s:hx.by+" · "+hx.time,amt:(hx.delta>0?"+":"")+fmtQty(hx.delta)+" "+x2.unit,acts:[]});
      }).join("")+'</div>';
    openModal(x2.prod,"Tra cứu tồn kho · kiểm soát hàng hóa số lượng dưới kho",body4,"",null);
    return true;
  }
  return false;
}

/* Đồng bộ ban đầu: lịch tháng của tôi khớp lịch chung cả đội,
   trạng thái phiếu cân tính từ từng dòng */
