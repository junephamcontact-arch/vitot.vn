"use strict";
FORMS["kpi-weights"]={t:"Sửa trọng số điểm KPI",sub:"Tổng trọng số cần bằng 100",
  fields:[["dt","Doanh thu","number","40","",1],["ln","Lợi nhuận","number","15","",1],["chot","Tỉ lệ chốt KH mới","number","15","",1],
          ["gttb","Giá trị trung bình/đơn","number","10","",1],["thaido","Thái độ","number","20","",1]],
  done:function(){return "Đã cập nhật trọng số điểm KPI, điểm cả đội tính lại";}};
FORMS["report-edit"]={t:"Sửa báo cáo",sub:"Lưu sẽ giữ vết và thông báo cho Sale",
  fields:[["date","Ngày báo cáo","date","2026-12-15","",1],["orders","Tổng đơn","number","","",1],
          ["lead","Lead","number","","",1],["newOrders","Đơn lead mới","number","","",1],
          ["rev","Doanh thu (đ)","number","","",1],
          ["reason","Lý do sửa (bắt buộc, ghi nhật ký)","textarea","","Ví dụ: Sale điền nhầm số…",1]],
  done:function(){return "Đã sửa báo cáo và giữ vết sửa, KPI tính lại";}};
FORMS["sale-mode"]={t:"Sửa hình thức mặc định",sub:"Đăng ký theo ngày thắng hình thức mặc định",
  fields:[["mode","Hình thức mặc định","select",["Offline","Online","Parttime"]]],
  done:function(v){return "Đã cập nhật hình thức mặc định: "+v.mode;}};
FORMS["schedule-edit"]={t:"Sửa đăng ký lịch",sub:"Đăng ký theo ngày thắng hình thức mặc định · giờ làm hiện dưới tên trong bảng lịch",
  fields:[["day","Ngày","select",WEEK_DAYS],["mode","Hình thức","select",["Offline","Online","Parttime","Nghỉ"]],
          ["hours","Giờ làm","text","","Ví dụ: 08:30–12:00 · 13:30–18:00",1]],
  done:function(v){return "Đã đổi đăng ký "+v.day+" thành "+v.mode+" · giờ làm "+v.hours;}};
FORMS["penalty"]={t:"Ghi lỗi",sub:"Chọn bộ phận rồi chọn nhân viên và mã lỗi của bộ phận đó · ghi xong nhân viên nhận thông báo ngay",
  fields:[["dept","Bộ phận","select",ERR_DEPTS.map(function(d){return d[1];})],
          ["who","Nhân viên","select",SALE9],
          ["code","Mã lỗi","select",errCodeOptions("sale")],
          ["note","Mô tả lỗi","textarea","","",1]],
  done:function(v){return "Đã ghi lỗi "+v.code.split(" ")[0]+" cho "+v.who+" ("+v.dept+")";}};
FORMS["attitude"]={t:"Chấm thái độ 4 mục",sub:"Mỗi mục 0–5 điểm, tổng thang 20",
  fields:[["who","Sale","select",SALE9],["a1","Tuân thủ quy trình (0–5)","number","4","",1],
          ["a2","Báo cáo đúng giờ, đủ, trung thực (0–5)","number","4","",1],
          ["a3","Thái độ với khách (0–5)","number","4","",1],["a4","Tinh thần đồng đội (0–5)","number","4","",1]],
  done:function(v){return "Đã chấm thái độ cho "+v.who;}};
FORMS["review"]={t:"Đánh giá năng lực",sub:"Đánh giá theo kỳ, Sale xem được điểm của mình",
  fields:[["who","Sale","select",SALE9],["score","Điểm (0–10)","number","","",1],["note","Nhận xét","textarea","","",1]],
  done:function(v){return "Đã lưu đánh giá "+v.score+"/10 cho "+v.who;}};
FORMS["mismatch"]={t:"Xử lí dòng không khớp",sub:"Khớp lại đúng sản phẩm thì mới trừ kho",
  fields:[["how","Cách xử lí","select",["Khớp lại đúng sản phẩm","Báo Kho kiểm lại","Hủy dòng này"]],
          ["note","Ghi chú","textarea","","",1]],
  done:function(){return "Đã xử lí dòng không khớp, kho chỉ trừ khi khớp đúng";}};
