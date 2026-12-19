"use strict";
$("cfgSidebar").addEventListener("input",function(){
  UI_CFG.theme.sidebar=this.value;
  cfgApplyTheme(); cfgMarkDirty();
});
$("cfgFont").addEventListener("change",function(){
  UI_CFG.theme.font=Number(this.value);
  cfgApplyTheme(); cfgMarkDirty();
});
$("cfgDensity").addEventListener("change",function(){
  UI_CFG.theme.density=Number(this.value);
  cfgApplyTheme(); cfgMarkDirty();
});
$("cfgKpiBtn").addEventListener("click",function(){
  openKpiParamsInline();
});
$("cfgSaveBtn").addEventListener("click",function(){
  UI_CFG.savedAt=new Date().toISOString();
  cfgDownload();
  cfgDirty=false; cfgStatusText();
  pushActivity(DEPTS[state.dept].user,
    "Lưu cấu hình giao diện tùy chỉnh",
    "Đã lưu lúc "+cfgTimeLabel(UI_CFG.savedAt)
      +" · file cau-hinh-giao-dien-vitot.json");
  toast("ok","Đã lưu cấu hình lúc "+cfgTimeLabel(UI_CFG.savedAt)
    +" · gửi file JSON cho trợ lý đẩy lên server");
});
$("cfgExportBtn").addEventListener("click",function(){
  cfgDownload();
  toast("ok",cfgDirty
    ?"Đã xuất file cấu hình JSON · còn thay đổi chưa bấm Lưu cấu hình"
    :"Đã xuất file cấu hình JSON");
});
$("cfgImportBtn").addEventListener("click",function(){
  $("cfgImportFile").value="";
  $("cfgImportFile").click();
});
$("cfgImportFile").addEventListener("change",function(){
  var file=this.files&&this.files[0];
  if(!file) return;
  var reader=new FileReader();
  reader.onload=function(){
    try{
      var data=JSON.parse(String(reader.result||""));
      if(!data||data.version!==1||!data.theme||!data.kpi)
        throw new Error("bad");
      var def=cfgDefaults();
      /* File cấu hình cũ chưa có texts vẫn nhập được */
      var texts={};
      if(data.texts&&typeof data.texts==="object")
        Object.keys(data.texts).forEach(function(scope){
          var map=data.texts[scope];
          if(!map||typeof map!=="object") return;
          texts[scope]={};
          Object.keys(map).forEach(function(orig){
            if(typeof map[orig]==="string")
              texts[scope][orig]=map[orig].slice(0,300);
          });
        });
      UI_CFG={version:1,savedAt:data.savedAt||null,
        mobileAuto:true,
        theme:Object.assign(def.theme,data.theme),
        labels:data.labels||{},menu:data.menu||{},
        cards:data.cards||{},texts:texts,kpi:data.kpi};
      if(!/^#[0-9a-f]{6}$/i.test(UI_CFG.theme.primary))
        UI_CFG.theme.primary=def.theme.primary;
      if(!/^#[0-9a-f]{6}$/i.test(UI_CFG.theme.sidebar))
        UI_CFG.theme.sidebar=def.theme.sidebar;
      cfgApplyToState();
      cfgDirty=false; cfgStatusText();
      renderScreen({preserve:true});
      toast("ok","Đã nhập cấu hình"
        +(UI_CFG.savedAt?" đã lưu lúc "
          +cfgTimeLabel(UI_CFG.savedAt):"")
        +" · PC và Mobile cùng khôi phục nguyên bản");
    }catch(err){
      toast("err","File cấu hình không đúng định dạng JSON của demo");
    }
  };
  reader.readAsText(file);
});
$("cfgResetBtn").addEventListener("click",function(){
  openModal("Khôi phục cấu hình mặc định",
    "Màu xanh Vitot, cỡ chữ và mật độ vừa, tên/thứ tự/ẩn-hiện menu "
    +"và thẻ, toàn bộ chữ đã sửa, thông số KPI về mặc định ở cả PC "
    +"lẫn Mobile. Thay đổi tùy chỉnh chưa lưu sẽ mất.",
    "","Khôi phục mặc định",function(){
      UI_CFG=cfgDefaults();
      cfgApplyToState();
      closeModal();
      cfgDirty=true; cfgStatusText();
      renderScreen({preserve:true});
      toast("ok","Đã khôi phục mặc định · bấm Lưu cấu hình nếu muốn chốt");
    });
});
window.addEventListener("beforeunload",function(e){
  if(cfgDirty){ e.preventDefault(); e.returnValue=""; }
});
cfgApplyTheme();
cfgStatusText();
/* Demo chỉ chế độ sáng: mọi đường bật tối đều về sáng */
var cfgOrigSetTheme=setTheme;
setTheme=function(){ cfgOrigSetTheme(false); };
setTheme(false);
/* Đặt lại dữ liệu demo không xóa cấu hình tùy chỉnh của June */
var cfgOrigResetDemoData=resetDemoData;
resetDemoData=function(){
  cfgOrigResetDemoData();
  cfgApplyToState();
  cfgStatusText();
  renderScreen({preserve:true});
};
/* Chuyển PC/Mobile: cùng một cấu hình, Mobile tự thu gọn cỡ
   chữ/mật độ và tắt mọi nút sửa; về PC sửa tiếp tại chỗ */
var cfgOrigSetMode=setMode;
setMode=function(mobile){
  cfgOrigSetMode(mobile);
  cfgApplyTheme();
  cfgSyncBar();
  cfgDecorate();
  if(cfgOn) toast("ok",mobile
    ?"Mobile tự điều chỉnh theo cấu hình PC · về PC để sửa"
    :"Đã về PC · sửa tại đây, Mobile tự theo");
};
/* Đổi tên bằng chuột phải chỉ trên PC; giữ lâu trên Mobile
   không mở sửa, bấm vẫn chuyển màn bình thường */
var cfgOrigOpenNavMenu=openNavMenu;
openNavMenu=function(target,x,y){
  if(!cfgIsPc()){
    navSuppressClickUntil=0;
    closeNavMenu();
    return;
  }
  cfgOrigOpenNavMenu(target,x,y);
};
/* Chữ trong hộp thoại cũng theo chữ đã sửa trên PC */
var cfgOrigOpenModal=openModal;
openModal=function(title,sub,bodyHTML,okLabel,onOk){
  cfgOrigOpenModal(title,sub,bodyHTML,okLabel,onOk);
  var screenKey=state.dept+":"+state.screen;
  document.querySelectorAll(
    ".modal h3,.modal p,.modal label,.modal .btn,"
    +".modal h4,.modal th,.modal .pill")
    .forEach(function(el){
      cfgMarkTextEl(el,screenKey,"",true); });
  /* Hộp thoại là màn chi tiết riêng: giữ nguyên dòng mô tả
     dưới tiêu đề, không có nút Xem chi tiết/Thu gọn */
  var mSub=$("modalSub");
  if(mSub) mSub.classList.remove("small-desc");
};
/* Co giãn cửa sổ qua mốc điện thoại: bật/tắt sửa cho đúng PC */
var cfgLastPc=cfgIsPc(), cfgResizeTimer=null;
window.addEventListener("resize",function(){
  clearTimeout(cfgResizeTimer);
  cfgResizeTimer=setTimeout(function(){
    cfgApplyTheme();
    if(cfgIsPc()!==cfgLastPc){
      cfgLastPc=cfgIsPc();
      cfgSyncBar();
      if(cfgOn) cfgDecorate();
    }
  },150);
});
cfgSyncBar();

/* ================= DOANH THU 4 LUỒNG =================
   Admin và Giám đốc xem doanh thu 4 luồng thống kê từ POS
   Pancake: Shopee trạng thái riêng trên POS, Online
   Facebook/Zalo/TikTok quy trình 7 bước, Khách tại cửa hàng
   2 trạng thái Mới – Đã thu tiền, Sỉ quy trình 7 bước như
   Online nhưng tách riêng khỏi doanh thu lẻ. Số demo trông
   như thật, ghi rõ DEMO trên màn, cơ sở: trạng thái cuối
   cùng ghi nhận trên POS Pancake 15/12/2026 20:34, theo
   ngày tạo đơn 01–15/12/2026. Ngày 15/12: Shopee
   12.480.000đ/32 đơn, Online 60.018.112đ/110 đơn, cửa hàng
   3.639.000đ/18 đơn khớp snapshot; Sỉ là luồng mới, số demo
   18.600.000đ/5 đơn, tổng 4 luồng 94.737.112đ/165 đơn.
   Mọi bảng cộng đúng tổng đối chiếu, tiền ghi đầy đủ dấu
   ngăn cách .000. */
state.rev3Mode="month";
state.rev3Anchor="2026-12-15";
state.rev3From="2026-12-01";
state.rev3To="2026-12-31";
state.rev3Open="";
var REV3_DAYS={
 "2026-12-11":{shopee:{rev:9240000,orders:[1,0,1,21,1],
    fee:739200,shipFee:462000,retVal:540000},
   online:{rev:48620000,orders:[2,1,1,0,6,12,70],
    plat:[[48,3,1],[22,1,0],[22,2,1]]},
   store:{rev:2860000,orders:[0,14]},
   wholesale:{rev:16400000,orders:[0,1,0,1,1,1,0]}},
 "2026-12-12":{shopee:{rev:9860000,orders:[1,0,2,23,0],
    fee:788800,shipFee:493000,retVal:0},
   online:{rev:51840000,orders:[3,2,1,1,8,15,68],
    plat:[[52,3,1],[24,2,0],[22,2,0]]},
   store:{rev:3020000,orders:[0,15]},
   wholesale:{rev:17100000,orders:[1,0,1,0,0,1,1]}},
 "2026-12-13":{shopee:{rev:10940000,orders:[2,1,3,22,1],
    fee:875200,shipFee:547000,retVal:390000},
   online:{rev:55260000,orders:[5,3,2,2,12,20,59],
    plat:[[55,4,1],[25,1,1],[23,2,1]]},
   store:{rev:3310000,orders:[1,15]},
   wholesale:{rev:17800000,orders:[1,1,0,1,1,0,1]}},
 "2026-12-14":{shopee:{rev:11260000,orders:[3,1,4,21,1],
    fee:900800,shipFee:563000,retVal:620000},
   online:{rev:57930000,orders:[8,5,4,3,18,24,45],
    plat:[[57,4,1],[26,2,0],[24,3,1]]},
   store:{rev:3470000,orders:[1,16]},
   wholesale:{rev:18200000,orders:[1,0,1,1,0,1,1]}},
 "2026-12-15":{shopee:{rev:12480000,orders:[6,2,2,22,0],
    fee:998400,shipFee:624000,retVal:0},
   online:{rev:60018112,orders:[17,10,9,7,26,19,22],
    plat:[[58,4,1],[27,2,0],[25,3,1]]},
   store:{rev:3639000,orders:[3,15]},
   wholesale:{rev:18600000,orders:[1,0,1,0,1,1,1]}}
};
/* Ngày 01–10/12/2026 để lọc kỳ tháng đủ dữ liệu demo:
   [ngày, Shopee doanh thu, Shopee đơn theo trạng thái,
    giá trị hoàn/hủy, Online doanh thu, Online đơn 7 bước,
    Online nền tảng [đơn,hủy,hoàn], Cửa hàng doanh thu,
    Cửa hàng đơn, Sỉ doanh thu, Sỉ đơn 7 bước].
    Phí sàn 8%, phí ship sàn 5% doanh thu. */
[["2026-12-01",6840000,[0,0,1,16,1],390000,38420000,
  [0,0,0,0,2,6,66],[[39,2,1],[18,1,0],[17,2,0]],2240000,[0,11],9800000,[0,0,0,0,1,1,1]],
 ["2026-12-02",7120000,[0,0,1,18,0],0,39860000,
  [0,0,0,0,3,7,66],[[40,3,0],[18,1,1],[18,1,0]],2360000,[0,12],10400000,[0,0,0,1,0,1,1]],
 ["2026-12-03",7460000,[1,0,1,17,1],540000,41240000,
  [1,0,0,0,3,8,67],[[42,3,1],[19,1,0],[18,2,1]],2480000,[0,12],11200000,[1,0,0,0,1,0,1]],
 ["2026-12-04",7780000,[0,1,1,18,0],0,42610000,
  [1,1,0,0,4,8,67],[[43,2,1],[19,2,0],[19,2,0]],2570000,[1,12],11900000,[0,1,0,0,1,1,0]],
 ["2026-12-05",8040000,[1,0,2,17,1],390000,44030000,
  [1,1,1,0,4,9,68],[[44,3,1],[20,1,0],[20,2,1]],2660000,[0,13],12600000,[1,0,1,0,0,1,1]],
 ["2026-12-06",8320000,[1,1,2,18,0],0,45380000,
  [2,1,0,1,5,9,68],[[46,3,0],[20,2,1],[20,2,0]],2720000,[1,12],13100000,[0,0,1,1,1,0,1]],
 ["2026-12-07",8580000,[1,0,2,18,1],620000,45960000,
  [2,1,1,0,5,10,68],[[46,4,1],[21,1,0],[20,2,1]],2780000,[0,14],13800000,[1,1,0,0,1,1,0]],
 ["2026-12-08",8790000,[1,1,2,19,0],0,46540000,
  [2,1,1,1,5,10,69],[[47,3,1],[21,2,0],[21,2,1]],2810000,[0,14],14500000,[0,1,1,0,1,0,1]],
 ["2026-12-09",8960000,[1,0,2,19,1],390000,47260000,
  [2,1,1,1,6,10,69],[[48,4,0],[21,1,1],[21,2,0]],2840000,[1,13],15200000,[1,0,0,1,1,1,0]],
 ["2026-12-10",9080000,[1,1,2,20,0],0,47980000,
  [2,1,1,1,6,11,69],[[48,3,1],[22,2,0],[21,2,1]],2850000,[0,14],15900000,[1,0,1,0,1,0,1]]
].forEach(function(x){
  REV3_DAYS[x[0]]={
    shopee:{rev:x[1],orders:x[2],fee:Math.round(x[1]*0.08),
      shipFee:Math.round(x[1]*0.05),retVal:x[3]},
    online:{rev:x[4],orders:x[5],plat:x[6]},
    store:{rev:x[7],orders:x[8]},
    wholesale:{rev:x[9],orders:x[10]}};
});
var REV3_STATUS={
 shopee:[
  {key:"cho-dong",label:"Chờ Kho đóng",tone:"amber",aov:0.92,
   cod:0.42,owner:"Kho",task:"Đóng theo hạn từng đơn"},
  {key:"dang-dong",label:"Đang đóng hàng",tone:"blue",aov:1.10,
   cod:0.42,owner:"Kho",task:"Đóng xong bàn giao đối tác sàn"},
  {key:"dang-giao",label:"Đang giao",tone:"blue",aov:1.05,
   cod:0.48,owner:"Đối tác sàn",task:"Theo dõi giao thành công"},
  {key:"da-giao",label:"Đã giao",tone:"green",aov:0.99,
   cod:0.52,owner:"Thu ngân / Kế toán",
   task:"Đối soát tiền sàn theo đợt"},
  {key:"hoan-huy",label:"Hoàn / hủy",tone:"red",aov:0,
   cod:0,owner:"Shopee / Kho",
   task:"Kiểm hàng hoàn, đối soát tiền hoàn",noRev:true}],
 online:[
  {key:"moi",label:"Mới",tone:"amber",aov:1.15,cod:0.62,
   owner:"Sale",task:"Xác nhận đơn trong ca"},
  {key:"xac-nhan",label:"Đã xác nhận",tone:"blue",aov:0.85,
   cod:0.60,owner:"Kho",task:"Nhận đơn đóng hàng"},
  {key:"dang-dong",label:"Đang đóng hàng",tone:"blue",aov:0.95,
   cod:0.58,owner:"Kho",task:"Đóng xong chuyển Chờ chuyển hàng"},
  {key:"cho-chuyen",label:"Chờ chuyển hàng",tone:"amber",aov:0.90,
   cod:0.58,owner:"Vận đơn",task:"Gán ship điều phối giao"},
  {key:"da-gui",label:"Đã gửi hàng",tone:"blue",aov:1.00,
   cod:0.72,owner:"Ship",task:"Giao hàng, thu COD"},
  {key:"da-nhan",label:"Đã nhận",tone:"green",aov:1.05,
   cod:0.78,owner:"Thu ngân",task:"Thu COD đủ trước 22:00"},
  {key:"da-thu",label:"Đã thu tiền",tone:"green",aov:0.98,
   cod:0,owner:"Kế toán",task:"Đối soát tiền hằng ngày"}],
 store:[
  {key:"moi",label:"Mới",tone:"amber",aov:0.85,cod:0,
   owner:"Thu ngân",task:"Thu tiền tại quầy"},
  {key:"da-thu",label:"Đã thu tiền",tone:"green",aov:1.03,cod:0,
   owner:"Kế toán",task:"Đối soát tiền mặt, chuyển khoản"}],
 wholesale:[
  {key:"moi",label:"Mới",tone:"amber",aov:1.10,cod:0.35,
   owner:"Sale sỉ",task:"Xác nhận đơn sỉ trong ca"},
  {key:"xac-nhan",label:"Đã xác nhận",tone:"blue",aov:0.95,
   cod:0.35,owner:"Kho",task:"Nhận đơn sỉ đóng hàng"},
  {key:"dang-dong",label:"Đang đóng hàng",tone:"blue",aov:1.00,
   cod:0.35,owner:"Kho",task:"Đóng xong chuyển Chờ chuyển hàng"},
  {key:"cho-chuyen",label:"Chờ chuyển hàng",tone:"amber",aov:0.90,
   cod:0.35,owner:"Vận đơn",task:"Gán ship điều phối giao đơn sỉ"},
  {key:"da-gui",label:"Đã gửi hàng",tone:"blue",aov:1.05,
   cod:0.55,owner:"Ship",task:"Giao hàng, thu tiền còn phải thu"},
  {key:"da-nhan",label:"Đã nhận",tone:"green",aov:1.00,
   cod:0.45,owner:"Thu ngân",task:"Đối soát tiền đơn sỉ đã giao"},
  {key:"da-thu",label:"Đã thu tiền",tone:"green",aov:0.98,
   cod:0,owner:"Kế toán",task:"Đối soát tiền hằng ngày"}]
};
var REV3_PLAT=[
 {key:"facebook",label:"Facebook",aov:1.02,cod:0.58,shipFee:32000},
 {key:"zalo",label:"Zalo",aov:0.98,cod:0.52,shipFee:27000},
 {key:"tiktok",label:"TikTok",aov:0.94,cod:0.64,shipFee:29000}
];
function rev3Round1000(v){ return Math.round(v/1000)*1000; }
/* Chia tổng cho từng dòng theo trọng số, làm tròn .000 và
   cộng đúng tổng: phần chênh do làm tròn dồn vào dòng lớn nhất */
function rev3Alloc(total,weights){
  var sum=weights.reduce(function(t,w){return t+w;},0);
  if(!sum||!total) return weights.map(function(){return 0;});
  var out=weights.map(function(w){
    return rev3Round1000(total*w/sum); });
  var diff=total-out.reduce(function(t,v){return t+v;},0);
  var maxI=0;
  weights.forEach(function(w,i){ if(w>weights[maxI]) maxI=i; });
  out[maxI]+=diff;
  return out;
}
function rev3Agg(from,to){
  var keys=Object.keys(REV3_DAYS).filter(function(d){
    return d>=from&&d<=to; }).sort();
  if(!keys.length) return null;
  var agg={days:keys,
    shopee:{rev:0,orders:[0,0,0,0,0],fee:0,shipFee:0,retVal:0},
    online:{rev:0,orders:[0,0,0,0,0,0,0],
      plat:[[0,0,0],[0,0,0],[0,0,0]]},
    store:{rev:0,orders:[0,0]},
    wholesale:{rev:0,orders:[0,0,0,0,0,0,0]}};
  keys.forEach(function(d){
    var x=REV3_DAYS[d];
    agg.shopee.rev+=x.shopee.rev;
    agg.shopee.fee+=x.shopee.fee;
    agg.shopee.shipFee+=x.shopee.shipFee;
    agg.shopee.retVal+=x.shopee.retVal;
    x.shopee.orders.forEach(function(n,i){
      agg.shopee.orders[i]+=n; });
    agg.online.rev+=x.online.rev;
    x.online.orders.forEach(function(n,i){
      agg.online.orders[i]+=n; });
    x.online.plat.forEach(function(p,i){
      p.forEach(function(n,j){ agg.online.plat[i][j]+=n; }); });
    agg.store.rev+=x.store.rev;
    x.store.orders.forEach(function(n,i){
      agg.store.orders[i]+=n; });
    agg.wholesale.rev+=x.wholesale.rev;
    x.wholesale.orders.forEach(function(n,i){
      agg.wholesale.orders[i]+=n; });
  });
  return agg;
}
/* Bảng trạng thái một luồng: đơn, doanh thu, COD cần thu,
   tỉ trọng doanh thu trong luồng */
function rev3FlowCalc(flow,aggFlow){
  var meta=REV3_STATUS[flow];
  var revs=rev3Alloc(aggFlow.rev,meta.map(function(m,i){
    return m.noRev?0:aggFlow.orders[i]*m.aov; }));
  var codWeights=meta.map(function(m,i){ return revs[i]*m.cod; });
  var codTotal=rev3Round1000(codWeights.reduce(function(t,w){
    return t+w; },0));
  var cods=rev3Alloc(codTotal,codWeights);
  var rows=meta.map(function(m,i){
    return {meta:m,orders:aggFlow.orders[i],rev:revs[i],
      cod:cods[i]}; });
  return {rows:rows,
    orders:aggFlow.orders.reduce(function(t,n){return t+n;},0),
    rev:aggFlow.rev,cod:codTotal};
}
function rev3DateLabel(iso){
  var x=String(iso||"").split("-");
  return x.length===3?x[2]+"/"+x[1]+"/"+x[0]:"—";
}
function rev3Panel(icon,tone,title,headExtra,body,cls){
  return '<div class="panel rev3-panel'+(cls?" "+cls:"")
    +'"><div class="panel-head">'     +'<span class="chip '+tone+'">'+ic(icon)+'</span><h3>'
    +esc(title)+'</h3>'+(headExtra||"")+'</div>'+body+'</div>';
}
function rev3Row(table,id,open,cells){
  return '<tr data-rev3-row="'+esc(table+"|"+id)+'" tabindex="0"'
    +(open?' class="kt-open"':"")+'>'+cells+'</tr>';
}
function rev3NameCell(label,name,tone,open){
  return '<td class="dt-left" data-label="'+esc(label)+'">'
    +(tone?pill(name,tone):"<b>"+esc(name)+"</b>")
    +'<span class="rev3-chev" aria-hidden="true">'
    +ic(open?"chev-up":"chev-down","sm")+'</span></td>';
}
function rev3Detail(title,sub,rows){
  return '<div class="panel kt-detail detail-below rev3-panel">'
    +'<div class="panel-head"><span class="chip green">'+ic("eye")
    +'</span><h3>'+esc(title)+'</h3>'
    +(sub?pill(sub,"grey"):"")+'</div>'
    +rows.map(function(r){
      return '<div class="d-row"><span>'+esc(r[0])+'</span><b>'
        +esc(r[1])+'</b></div>'; }).join("")+'</div>';
}
function rev3StatusTable(flow,calc,extra){
  var table=flow+"-status";
  var rows=calc.rows.map(function(r){
    var open=state.rev3Open===table+"|"+r.meta.key;
    return rev3Row(table,r.meta.key,open,
      rev3NameCell("Trạng thái",r.meta.label,r.meta.tone,open)
      +dtCell("Đơn",r.orders+" đơn","dt-num")
      +dtCell("Doanh thu",r.meta.noRev?"—":esc(fmtMoney(r.rev)),
        "dt-rev")
      +dtCell("COD cần thu",
        flow==="store"||r.meta.noRev?"—":esc(fmtMoney(r.cod)),
        "dt-num")
      +(extra?extra.cell(r):"")
      +dtCell("Tỉ trọng",
        r.meta.noRev?"—":pctTxt(r.rev,calc.rev),"dt-num"));
  }).join("");
  var cols=[["Trạng thái","dt-left"],["Đơn"],["Doanh thu"],
    ["COD cần thu"]];
  if(extra) cols.push(extra.col);
  cols.push(["Tỉ trọng"]);
  var foot='<tr>'+dtNameCell("Trạng thái","TỔNG","")
    +dtCell("Đơn","<b>"+calc.orders+" đơn</b>","dt-num")
    +dtCell("Doanh thu","<b>"+esc(fmtMoney(calc.rev))+"</b>",
      "dt-rev")
    +dtCell("COD cần thu",
      flow==="store"?"—":"<b>"+esc(fmtMoney(calc.cod))+"</b>",
      "dt-num")
    +(extra?extra.foot:"")
    +dtCell("Tỉ trọng","<b>100%</b>","dt-num")+'</tr>';
  return dtTable("Bảng trạng thái "+flow,cols,rows,foot);
}
function rev3StatusDetail(flow,calc,agg,extraRows){
  var table=flow+"-status";
  var r=calc.rows.filter(function(x){
    return state.rev3Open===table+"|"+x.meta.key; })[0];
  if(!r) return "";
  var flowName={shopee:"Shopee",online:"Online",
    store:"Cửa hàng",wholesale:"Sỉ"}[flow];
  var rows=[["Đơn",r.orders+" đơn"],
    ["Doanh thu",r.meta.noRev?"Không tính doanh thu"
      :fmtMoney(r.rev)],
    ["COD cần thu",flow==="store"?"Thu tại quầy, không COD"
      :r.meta.noRev?"—":fmtMoney(r.cod)],
    ["Tỉ trọng doanh thu luồng",
      r.meta.noRev?"—":pctTxt(r.rev,calc.rev)],
    ["Bộ phận giữ việc",r.meta.owner],
    ["Việc cần làm",r.meta.task]];
  if(extraRows) rows=rows.concat(extraRows(r));
  rows.push(["Cơ sở","Số demo · POS Pancake · trạng thái cuối cùng ghi nhận"]);
  return rev3Detail(flowName+" · "+r.meta.label,r.meta.label,rows);
}
/* Báo cáo doanh thu Ngày/Tuần/Tháng: lịch góc phải cùng dòng
   tiêu đề. Ngày xem chi tiết 4 luồng; Tuần xem từng ngày trong
   tuần rồi chi tiết; Tháng xem so sánh Tuần 1–4/5 từng luồng,
   từng ngày trong tháng, rồi chi tiết trạng thái cuối POS
   giao thành công/hoàn/hủy/COD/phí ship. Tuần tính Thứ 2–Chủ
   nhật, cắt theo tháng; chênh lệch tuần tính theo bình quân
   ngày để tuần đầu/cuối tháng và tuần đang chạy so được. */
function rev3Parse(iso){
  var x=String(iso||"").split("-").map(Number);
  return {y:x[0]||2026,m:x[1]||12,d:x[2]||15};
}
function rev3Iso(y,m,d){
  return y+"-"+(m<10?"0":"")+m+"-"+(d<10?"0":"")+d;
}
function rev3DateObj(iso){
  var p=rev3Parse(iso);
  return new Date(Date.UTC(p.y,p.m-1,p.d));
}
function rev3AddDays(iso,n){
  var t=rev3DateObj(iso);
  t.setUTCDate(t.getUTCDate()+n);
  return rev3Iso(t.getUTCFullYear(),t.getUTCMonth()+1,
    t.getUTCDate());
}
function rev3Dow(iso){
  return (rev3DateObj(iso).getUTCDay()+6)%7;
}
var REV3_DOW=["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7",
  "Chủ nhật"];
function rev3RangeLabel(from,to){
  var a=rev3Parse(from),b=rev3Parse(to);
  if(a.y===b.y&&a.m===b.m)
    return (a.d<10?"0":"")+a.d+"–"+(b.d<10?"0":"")+b.d+"/"
      +(b.m<10?"0":"")+b.m+"/"+b.y;
  return rev3DateLabel(from)+" – "+rev3DateLabel(to);
}
function rev3MonthWeeks(y,m){
  var last=new Date(Date.UTC(y,m,0)).getUTCDate();
  var weeks=[],d=1,n=1;
  while(d<=last){
    var start=rev3Iso(y,m,d);
    var endD=Math.min(last,d+(6-rev3Dow(start)));
    weeks.push({n:n,start:start,end:rev3Iso(y,m,endD)});
    d=endD+1;n++;
  }
  return weeks;
}
function rev3Period(){
  var mode=state.rev3Mode||"month";
  var anchor=state.rev3Anchor||"2026-12-15";
  var p=rev3Parse(anchor);
  if(mode==="day")
    return {mode:mode,anchor:anchor,from:anchor,to:anchor,
      title:"Ngày "+rev3DateLabel(anchor)};
  if(mode==="week"){
    var weeks=rev3MonthWeeks(p.y,p.m);
    var w=weeks.filter(function(x){
      return anchor>=x.start&&anchor<=x.end; })[0]||weeks[0];
    return {mode:mode,anchor:anchor,from:w.start,to:w.end,
      week:w,title:"Tuần "+w.n+" · "
        +rev3RangeLabel(w.start,w.end)};
  }
  var last=new Date(Date.UTC(p.y,p.m,0)).getUTCDate();
  return {mode:"month",anchor:anchor,from:rev3Iso(p.y,p.m,1),
    to:rev3Iso(p.y,p.m,last),title:"Tháng "+p.m+"/"+p.y};
}
function rev3DayTotals(iso){
  var x=REV3_DAYS[iso];
  if(!x) return null;
  var flows=[["shopee","Shopee"],["online","Online"],
    ["store","Cửa hàng"],["wholesale","Sỉ"]].map(function(f){
      return {key:f[0],label:f[1],rev:x[f[0]].rev,
        orders:x[f[0]].orders.reduce(function(t,n){
          return t+n; },0)};
    });
  return {iso:iso,flows:flows,
    rev:flows.reduce(function(t,f){return t+f.rev;},0),
    orders:flows.reduce(function(t,f){return t+f.orders;},0)};
}
function rev3DeltaHTML(cur,prev){
  if(cur==null||prev==null||!prev) return "—";
  var pct=(cur-prev)/prev*100;
  var txt=(pct>0?"+":pct<0?"−":"")
    +String(Math.abs(Math.round(pct*10)/10)).replace(".",",")
    +"%";
  var cls=pct>0.049?"rev3-up":pct<-0.049?"rev3-down":"rev3-flat";
  return '<span class="'+cls+'">'+esc(txt)+'</span>';
}
function rev3FlowCell(flow,totalRev){
  return esc(fmtMoney(flow.rev))
    +'<span class="rev3-cell-line">'+flow.orders+" đơn · "
    +pctTxt(flow.rev,totalRev)+"</span>";
}
function rev3CalendarPanel(period){
  var modes=[["day","Ngày"],["week","Tuần"],["month","Tháng"]];
  var p=rev3Parse(period.anchor);
  var input=period.mode==="month"
    ? '<input type="month" id="rev3Month" value="'
      +rev3Iso(p.y,p.m,1).slice(0,7)
      +'" aria-label="Chọn tháng báo cáo">'
    : '<input type="date" id="rev3Date" value="'
      +esc(period.anchor)+'" aria-label="Chọn '
      +(period.mode==="week"?"ngày trong tuần":"ngày")
      +' báo cáo">';
  var stepLabel={day:"ngày",week:"tuần",month:"tháng"}
    [period.mode];
  return rev3Panel("cal","green",period.title,
    '<div class="rev3-head-tools rev3-tools">'
    +'<div class="seg rev3-seg" role="group" '
    +'aria-label="Chọn xem theo ngày, tuần hoặc tháng">'
    +modes.map(function(m){
      return '<button type="button" data-act="rev3-mode" '
        +'data-arg="'+m[0]+'" data-label="Xem theo '
        +m[1].toLowerCase()+'" aria-pressed="'
        +(period.mode===m[0])+'">'+m[1]+'</button>';
    }).join("")
    +'</div><div class="rev3-nav">'
    +'<button type="button" class="btn gray rev3-step" '
    +'data-act="rev3-step" data-arg="-1" data-label="'
    +stepLabel+' trước" aria-label="Xem '+stepLabel
    +' trước"><span class="kpi-flip">'+ic("chev","sm")
    +'</span></button>'
    +input
    +'<button type="button" class="btn gray rev3-step" '
    +'data-act="rev3-step" data-arg="1" data-label="'
    +stepLabel+' sau" aria-label="Xem '+stepLabel+' sau">'
    +ic("chev","sm")+'</button>'
    +'</div></div>',"","rev3-cal-panel");
}
function rev3DailyPanel(title,dates,footLabel,headPill){
  var rows="";
  var tot={rev:0,orders:0,flows:[0,0,0,0],
    flowOrders:[0,0,0,0]};
  dates.forEach(function(iso){
    var day=rev3DayTotals(iso);
    var name=REV3_DOW[rev3Dow(iso)]+" · "+rev3DateLabel(iso);
    if(!day){
      rows+='<tr class="rev3-week-empty">'
        +dtCell("Ngày","<b>"+esc(name)+"</b>","dt-left")
        +dtCell("Đơn","—","dt-num")
        +dtCell("Doanh thu","—","dt-rev")
        +dtCell("Shopee","—","dt-rev")
        +dtCell("Online","—","dt-rev")
        +dtCell("Cửa hàng","—","dt-rev")
        +dtCell("Sỉ","—","dt-rev")
        +dtCell("Chênh lệch","—","dt-num")+'</tr>';
      return;
    }
    var prev=rev3DayTotals(rev3AddDays(iso,-1));
    tot.rev+=day.rev;tot.orders+=day.orders;
    day.flows.forEach(function(f,i){
      tot.flows[i]+=f.rev;tot.flowOrders[i]+=f.orders; });
    rows+='<tr class="rev3-go-row" data-rev3-go="day|'+iso
      +'" tabindex="0" aria-label="Xem ngày '
      +esc(rev3DateLabel(iso))+'">'
      +'<td class="dt-left" data-label="Ngày"><b>'+esc(name)
      +'</b><span class="rev3-chev" aria-hidden="true">'
      +ic("chev","sm")+'</span></td>'
      +dtCell("Đơn",day.orders+" đơn","dt-num")
      +dtCell("Doanh thu","<b>"+esc(fmtMoney(day.rev))+"</b>",
        "dt-rev")
      +day.flows.map(function(f){
        return dtCell(f.label,rev3FlowCell(f,day.rev),
          "dt-rev"); }).join("")
      +dtCell("Chênh lệch",
        rev3DeltaHTML(day.rev,prev?prev.rev:null),"dt-num")
      +'</tr>';
  });
  var flowNames=["Shopee","Online","Cửa hàng","Sỉ"];
  var foot='<tr>'+dtNameCell("Ngày",footLabel,"")
    +dtCell("Đơn","<b>"+tot.orders+" đơn</b>","dt-num")
    +dtCell("Doanh thu","<b>"+esc(fmtMoney(tot.rev))+"</b>",
      "dt-rev")
    +tot.flows.map(function(rev,i){
      return dtCell(flowNames[i],"<b>"+esc(fmtMoney(rev))
        +'</b><span class="rev3-cell-line"><b>'
        +tot.flowOrders[i]+" đơn · "+pctTxt(rev,tot.rev)
        +"</b></span>","dt-rev"); }).join("")
    +dtCell("Chênh lệch","—","dt-num")+'</tr>';
  return rev3Panel("cal","green",title,
    (headPill||"")+pill(tot.orders+" đơn","grey"),
    dtTable("Bảng doanh thu từng ngày",
      [["Ngày","dt-left"],["Đơn"],["Doanh thu"],["Shopee"],
       ["Online"],["Cửa hàng"],["Sỉ"],["Chênh lệch"]],rows,foot));
}
function rev3WeekComparePanel(period){
  var p=rev3Parse(period.from);
  var weeks=rev3MonthWeeks(p.y,p.m);
  var rows="",prevAvg=null;
  var monthTot={rev:0,orders:0,days:0};
  weeks.forEach(function(w){
    var a=rev3Agg(w.start,w.end);
    var wLabel="Tuần "+w.n+" · "+rev3RangeLabel(w.start,w.end);
    if(!a){
      rows+='<tr class="rev3-week-empty">'
        +dtCell("Tuần","<b>"+esc(wLabel)+"</b>","dt-left")
        +dtCell("Luồng",pill("Chưa có số","grey"),"dt-left")
        +dtCell("Đơn","—","dt-num")
        +dtCell("Doanh thu","—","dt-rev")
        +dtCell("Bình quân/ngày","—","dt-rev")
        +dtCell("Tỉ trọng","—","dt-num")
        +dtCell("Chênh lệch","—","dt-num")+'</tr>';
      prevAvg=null;
      return;
    }
    var days=a.days.length;
    var flows=[["Shopee",a.shopee],["Online",a.online],
      ["Cửa hàng",a.store],["Sỉ",a.wholesale]].map(function(f){
        return {label:f[0],rev:f[1].rev,
          orders:f[1].orders.reduce(function(t,n){
            return t+n; },0)};
      });
    var totRev=flows.reduce(function(t,f){return t+f.rev;},0);
    var totOrders=flows.reduce(function(t,f){
      return t+f.orders; },0);
    monthTot.rev+=totRev;monthTot.orders+=totOrders;
    monthTot.days+=days;
    var partial=a.days[a.days.length-1]<w.end;
    var wCell="<b>"+esc(wLabel)+"</b>"
      +(partial?'<span class="rev3-cell-line">Số đến '
        +esc(rev3DateLabel(a.days[a.days.length-1]))
        +"</span>":"");
    flows.forEach(function(f,i){
      var avg=f.rev/days;
      rows+='<tr class="rev3-go-row" data-rev3-go="week|'
        +w.start+'" tabindex="0" aria-label="Xem '
        +esc(wLabel)+'">'
        +dtCell("Tuần",i===0?wCell:"","dt-left")
        +dtCell("Luồng","<b>"+esc(f.label)+"</b>","dt-left")
        +dtCell("Đơn",f.orders+" đơn","dt-num")
        +dtCell("Doanh thu",esc(fmtMoney(f.rev)),"dt-rev")
        +dtCell("Bình quân/ngày",
          esc(fmtMoney(rev3Round1000(avg))),"dt-rev")
        +dtCell("Tỉ trọng",pctTxt(f.rev,totRev),"dt-num")
        +dtCell("Chênh lệch",
          rev3DeltaHTML(avg,prevAvg?prevAvg[i]:null),"dt-num")
        +'</tr>';
    });
    var totAvg=totRev/days;
    rows+='<tr class="rev3-week-total rev3-go-row" '
      +'data-rev3-go="week|'+w.start+'" tabindex="0" '
      +'aria-label="Xem '+esc(wLabel)+'">'
      +dtCell("Tuần","","dt-left")
      +dtCell("Luồng","<b>Tổng tuần</b>","dt-left")
      +dtCell("Đơn","<b>"+totOrders+" đơn</b>","dt-num")
      +dtCell("Doanh thu","<b>"+esc(fmtMoney(totRev))+"</b>",
        "dt-rev")
      +dtCell("Bình quân/ngày",
        "<b>"+esc(fmtMoney(rev3Round1000(totAvg)))+"</b>",
        "dt-rev")
      +dtCell("Tỉ trọng","<b>100%</b>","dt-num")
      +dtCell("Chênh lệch",
        rev3DeltaHTML(totAvg,prevAvg?prevAvg[4]:null),"dt-num")
      +'</tr>';
    prevAvg=flows.map(function(f){return f.rev/days;})
      .concat([totAvg]);
  });
  var foot='<tr>'+dtNameCell("Tuần","TỔNG THÁNG","")
    +dtCell("Luồng","<b>4 luồng</b>","dt-left")
    +dtCell("Đơn","<b>"+monthTot.orders+" đơn</b>","dt-num")
    +dtCell("Doanh thu","<b>"+esc(fmtMoney(monthTot.rev))
      +"</b>","dt-rev")
    +dtCell("Bình quân/ngày","<b>"
      +esc(fmtMoney(monthTot.days
        ?rev3Round1000(monthTot.rev/monthTot.days):0))
      +"</b>","dt-rev")
    +dtCell("Tỉ trọng","<b>100%</b>","dt-num")
    +dtCell("Chênh lệch","—","dt-num")+'</tr>';
  return rev3Panel("chart","green","So sánh tuần",
    pill("Chênh lệch theo bình quân ngày","grey"),
    '<div class="rev3-week-wrap">'
    +dtTable("Bảng so sánh các tuần trong tháng",
      [["Tuần","dt-left"],["Luồng","dt-left"],["Đơn"],
       ["Doanh thu"],["Bình quân/ngày"],["Tỉ trọng"],
       ["Chênh lệch"]],rows,foot)+'</div>');
}
CUSTOM.rev3=function(){
  var period=rev3Period();
  state.rev3From=period.from;
  state.rev3To=period.to;
  var h=rev3CalendarPanel(period);
  var agg=rev3Agg(period.from,period.to);
  if(!agg){
    return h+rev3Panel("receipt","grey","Chưa có dữ liệu POS",
      "",'<div class="empty"><span class="chip grey">'
      +ic("receipt")+'</span><b>Chưa có dữ liệu POS '
      +esc(period.title)+'</b></div>');
  }
  var sp=rev3FlowCalc("shopee",agg.shopee);
  var on=rev3FlowCalc("online",agg.online);
  var st=rev3FlowCalc("store",agg.store);
  var ws=rev3FlowCalc("wholesale",agg.wholesale);
  var totalRev=sp.rev+on.rev+st.rev+ws.rev;
  var totalOrders=sp.orders+on.orders+st.orders+ws.orders;
  var totalCod=sp.cod+on.cod+ws.cod;
  /* Online theo nền tảng: đơn, doanh thu, COD, phí ship,
     hủy, hoàn, tỉ trọng — cộng đúng tổng Online */
  var platRevs=rev3Alloc(on.rev,REV3_PLAT.map(function(p,i){
    return agg.online.plat[i][0]*p.aov; }));
  var platCods=rev3Alloc(on.cod,REV3_PLAT.map(function(p,i){
    return platRevs[i]*p.cod; }));
  var platRows=REV3_PLAT.map(function(p,i){
    var a=agg.online.plat[i];
    return {meta:p,orders:a[0],huy:a[1],hoan:a[2],
      rev:platRevs[i],cod:platCods[i],
      shipFee:a[0]*p.shipFee};
  });
  var onShipFee=platRows.reduce(function(t,r){
    return t+r.shipFee; },0);
  var onShipByStatus=rev3Alloc(onShipFee,on.rows.map(
    function(r){ return r.orders; }));
  on.rows.forEach(function(r,i){ r.shipFee=onShipByStatus[i]; });
  var onHuy=platRows.reduce(function(t,r){return t+r.huy;},0);
  var onHoan=platRows.reduce(function(t,r){return t+r.hoan;},0);
  var spSuccess=sp.rows[3].orders;
  var spReturn=sp.rows[4].orders;
  var spDue=agg.shopee.rev-agg.shopee.fee-agg.shopee.shipFee
    -agg.shopee.retVal;
  /* 6 số chính tách riêng */
  h+='<div class="kpi-grid admin-kpis rev3-kpis">'
    +[["money","Tổng doanh thu",fmtMoney(totalRev)],
      ["store","Shopee",fmtMoney(sp.rev)],
      ["globe","Online",fmtMoney(on.rev)],
      ["receipt","Cửa hàng",fmtMoney(st.rev)],
      ["box","Sỉ",fmtMoney(ws.rev)],
      ["wallet","COD cần thu",fmtMoney(totalCod)]]
    .map(function(k,i){
      return kpiHTML([k[0],k[1],
        k[2].replace("đ","<small>đ</small>"),"",
        i===5?"warn":"","",""]); }).join("")
    +'</div>';
  if(period.mode==="week"){
    var dates=[],cur=period.from;
    while(cur<=period.to){
      dates.push(cur);cur=rev3AddDays(cur,1);
    }
    h+=rev3DailyPanel("Từng ngày trong tuần",dates,
      "TỔNG TUẦN","");
  }
  if(period.mode==="month"){
    h+=rev3WeekComparePanel(period);
    var lastDay=agg.days[agg.days.length-1];
    h+=rev3DailyPanel("Từng ngày trong tháng",agg.days,
      "TỔNG THÁNG",
      lastDay<period.to
        ?pill("Số đến "+rev3DateLabel(lastDay),"grey"):"");
  }
  /* SHOPEE */
  h+=rev3Panel("store","orange","Shopee",
    pill(sp.orders+" đơn","grey")
    +pill("Giao thành công "+pctTxt(spSuccess,sp.orders),
      "green")
    +pill("Hoàn/hủy "+spReturn+" đơn","red"),
    rev3StatusTable("shopee",sp,null))
    +rev3StatusDetail("shopee",sp,agg,function(r){
      var rows=[];
      if(r.meta.key==="da-giao"){
        rows.push(["Giao thành công",spSuccess+" đơn · "
          +pctTxt(spSuccess,sp.orders)+" tổng đơn Shopee"]);
        rows.push(["Phí sàn kỳ",fmtMoney(agg.shopee.fee)]);
        rows.push(["Phí ship sàn kỳ",
          fmtMoney(agg.shopee.shipFee)]);
        rows.push(["Tiền sàn cần về kỳ",fmtMoney(spDue)]);
      }
      if(r.meta.key==="hoan-huy"){
        rows.push(["Hoàn / hủy",spReturn+" đơn · "
          +pctTxt(spReturn,sp.orders)+" tổng đơn Shopee"]);
        rows.push(["Giá trị hoàn / hủy kỳ",
          fmtMoney(agg.shopee.retVal)]);
        rows.push(["Tiền sàn cần về kỳ",fmtMoney(spDue)]);
      }
      return rows;
    });
  /* ONLINE: nền tảng + trạng thái 7 bước */
  var platTable='<h4 class="rev3-subhead">Nền tảng</h4>'
    +dtTable("Bảng Online theo nền tảng",
      [["Nền tảng","dt-left"],["Đơn"],["Doanh thu"],
       ["COD cần thu"],["Phí ship"],["Hủy"],["Hoàn"],
       ["Tỉ trọng"]],
      platRows.map(function(r){
        var open=state.rev3Open==="online-plat|"+r.meta.key;
        return rev3Row("online-plat",r.meta.key,open,
          rev3NameCell("Nền tảng",r.meta.label,null,open)
          +dtCell("Đơn",r.orders+" đơn","dt-num")
          +dtCell("Doanh thu",esc(fmtMoney(r.rev)),"dt-rev")
          +dtCell("COD cần thu",esc(fmtMoney(r.cod)),
            "dt-num")
          +dtCell("Phí ship",esc(fmtMoney(r.shipFee)),"dt-num")
          +dtCell("Hủy",r.huy+" đơn","dt-num")
          +dtCell("Hoàn",r.hoan+" đơn","dt-num")
          +dtCell("Tỉ trọng",pctTxt(r.rev,on.rev),"dt-num"));
      }).join(""),
      '<tr>'+dtNameCell("Nền tảng","TỔNG","")
      +dtCell("Đơn","<b>"+on.orders+" đơn</b>","dt-num")
      +dtCell("Doanh thu","<b>"+esc(fmtMoney(on.rev))+"</b>",
        "dt-rev")
      +dtCell("COD cần thu","<b>"+esc(fmtMoney(on.cod))
        +"</b>","dt-num")
      +dtCell("Phí ship","<b>"+esc(fmtMoney(onShipFee))+"</b>",
        "dt-num")
      +dtCell("Hủy","<b>"+onHuy+" đơn</b>","dt-num")
      +dtCell("Hoàn","<b>"+onHoan+" đơn</b>","dt-num")
      +dtCell("Tỉ trọng","<b>100%</b>","dt-num")+'</tr>');
  var platDetail="";
  var pr=platRows.filter(function(r){
    return state.rev3Open==="online-plat|"+r.meta.key; })[0];
  if(pr){
    var aov=pr.orders?pr.rev/pr.orders:0;
    platDetail=rev3Detail("Online · "+pr.meta.label,
      pr.meta.label,[
      ["Đơn",pr.orders+" đơn"],
      ["Doanh thu",fmtMoney(pr.rev)],
      ["Tỉ trọng doanh thu Online",pctTxt(pr.rev,on.rev)],
      ["COD cần thu",fmtMoney(pr.cod)],
      ["Phí ship báo khách",fmtMoney(pr.shipFee)],
      ["Phí đối tác giao",
        fmtMoney(rev3Round1000(pr.shipFee*0.94))],
      ["Hủy",pr.huy+" đơn · "
        +fmtMoney(rev3Round1000(pr.huy*aov))],
      ["Hoàn",pr.hoan+" đơn · "
        +fmtMoney(rev3Round1000(pr.hoan*aov))],
      ["Tỉ lệ hủy / hoàn",
        pctTxt(pr.huy+pr.hoan,pr.orders+pr.huy+pr.hoan)],
      ["Cơ sở",
        "Số demo · POS Pancake · trạng thái cuối cùng ghi nhận"]]);
  }
  h+=rev3Panel("globe","blue","Online",
    pill(on.orders+" đơn","grey")
    +pill("Facebook · Zalo · TikTok","blue")
    +pill("Hủy "+onHuy+" · Hoàn "+onHoan,"red"),
    platTable+platDetail
    +'<h4 class="rev3-subhead">Trạng thái 7 bước</h4>'
    +rev3StatusTable("online",on,{
      col:["Phí ship"],
      cell:function(r){
        return dtCell("Phí ship",esc(fmtMoney(r.shipFee||0)),
          "dt-num"); },
      foot:dtCell("Phí ship","<b>"+esc(fmtMoney(onShipFee))
        +"</b>","dt-num")}))
    +rev3StatusDetail("online",on,agg,function(r){
      return [["Phí ship trạng thái này",
        fmtMoney(r.shipFee||0)],
        ["Hủy / hoàn Online kỳ",onHuy+" hủy · "+onHoan
          +" hoàn · không tính doanh thu"]];
    });
  /* CỬA HÀNG */
  h+=rev3Panel("receipt","green","Cửa hàng",
    pill(st.orders+" đơn","grey")
    +pill("Đã thu "+pctTxt(st.rows[1].orders,st.orders),
      "green"),
    rev3StatusTable("store",st,null))
    +rev3StatusDetail("store",st,agg,function(r){
      if(r.meta.key==="moi")
        return [["Chưa thu tại quầy",fmtMoney(r.rev)]];
      var cash=rev3Round1000(r.rev*0.38);
      return [["Tiền mặt",fmtMoney(cash)],
        ["Chuyển khoản",fmtMoney(r.rev-cash)]];
    });
  /* SỈ: 7 bước như Online, tách riêng khỏi doanh thu lẻ */
  h+=rev3Panel("box","purple","Sỉ",
    pill(ws.orders+" đơn","grey")
    +pill("Đã thu tiền "
      +pctTxt(ws.rows[6].orders,ws.orders),"green")
    +pill("Luồng mới · số demo","purple"),
    rev3StatusTable("wholesale",ws,null))
    +rev3StatusDetail("wholesale",ws,agg,function(r){
      return [["Luồng Sỉ",
        "Tách riêng khỏi Online, không lẫn doanh thu lẻ"]];
    });
  /* TỔNG ĐỐI CHIẾU */
  var totalShipFee=agg.shopee.shipFee+onShipFee;
  function totalRow(name,calc,cod,shipFee,huyHoan){
    return '<tr>'+dtNameCell("Luồng",name,"")
      +dtCell("Đơn",calc.orders+" đơn","dt-num")
      +dtCell("Doanh thu",esc(fmtMoney(calc.rev)),"dt-rev")
      +dtCell("COD cần thu",
        cod==null?"—":esc(fmtMoney(cod)),"dt-num")
      +dtCell("Phí ship",
        shipFee==null?"—":esc(fmtMoney(shipFee)),"dt-num")
      +dtCell("Hủy / hoàn",huyHoan+" đơn","dt-num")
      +dtCell("Tỉ trọng",pctTxt(calc.rev,totalRev),"dt-num")
      +'</tr>';
  }
  h+=rev3Panel("money","green","Tổng đối chiếu",
    pill("Demo · Khớp 4 luồng","green"),
    dtTable("Bảng tổng đối chiếu 4 luồng",
      [["Luồng","dt-left"],["Đơn"],["Doanh thu"],
       ["COD cần thu"],["Phí ship"],["Hủy / hoàn"],
       ["Tỉ trọng"]],
      totalRow("Shopee",sp,sp.cod,agg.shopee.shipFee,spReturn)
      +totalRow("Online",on,on.cod,onShipFee,onHuy+onHoan)
      +totalRow("Cửa hàng",st,null,null,0)
      +totalRow("Sỉ",ws,ws.cod,null,0),
      '<tr>'+dtNameCell("Luồng","TỔNG","")
      +dtCell("Đơn","<b>"+totalOrders+" đơn</b>","dt-num")
      +dtCell("Doanh thu","<b>"+esc(fmtMoney(totalRev))
        +"</b>","dt-rev")
      +dtCell("COD cần thu","<b>"+esc(fmtMoney(totalCod))
        +"</b>","dt-num")
      +dtCell("Phí ship","<b>"+esc(fmtMoney(totalShipFee))
        +"</b>","dt-num")
      +dtCell("Hủy / hoàn","<b>"+(spReturn+onHuy+onHoan)
        +" đơn</b>","dt-num")
      +dtCell("Tỉ trọng","<b>100%</b>","dt-num")+'</tr>')
    +'<div class="rev3-check">'
    +[["Kỳ báo cáo",period.title],
      ["Ngày tạo đơn",rev3DateLabel(agg.days[0])+" – "
        +rev3DateLabel(agg.days[agg.days.length-1])],
      ["Doanh thu 4 luồng",fmtMoney(totalRev)],
      ["COD cần thu",fmtMoney(totalCod)],
      ["Phí ship",fmtMoney(totalShipFee)],
      ["Chênh lệch đối chiếu","0đ"],
      ["Cơ sở","Số demo · trạng thái cuối cùng ghi nhận "
        +"trên POS Pancake · 15/12/2026 20:34"]]
      .map(function(r){
        return '<div class="d-row"><span>'+esc(r[0])
          +'</span><b>'+esc(r[1])+'</b></div>'; }).join("")
    +'</div>');
  return h;
};
/* Khối DOANH THU 4 LUỒNG ngay Tổng quan Admin/Giám đốc:
   Shopee/Online/Cửa hàng/Sỉ số chính, bấm thẻ vào màn chi tiết.
   Không để mục menu riêng trong nhóm Sale nữa. */
function rev3HomeHTML(){
  var agg=rev3Agg("2026-12-15","2026-12-15");
  if(!agg) return "";
  var flows=[["store","Shopee",agg.shopee],
    ["globe","Online",agg.online],
    ["receipt","Cửa hàng",agg.store],
    ["box","Sỉ",agg.wholesale]];
  var total=flows.reduce(function(t,f){return t+f[2].rev;},0);
  var dateLbl="15/12/2026";
  /* Biểu đồ cột + đường và donut theo phong cách ảnh mẫu,
     vẽ từ chính dữ liệu doanh thu 4 luồng hiện có của demo
     (09–15/12/2026), không dùng số mẫu trong ảnh. */
  var days=Object.keys(REV3_DAYS).sort().slice(-7).map(function(d){
    var x=REV3_DAYS[d];
    var rev=x.shopee.rev+x.online.rev+x.store.rev
      +x.wholesale.rev;
    var orders=x.shopee.orders.concat(x.online.orders,
      x.store.orders,x.wholesale.orders)
      .reduce(function(t,n){return t+n;},0);
    return {d:d,rev:rev,orders:orders};
  });
  var plotL=54,plotR=696,plotT=22,plotB=208,plotH=plotB-plotT;
  var slot=(plotR-plotL)/days.length;
  function yRev(v){ return plotB-(v/100000000)*plotH; }
  function yOrd(v){ return plotB-(v/180)*plotH; }
  var grid=[0,25000000,50000000,75000000,100000000]
    .map(function(v){
    var y=yRev(v).toFixed(1);
    return '<line class="vt-chart-grid" x1="'+plotL+'" y1="'+y
      +'" x2="'+plotR+'" y2="'+y+'"/>'
      +'<text class="vt-chart-axis" x="'+(plotL-8)+'" y="'
      +(Number(y)+4)+'" text-anchor="end">'
      +(v?Math.round(v/1000000)+"tr":"0")+'</text>';
  }).join("");
  var bars=days.map(function(x,i){
    var cx=plotL+slot*(i+.5), y=yRev(x.rev);
    return '<rect class="vt-chart-bar" x="'+(cx-22).toFixed(1)
      +'" y="'+y.toFixed(1)+'" width="44" height="'
      +(plotB-y).toFixed(1)+'" rx="7"><title>'
      +esc(x.d.slice(8,10)+"/"+x.d.slice(5,7)
        +" · Doanh thu "+fmtMoney(x.rev)
        +" · "+x.orders+" đơn")+'</title></rect>'
      +'<text class="vt-chart-x" x="'+cx.toFixed(1)
      +'" y="234" text-anchor="middle">'
      +esc(x.d.slice(8,10)+"/"+x.d.slice(5,7))+'</text>';
  }).join("");
  var points=days.map(function(x,i){
    return (plotL+slot*(i+.5)).toFixed(1)+","
      +yOrd(x.orders).toFixed(1);
  }).join(" ");
  var dots=days.map(function(x,i){
    return '<circle class="vt-chart-dot" cx="'
      +(plotL+slot*(i+.5)).toFixed(1)+'" cy="'
      +yOrd(x.orders).toFixed(1)+'" r="5"><title>'
      +esc(x.d.slice(8,10)+"/"+x.d.slice(5,7)
        +" · "+x.orders+" đơn")+'</title></circle>';
  }).join("");
  var chartDesc=days.map(function(x){
    return x.d.slice(8,10)+"/"+x.d.slice(5,7)+" doanh thu "
      +fmtMoney(x.rev)+", "+x.orders+" đơn";
  }).join("; ");
  var flowColors={Shopee:"#E8A317",Online:"#159947",
    "Cửa hàng":"#57B06B","Sỉ":"#7A5FA6"};
  var circ=2*Math.PI*54, offset=0;
  var donutOrder=[flows[1],flows[0],flows[3],flows[2]];
  var donutSegs=donutOrder.map(function(f){
    var len=total?(f[2].rev/total)*circ:0;
    var seg='<circle class="vt-donut-seg" cx="80" cy="80" r="54"'
      +' stroke="'+flowColors[f[1]]+'" stroke-dasharray="'
      +len.toFixed(1)+" "+(circ-len).toFixed(1)
      +'" stroke-dashoffset="'+(-offset).toFixed(1)+'"><title>'
      +esc(f[1]+" "+fmtMoney(f[2].rev)+" · "
        +pctTxt(f[2].rev,total))+'</title></circle>';
    offset+=len;
    return seg;
  }).join("");
  var viz='<div class="vt-home-viz">'
    +'<section class="panel vt-chart-panel" '
    +'aria-label="Tổng quan hoạt động doanh thu và đơn hàng">'
    +'<div class="panel-head"><span class="chip green">'
    +ic("chart")+'</span><div class="vt-viz-head-txt">'
    +'<h3>Tổng quan hoạt động</h3>'
    +'<p>Doanh thu 4 luồng · dữ liệu demo 09–15/12/2026</p></div>'
    +'<span class="vt-chart-legend">'
    +'<span><i class="vt-legend-bar" aria-hidden="true"></i>'
    +'Doanh thu</span>'
    +'<span><i class="vt-legend-line" aria-hidden="true"></i>'
    +'Đơn hàng</span></span></div>'
    +'<svg class="vt-home-chart" viewBox="0 0 720 252" '
    +'role="img" aria-label="Biểu đồ doanh thu và đơn hàng '
    +'09 đến 15 tháng 12 năm 2026"><desc>'+esc(chartDesc)
    +'</desc><defs><linearGradient id="vtRevBarGrad" '
    +'x1="0" y1="0" x2="0" y2="1">'
    +'<stop offset="0" stop-color="#22B14C"/>'
    +'<stop offset="1" stop-color="#0E7A38"/>'
    +'</linearGradient></defs>'+grid+bars
    +'<polyline class="vt-chart-line" points="'+points+'"/>'
    +dots+'</svg></section>'
    +'<section class="panel vt-donut-panel" '
    +'aria-label="Tỉ trọng doanh thu bốn luồng">'
    +'<div class="panel-head"><span class="chip green">'
    +ic("target")+'</span><div class="vt-viz-head-txt">'
    +'<h3>Tỉ trọng doanh thu</h3><p>'+dateLbl
    +' · Sỉ là số demo</p></div></div>'
    +'<div class="vt-donut-wrap">'
    +'<svg class="vt-donut" viewBox="0 0 160 160" role="img" '
    +'aria-label="Online '+pctTxt(agg.online.rev,total)
    +', Shopee '+pctTxt(agg.shopee.rev,total)
    +', Sỉ '+pctTxt(agg.wholesale.rev,total)
    +', Cửa hàng '+pctTxt(agg.store.rev,total)+'">'
    +'<circle class="vt-donut-bg" cx="80" cy="80" r="54"/>'
    +donutSegs
    +'<text class="vt-donut-num" x="80" y="79" '
    +'text-anchor="middle">'+pctTxt(agg.online.rev,total)
    +'</text><text class="vt-donut-lbl" x="80" y="99" '
    +'text-anchor="middle">Online</text></svg>'
    +'<ul class="vt-donut-legend">'
    +flows.map(function(f){
      return '<li><span class="vt-donut-dot" style="background:'
        +flowColors[f[1]]+'" aria-hidden="true"></span>'
        +'<span>'+esc(f[1])+'</span><b>'
        +pctTxt(f[2].rev,total)+'</b></li>';
    }).join("")+'</ul></div></section></div>';
  return viz
    +'<div class="panel rev3-home-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("money")+'</span>'
    +'<h3>Doanh thu 4 luồng</h3>'+pill(dateLbl,"grey")
    +'<span class="rev3-home-total">'+esc(fmtMoney(total))+'</span>'
    +'</div><div class="rev3-home-grid">'
    +flows.map(function(f){
      var orders=f[2].orders.reduce(function(t,n){return t+n;},0);
      return '<div class="kpi rev3-flow" role="button" tabindex="0"'
        +' data-go="doanh-thu-3-luong" aria-label="Mở Báo cáo doanh thu · '
        +esc(f[1])+' '+esc(fmtMoney(f[2].rev))+'">'
        +'<span class="lbl">'+ic(f[0],"sm")+esc(f[1])
        +'<span class="rev3-flow-chev" aria-hidden="true">'
        +ic("chev","sm")+'</span></span>'
        +'<span class="num">'
        +fmtMoney(f[2].rev).replace("đ","<small>đ</small>")
        +'</span><span class="rev3-flow-meta">'+orders+' đơn · '
        +pctTxt(f[2].rev,total)
        +(f[1]==="Sỉ"?" · số demo":"")+'</span></div>';
    }).join("")+'</div></div>';
}
document.addEventListener("keydown",function(e){
  if(e.key!=="Enter"&&e.key!==" ") return;
  var card=e.target.closest?e.target.closest(".rev3-flow"):null;
  if(!card||e.target!==card) return;
  if(document.body.classList.contains("cfg-text-on")) return;
  e.preventDefault();
  state.rev3Mode="month";state.rev3Anchor="2026-12-15";
  go("doanh-thu-3-luong");
});
document.addEventListener("click",function(e){
  if(document.body.classList.contains("cfg-text-on")) return;
  var card=e.target.closest?e.target.closest(".rev3-flow"):null;
  if(card){ state.rev3Mode="month";
    state.rev3Anchor="2026-12-15"; }
},true);