FORMS["ot"]={t:"Đăng ký OT",sub:"Quản lí duyệt OT trong màn Lịch Sale",
  fields:[["day","Ngày","date","2026-12-15","",1],["from","Từ giờ","text","17:30","",1],["to","Đến giờ","text","19:30","",1],
          ["mode","Hình thức làm việc","select",["Offline","Online","Parttime"]],["why","Lý do","textarea","","",1]],
  done:function(v){return "Đã đăng ký OT "+v.from+"–"+v.to+", chờ duyệt";}};
FORMS["weigh-take"]={t:"Xác nhận lấy hàng cân",sub:"Mã đơn theo từng dòng, xác nhận dòng nào trừ kho dòng đó",
  fields:[["order","Mã đơn gắn với dòng này","text","","Ví dụ: 251101",1]],
  done:function(v){return "Đã xác nhận lấy và trừ kho theo mã đơn "+v.order;}};
FORMS["weigh-do"]={t:"Cân hàng + chụp ảnh",sub:"Chụp ảnh cân, máy tự quét số kg rồi lưu · chưa quét được thì chụp lại",
  fields:[["line","Dòng sản phẩm cân","search-select",["Dòng 1"],"Dòng 1",1],["kg","Số kg máy quét","number","","Chụp ảnh cân để quét",1]],
  photo:true,photoText:"ảnh cân",done:function(v){return "Đã cân xong "+String(v.kg).replace(".",",")+" kg kèm ảnh cân, Sale đã nghe báo";}};
FORMS["stock-in"]={t:"Tạo phiếu nhập hàng",sub:"Ảnh nhập hàng chụp trực tiếp hoặc tải lên, tùy chọn · không có ảnh vẫn lưu được phiếu · tạo xong chốt luôn",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["qty","Số lượng","number","","",1],
          ["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],
          ["expect","Ngày về dự kiến (đặt trước, để trống nếu hàng đã về)","date","",""],
          ["note","Ghi chú","textarea","",""]],
  photo:true,photoOptional:true,photoText:"ảnh nhập hàng",done:function(v){return "Đã tạo phiếu nhập "+v.prod+" · "+v.qty+" "+v.unit;}};
FORMS["stock-out"]={t:"Tạo phiếu xuất hàng",sub:"Ảnh xuất hàng chụp trực tiếp hoặc tải lên, tùy chọn · không có ảnh vẫn lưu được phiếu · xuất vượt tồn chưa lưu được",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["qty","Số lượng","number","","",1],
          ["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],
          ["why","Mục đích xuất *","select",["","Sang chế biến","Xuất bán","Hủy hàng hỏng","Chuyển kho"]],
          ["note","Ghi chú","textarea","",""]],
  photo:true,photoOptional:true,photoText:"ảnh xuất hàng",done:function(v){return "Đã tạo phiếu xuất "+v.prod+" · "+v.qty+" "+v.unit;}};
FORMS["stock-check"]={t:"Tạo phiếu kiểm kho",sub:"Lệch so tồn sổ cần giải trình",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["real","Tồn thực tế đếm được","number","","",1],
          ["note","Ghi chú","textarea","",""]],
  done:function(v){return "Đã ghi kiểm kho "+v.prod+": thực tế "+v.real;}};
FORMS["process"]={t:"Phiếu sang chế biến",sub:"Gõ tên sản phẩm, mã mẫu hoặc mã phiếu để chọn phiếu sang chế biến còn tồn",
  fields:[["slip","Sản phẩm / phiếu sang chế biến","search-select",["Chưa có phiếu còn tồn"],"Chưa có phiếu còn tồn",1],
          ["kg","Kg đưa vào chế biến","number","","",1]],
  done:function(v){return "Đã tạo mẻ chế biến "+v.kg+" kg";}};
FORMS["process-kg"]={t:"Ghi kg thành phẩm",sub:"Cân kg thực tế 2 số thập phân theo từng lần cân",
  fields:[["out","Kg thành phẩm","number","","Ví dụ: 8.20",1]],
  done:function(v){return "Đã ghi thành phẩm "+String(v.out).replace(".",",")+" kg";}};
FORMS["process-left"]={t:"Ghi phần dư còn dùng",sub:"Phần dư ghi riêng, không gộp vào hao hụt",
  fields:[["left","Kg phần dư","number","","Ví dụ: 1.20",1]],
  done:function(v){return "Đã ghi phần dư "+String(v.left).replace(".",",")+" kg riêng, không gộp vào hao hụt";}};
FORMS["process-waste"]={t:"Ghi hàng hủy chế biến",sub:"Hàng hủy kèm ảnh chụp + lý do rồi mới ghi được",
  fields:[["waste","Kg hàng hủy","number","","Ví dụ: 0.30",1],["why","Lý do hủy","textarea","","Ghi lý do cụ thể",1]],
  photo:true,photoText:"ảnh hàng hủy",done:function(v){return "Đã ghi hàng hủy "+String(v.waste).replace(".",",")+" kg kèm ảnh và lý do";}};
FORMS["suggest"]={t:"Đề xuất nhập",sub:"Gửi June (Admin) duyệt, duyệt xong tạo phiếu nhập khi hàng về",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["qty","Số lượng đề xuất","number","","",1],
          ["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],["why","Lý do","textarea","","",1]],
  done:function(v){return "Đã gửi đề xuất nhập "+v.prod+" cho Admin duyệt";}};
FORMS["remind"]={t:"Tạo / giao nhắc việc",sub:"Người được giao nhận thông báo ngay",
  fields:[["title","Nội dung việc","text","","Ví dụ: Rà soát đơn tồn cuối ca",1],
          ["who","Giao cho tài khoản","select",SALE9.map(function(n){return n+" (Sale)";})
            .concat(KHO_STAFF.map(function(n){return n+" (Kho)";}))
            .concat(["Vận đơn trực ca (Vận đơn)","Lê Tuấn Sơn (Ship)","June (Admin)"])],
          ["due","Hạn xong","text","","Ví dụ: 12:00 hôm nay",1]],
  done:function(v){return DEPTS[state.dept].user+" đã giao việc “"+v.title+"” cho "+v.who;}};
FORMS["explain"]={t:"Giải trình lệch tồn",sub:"Quản lí Kho duyệt giải trình, duyệt xong tồn sổ chỉnh theo thực tế",
  fields:[["reason","Nội dung giải trình","textarea","","Ví dụ: cua hao nước trong lúc chờ cân",1]],
  done:function(){return "Đã gửi giải trình lệch tồn cho quản lí Kho duyệt";}};
FORMS["recon-scan"]={t:"Quét thêm dòng đối soát",sub:"Trong lúc quét không trừ kho, Kho chốt phiên mới trừ",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["qty","Số lượng","number","","",1],
          ["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng","g"]],
          ["order","Mã đơn","text","","Ví dụ: 251090",1]],
  done:function(v){return "Đã quét dòng "+v.prod+" vào phiên đối soát";}};
FORMS["att-mode"]={t:"Sửa hình thức làm việc hôm nay",sub:"Đăng ký theo ngày thắng hình thức mặc định",
  fields:[["mode","Hình thức hôm nay","select",["Offline","Online","Parttime","Nghỉ","Nghỉ phép"]]],
  done:function(v){return "Đã sửa hình thức hôm nay thành "+v.mode;}};
FORMS["kho-unit"]={t:"Thêm đơn vị tính",fields:[["name","Tên đơn vị","text","","Ví dụ: thùng",1]],
  done:function(v){return "Đã thêm đơn vị tính "+v.name;}};
FORMS["kho-stage"]={t:"Thêm công đoạn chế biến",fields:[["name","Tên công đoạn","text","","Ví dụ: Cấp đông",1]],
  done:function(v){return "Đã thêm công đoạn "+v.name;}};
FORMS["kho-norm"]={t:"Thêm định mức quy đổi",
  fields:[["prod","Sản phẩm","product","Cua thịt Y8","Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",1],["from","Từ đơn vị","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],
          ["to","Sang đơn vị","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],["ratio","Hệ số quy đổi","number","","",1]],
  done:function(v){return "Đã thêm định mức quy đổi cho "+v.prod;}};
FORMS["kho-min"]={t:"Sửa mức tồn tối thiểu",sub:"Tồn thực tế dưới mức này sẽ cảnh báo sắp hết hàng",
  fields:[["min","Mức tồn tối thiểu","number","","",1]],
  done:function(v){return "Đã cập nhật mức tồn tối thiểu thành "+v.min;}};
FORMS["kho-sched"]={t:"Đăng ký ca Kho",sub:"Đăng ký ca theo ngày cho "+MY_KHO,
  fields:[["day","Ngày","select",WEEK_DAYS],["ca","Ca làm","select",["Sáng","Chiều","Cả ngày","Nghỉ"]]],
  done:function(v){return MY_KHO+" đã đăng ký "+v.day+": ca "+v.ca;}};
FORMS["ip-add"]={t:"Thêm IP nội bộ",sub:"IP đơn hoặc dải IP dạng 192.168.1.0/24 · chỉ Admin thêm được",
  fields:[["ip","IP / dải IP nội bộ","text","","Ví dụ: 192.168.1.50 hoặc 192.168.1.0/24",1]],
  done:function(v){return "Đã thêm IP nội bộ "+v.ip.trim();}};
FORMS["device"]={t:"Đăng ký thiết bị",sub:"Hệ thống tự ghi nhận thiết bị đang dùng, không cần Admin duyệt",
  fields:[["name","Tên thiết bị","text","","Ví dụ: Điện thoại cá nhân",1]],
  done:function(v){return "Đã ghi nhận thiết bị đang dùng "+v.name;}};

function cloneForm(f,fields,sub){
  return {t:f.t,sub:sub||f.sub,fields:fields,done:f.done,check:f.check,photo:f.photo,photoOptional:f.photoOptional,photoText:f.photoText};
}
function formDefaults(name,arg,f){
  function setField(fields,key,val){
    return fields.map(function(fd){
      if(fd[0]!==key) return fd;
      var c=fd.slice(); if(c[2]==="select") c[4]=val; else if(c[2]==="textarea") c[3]=val; else c[3]=val;
      return c;
    });
  }
  function setOptions(fields,key,opts,sel){
    return fields.map(function(fd){
      if(fd[0]!==key) return fd;
      var c=fd.slice(); c[3]=opts; if(sel!=null) c[4]=sel; return c;
    });
  }
  if(name==="promo"&&arg!==""&&arg!=null&&state.promos[Number(arg)]){
    var p=state.promos[Number(arg)], fields=f.fields;
    fields=setField(fields,"name",p.name); fields=setField(fields,"price",p.price);
    fields=setField(fields,"sale",p.salePrice); fields=setOptions(fields,"img",["Ảnh cua thịt","Ảnh bào ngư","Ảnh tôm sú","Ảnh mực ống"],p.img);
    fields=setField(fields,"from",p.from); fields=setField(fields,"to",p.to);
    fields=setOptions(fields,"status",["Đang chạy","Sắp chạy","Đã kết thúc"],p.status);
    fields=setField(fields,"note",p.note);
    return cloneForm(f,fields,"Sửa chương trình của "+p.by+" · đủ 8 trường");
  }
  if(name==="sale-mode"&&arg&&salePerson(arg)){
    var sp=salePerson(arg);
    return cloneForm(f,setOptions(f.fields,"mode",["Offline","Online","Parttime"],sp.mode),
      "Hình thức mặc định của "+arg+" · đăng ký theo ngày thắng mặc định");
  }
  if(name==="schedule-edit"&&arg){
    var modes=state.scheduleWeek[arg]||[], sp2=salePerson(arg);
    var sf=setOptions(f.fields,"mode",["Offline","Online","Parttime","Nghỉ"],modeLabel(modes[0]||"cty"));
    sf=setField(sf,"hours",sp2?sp2.workHours:"");
    return cloneForm(f,sf,"Lịch tuần 15/12–21/12 của "+arg+" · giờ làm "+(sp2?sp2.workHours:""));
  }
  if(name==="report-edit"&&arg&&salePerson(arg)){
    var rp=salePerson(arg), rf=f.fields, rDate=rp.today.reportDate||"2026-12-15";
    rf=setField(rf,"date",rDate); rf=setField(rf,"orders",rp.today.orders);
    rf=setField(rf,"lead",rp.today.lead); rf=setField(rf,"newOrders",rp.today.newOrders);
    rf=setField(rf,"rev",rp.today.rev);
    return cloneForm(f,rf,rp.today.reported&&rp.today.reportTime
      ?"Giờ báo cáo lần đầu: "+rDate.split("-").reverse().join("/")+" "+rp.today.reportTime
      :"Chưa nộp báo cáo");
  }
  if(name==="attitude"&&arg&&salePerson(arg)){
    var ap=salePerson(arg), af=setOptions(f.fields,"who",SALE9,arg);
    ["a1","a2","a3","a4"].forEach(function(k,i){ af=setField(af,k,ap.attitude[i]); });
    return cloneForm(f,af,"Chấm thái độ cho "+arg+" · mỗi mục 0–5 điểm");
  }
  if(name==="review"&&arg&&salePerson(arg)){
    var vp=salePerson(arg), vf=setOptions(f.fields,"who",SALE9,arg);
    if(vp.review){ vf=setField(vf,"score",vp.review.score); vf=setField(vf,"note",vp.review.note); }
    return cloneForm(f,vf,"Đánh giá năng lực "+arg+" kỳ tháng 12/2026");
  }
  if(name==="penalty"){
    var deptKey=arg?(errDeptOfCode(arg)||"sale"):"sale";
    var pf=setOptions(f.fields,"dept",ERR_DEPTS.map(function(d){return d[1];}),errDeptLabel(deptKey));
    pf=setOptions(pf,"who",errPeopleOf(deptKey),errPeopleOf(deptKey)[0]);
    var opts=errCodeOptions(deptKey);
    var sel=arg?opts.filter(function(o){return o.split(" ")[0]===arg;})[0]:opts[0];
    pf=setOptions(pf,"code",opts,sel);
    var info=arg?errInfo(arg):null;
    return cloneForm(f,pf,info
      ?"Ghi lỗi "+info[0]+" · bộ phận "+errDeptLabel(deptKey)+" · "+(info[3]?"phạt "+fmtMoney(info[3]):"nhắc nhở")
      :"Chọn bộ phận rồi chọn nhân viên và mã lỗi của bộ phận đó");
  }
  if(name==="weigh-do"&&arg&&weighTicket(arg)){
    var t=weighTicket(arg), pend=t.lines.map(function(l,i){return {l:l,i:i};}).filter(function(x){return x.l.st==="cho";});
    var opts=pend.map(function(x){
      var prod=productByValue(x.l.prod)||{};
      var value="Dòng "+(x.i+1)+" · "+x.l.prod+(x.l.note?" · "+x.l.note:"");
      return {value:value,label:value,code:prod.code||"",
        unit:prod.unit||"",stock:prod.stock,min:prod.min,
        meta:(prod.code?prod.code+" · ":"")
          +(prod.stock!=null?"Tồn "+fmtQty(prod.stock)+" "+prod.unit+" · ĐVT "+prod.unit:"")
          +(x.l.note?" · "+x.l.note:""),
        search:value+" "+(prod.code||"")+" "+(prod.unit||"")};
    });
    return cloneForm(f,setOptions(f.fields,"line",
      opts.length?opts:["Không còn dòng chờ cân"],
      opts.length?opts[0].value:"Không còn dòng chờ cân"),
      "Phiếu "+t.id+" của Sale "+t.sale+" · gõ tên/mã mẫu để chọn dòng cân");
  }
  if(name==="stock-in"||name==="stock-out"||name==="stock-check"||name==="suggest"||name==="recon-scan"||name==="kho-norm"){
    var fields2=setField(f.fields,"prod",invProducts()[0]);
    if(name==="stock-in"&&arg&&String(arg).indexOf("suggest|")===0){
      var g=state.khoSuggests.filter(function(x){return x.id===String(arg).split("|")[1];})[0];
      if(g){
        fields2=setField(fields2,"prod",g.prodLabel);
        fields2=setField(fields2,"qty",g.qtyNum);
        fields2=setOptions(fields2,"unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"],g.unit);
        return cloneForm(f,fields2,"Tạo phiếu nhập từ đề xuất "+g.id+" của "+g.by+" · "+g.approvedBy+" đã duyệt");
      }
    }
    return cloneForm(f,fields2);
  }
  if(name==="process"){
    var slips=state.stockOut.filter(function(x){if((x.exportType||x.purpose||x.why)!=="Sang chế biến"||x.cancelled)return false;var used0=state.khoProcess.filter(function(b){return b.slipId===x.id;}).reduce(function(s,b){return s+b.inKg;},0);return Number(String(x.qty).replace(",","."))-used0>0.001;});
    var opts2=slips.map(function(x){
      var used=state.khoProcess.filter(function(b){return b.slipId===x.id;}).reduce(function(s,b){return s+b.inKg;},0);
      var remain=Math.round((Number(String(x.qty).replace(",","."))-used)*100)/100;
      var prod=productByValue(x.prod)||{};
      var value=x.id+" · "+x.prod+" còn "+fmtKg(remain)+" kg";
      return {value:value,label:x.prod+" · "+x.id,
        code:prod.code||"",unit:"kg",stock:remain,min:null,
        meta:"Phiếu "+x.id+" · còn "+fmtKg(remain)+" kg · ĐVT kg"
          +(prod.stock!=null?" · tồn kho "+fmtQty(prod.stock)+" "+prod.unit:""),
        search:value+" "+(prod.code||"")+" kg"};
    });
    return cloneForm(f,setOptions(f.fields,"slip",
      opts2.length?opts2:["Chưa có phiếu sang chế biến còn tồn"],
      opts2.length?opts2[0].value:"Chưa có phiếu sang chế biến còn tồn"));
  }
  if((name==="process-kg"||name==="process-left"||name==="process-waste")&&arg){
    var b=state.khoProcess.filter(function(x){return x.id===arg;})[0];
    if(b) return cloneForm(f,f.fields,"Mẻ "+b.id+" · "+b.title+" · "+b.by+" chế biến · còn "+fmtKg(batchRemain(b))+" kg chưa ghi");
  }
  if(name==="att-mode"&&arg){
    return cloneForm(f,setOptions(f.fields,"mode",["Offline","Online","Parttime","Nghỉ","Nghỉ phép"],attOf(arg).mode),
      "Hình thức hôm nay của "+arg);
  }
  if(name==="kho-min"&&arg&&invFind(arg)){
    return cloneForm(f,setField(f.fields,"min",invFind(arg).min),"Mức tồn tối thiểu của "+arg);
  }
  if(name==="explain"&&arg){
    var c=state.khoChecks.filter(function(x){return x.id===arg;})[0];
    if(c) return cloneForm(f,f.fields,"Phiếu kiểm "+c.id+" · "+c.prod+" lệch "+fmtQty(c.diff)+" "+c.unit+" · "+c.by+" kiểm");
  }
  if(name==="mismatch"&&arg!==""&&arg!=null&&state.recon.mismatch[Number(arg)]){
    var m=state.recon.mismatch[Number(arg)];
    return cloneForm(f,f.fields,"Dòng không khớp: "+m.prod+" "+fmtQty(m.qty)+" "+m.unit+" · đơn "+m.order+" · "+m.why);
  }
  if(name==="kpiplan"){
    var kf=f.fields, tk=teamKpiScore();
    kf=setField(kf,"rev",Math.round(tk.revT/1000000)); kf=setField(kf,"orders",tk.ordersT);
    kf=setField(kf,"tier",state.kpiPlan.tier);
    return cloneForm(f,kf,state.kpiPlan.locked?"Kế hoạch đã chốt khóa, mở khóa trước khi sửa":"Mục tiêu đội chia theo tỉ lệ mục tiêu từng Sale");
  }
  return f;
}

/* Lưu biểu mẫu Sale / Kho vào dữ liệu dùng chung.
   Trả "stop" = chưa lưu được (giữ hộp thoại), "act" = đã ghi nhật ký. */
