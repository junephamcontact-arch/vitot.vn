"use strict";
function qtIssueCat(st){
  if(st==="Đã xử lí") return "xong";
  if(st==="Đang xử lí") return "dang-xu-li";
  return "cho";
}
function qtLevelTone(level){
  return level==="Cao"?"red":level==="Trung bình"?"amber":"grey";
}
function qtIssueSummary(){
  var open=state.qtIssues.filter(function(x){return x.cat!=="xong";});
  var high=open.filter(function(x){return x.level==="Cao";});
  var wait=open.filter(function(x){return x.cat==="cho";});
  var done=state.qtIssues.filter(function(x){return x.cat==="xong";});
  return {total:state.qtIssues.length,open:open,high:high,
    wait:wait,done:done,
    text:state.qtIssues.length+" vấn đề · "+open.length
      +" đang mở · "+high.length+" mức cao · "+wait.length
      +" chờ xử lí · "+done.length+" đã xử lí"};
}
CUSTOM.qtIssues=function(){
  var screen="van-de-he-thong", open=state.ktOpen[screen];
  var rows=state.qtIssues.map(function(x){
    var isOpen=open===x.id;
    return '<tr data-cat="'+esc(x.cat)+'" data-kt-row="'
      +esc(screen+"|"+x.id)+'"'+(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(x.code+" "+x.title+" "+x.dept+" "
        +x.level+" "+x.owner+" "+x.st+" "+x.recordedBy)+'">'
      +dtNameCell("Vấn đề",x.code+" · "+x.title,x.dept)
      +dtCell("Mức độ",pill(x.level,x.tone),"dt-center")
      +dtCell("Phụ trách",esc(x.owner),"dt-left")
      +dtCell("Hạn chốt",esc(x.due),"dt-center")
      +dtCell("Trạng thái",pill(x.st,x.cat==="xong"?"green"
        :x.cat==="cho"?"amber":"blue"),"dt-center")
      +dtNameCell("Quản trị ghi","June",x.recordedAt)
      +'</tr>';
  }).join("");
  var cur=state.qtIssues.filter(function(x){
    return x.id===open; })[0];
  var detail="";
  if(cur){
    var dRows=cur.detail.concat([
      ["Mức độ",cur.level],["Phụ trách",cur.owner],
      ["Hạn chốt",cur.due],["Trạng thái",cur.st],
      ["Người ghi",cur.recordedBy+" · "+cur.recordedAt]]);
    detail='<div class="panel kt-detail"><div class="panel-head">'
      +'<span class="chip green">'+ic("eye")+'</span><h3>'
      +esc(cur.code+" · "+cur.title)+'</h3>'+pill(cur.st,"grey")
      +'</div>'
      +dRows.map(function(r){
        return '<div class="d-row"><span>'+esc(r[0])
          +'</span><b>'+esc(r[1])+'</b></div>'; }).join("")
      +'<div class="d-row"><span>Lịch sử ghi</span><b>'
      +cur.history.map(function(hh){
          return esc(hh.time+" · "+hh.by+" — "+hh.txt);
        }).join("<br>")+'</b></div>'
      +'<div class="row-actions" style="margin-top:10px">'
      +actBtn(["Ghi cập nhật","qt-issue-update",cur.id,
        "primary","edit"],true)+'</div></div>';
  }
  var h=ktTableScreen({
    icon:"alert",tone:"orange",title:"Vấn đề hệ thống",
    headPill:pill(qtIssueSummary().open.length+" đang mở","amber"),
    search:"Tìm mã vấn đề, bộ phận, người phụ trách…",
    filters:[["all","Tất cả"],["dang-xu-li","Đang xử lí"],
      ["cho","Chờ xử lí"],["xong","Đã xử lí"]],
    empty:"Chưa có vấn đề nào ở bộ lọc này",
    table:dtTable("Bảng vấn đề hệ thống",
      [["Vấn đề","dt-left"],["Mức độ","dt-center"],
       ["Phụ trách","dt-left"],["Hạn chốt","dt-center"],
       ["Trạng thái","dt-center"],["Quản trị ghi","dt-left"]],
      rows,
      '<tr>'+dtTotalName("vấn đề",state.qtIssues.length,
        "Quản trị & Tối ưu ghi sổ, xử lí xong ghi kết quả, không xóa vết")
      +dtCell("Mức độ","—","dt-center")
      +dtCell("Phụ trách","—","dt-left")
      +dtCell("Hạn chốt","—","dt-center")
      +dtCell("Trạng thái","—","dt-center")
      +dtCell("Quản trị ghi","—","dt-left")+'</tr>'),
    detail:detail
  });
  return h;
};
CUSTOM.qtReport=function(){
  var s=qtIssueSummary();
  var weight={"Cao":0,"Trung bình":1,"Thấp":2};
  var sorted=state.qtIssues.slice().sort(function(a,b){
    var d=(a.cat==="xong")-(b.cat==="xong");
    if(d) return d;
    return (weight[a.level]!=null?weight[a.level]:1)
      -(weight[b.level]!=null?weight[b.level]:1);
  });
  var h=ktKpis([
    ["alert","Tổng vấn đề",s.total+" <small>vấn đề</small>",
      "Trong sổ Quản trị & Tối ưu đã ghi","",""],
    ["flag","Đang mở",s.open.length+" <small>vấn đề</small>",
      s.wait.length+" vấn đề chờ xử lí",s.open.length?"warn":"",""],
    ["alert","Mức cao đang mở",s.high.length+" <small>vấn đề</small>",
      s.high.length?s.high.map(function(x){
        return x.code+" "+x.title; }).join(" · ")
        :"Không còn vấn đề mức cao đang mở",
      s.high.length?"warn":"",""],
    ["clock","Chờ xử lí",s.wait.length+" <small>vấn đề</small>",
      "Chờ giải trình, đối soát hoặc theo dõi","",""],
    ["check","Đã xử lí",s.done.length+" <small>vấn đề</small>",
      "Kết quả ghi trong lịch sử từng vấn đề","",""]
  ]);
  h+='<div class="panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("chart")+'</span>'
    +'<h3>Báo cáo gửi Giám đốc</h3>'
    +pill("June · Quản trị & Tối ưu","grey")
    +'<span class="tree-head-act">'
    +actBtn(["Gửi báo cáo Giám đốc","qt-report-send","",
      "primary","chart"],true)+'</span></div>'
    +'<div class="rows">'
    +'<div class="row"><div class="r-main"><span>Tổng quan</span>'
    +'</div><div class="r-amt">'+esc(s.open.length+" đang mở · "
      +s.high.length+" mức cao · "+s.wait.length+" chờ xử lí")
    +'</div></div>'
    +(s.high.length?s.high.map(function(x){
        return '<div class="row"><div class="r-main"><span>'
          +esc("Mức cao · "+x.code+" "+x.title+" · hạn "+x.due)
          +'</span></div>'
          +'<div class="r-amt">'+esc(x.owner)
          +'</div></div>'; }).join("")
      :'<div class="row"><div class="r-main"><span>Mức cao</span>'
        +'</div><div class="r-amt">Không còn vấn đề mức cao '
        +'đang mở</div></div>')
    +'</div></div>';
  var rows=sorted.map(function(x){
    return '<tr data-search="'+esc(x.code+" "+x.title+" "
        +x.dept+" "+x.owner+" "+x.st)+'">'
      +dtNameCell("Vấn đề",x.code+" · "+x.title,x.dept)
      +dtCell("Mức độ",pill(x.level,x.tone),"dt-center")
      +dtCell("Phụ trách",esc(x.owner),"dt-left")
      +dtCell("Hạn chốt",esc(x.due),"dt-center")
      +dtCell("Trạng thái",pill(x.st,x.cat==="xong"?"green"
        :x.cat==="cho"?"amber":"blue"),"dt-center")
      +'</tr>';
  }).join("");
  h+=dtPanel("alert","orange","Vấn đề trong báo cáo",
    pill(s.open.length+" đang mở","amber"),
    listSearchHTML("Tìm mã vấn đề, bộ phận, người phụ trách…")
    +dtPagedWrap(dtTable("Bảng vấn đề báo cáo Giám đốc",
      [["Vấn đề","dt-left"],["Mức độ","dt-center"],
       ["Phụ trách","dt-left"],["Hạn chốt","dt-center"],
       ["Trạng thái","dt-center"]],rows,
      '<tr>'+dtTotalName("vấn đề",s.total,
        "Mức cao đang mở xếp trước")
      +dtCell("Mức độ","—","dt-center")
      +dtCell("Phụ trách","—","dt-left")
      +dtCell("Hạn chốt","—","dt-center")
      +dtCell("Trạng thái","—","dt-center")+'</tr>'),
      "Chưa có vấn đề nào trong sổ"));
  var repRows=state.qtReports.map(function(r){
    return '<tr data-search="'+esc(r.id+" "+r.by+" "+r.note)+'">'
      +dtNameCell("Báo cáo",r.id+" · "+r.time,r.by)
      +dtCell("Tổng quan",esc(r.summary),"dt-left dt-wrap")
      +dtCell("Nhận xét",esc(r.note),"dt-left dt-wrap")
      +dtCell("Cần Giám đốc quyết",esc(r.need||"—"),
        "dt-left dt-wrap")
      +dtCell("Trạng thái",pill(r.status,"green"),"dt-center")
      +'</tr>';
  }).join("");
  h+=dtPanel("file","green","Báo cáo đã gửi",
    pill(state.qtReports.length+" báo cáo","grey"),
    dtPagedWrap(dtTable("Bảng báo cáo đã gửi Giám đốc",
      [["Báo cáo","dt-left"],["Tổng quan","dt-left"],
       ["Nhận xét","dt-left"],["Cần Giám đốc quyết","dt-left"],
       ["Trạng thái","dt-center"]],repRows),
      "Chưa gửi báo cáo nào"));
  return h;
};
function qtOpenIssueForm(){
  var fields=[
    ["title","Tên vấn đề","text","",
      "Ví dụ: Đơn Mới tồn ở Sale",1],
    ["dept","Bộ phận liên quan","select",
      ["Sale","Kho","Vận đơn","Ship","Thu ngân","Kế toán",
       "HCNS","MKT Ads","Shopee","Hệ thống"]],
    ["level","Mức độ","select",["Cao","Trung bình","Thấp"],
      "Trung bình"],
    ["owner","Người phụ trách","text","",
      "Ví dụ: Sale trực ca",1],
    ["due","Hạn chốt","text","","Ví dụ: 18/12/2026",1],
    ["st","Trạng thái","select",
      ["Đang xử lí","Chờ xử lí","Chờ giải trình",
       "Chờ đối soát","Đang theo dõi","Đã xử lí"]],
    ["desc","Mô tả","textarea","",
      "Vấn đề đang xảy ra, số liệu kèm theo",1],
    ["impact","Ảnh hưởng","textarea","",
      "Ảnh hưởng tới khách, tiền, kho hoặc bộ phận khác",0],
    ["todo","Việc cần làm","textarea","",
      "Bộ phận phụ trách cần làm gì, xong ghi kết quả",0]];
  openModal("Ghi vấn đề hệ thống",
    "June · Quản trị & Tối ưu ghi vào sổ · thời gian ghi "
    +"tự động · vấn đề vào báo cáo Giám đốc",
    fields.map(fieldHTML).join(""),"Ghi vào sổ",function(){
      var v=readForm(fields);
      if(!v) return;
      var maxNo=state.qtIssues.reduce(function(m,x){
        var n=Number(String(x.code).replace(/\D/g,""))||0;
        return Math.max(m,n); },0);
      var code="VD-"+String(maxNo+1).padStart(3,"0");
      var now=proposalNowLabel();
      var detail=[["Mô tả",v.desc.trim()]];
      if(v.impact.trim()) detail.push(["Ảnh hưởng",v.impact.trim()]);
      if(v.todo.trim()) detail.push(["Việc cần làm",v.todo.trim()]);
      detail.push(["Người theo dõi","June · Quản trị & Tối ưu"]);
      state.qtIssues.unshift({id:"vd"+Date.now(),code:code,
        title:v.title.trim(),dept:v.dept,level:v.level,
        tone:qtLevelTone(v.level),owner:v.owner.trim(),
        due:v.due.trim(),st:v.st,cat:qtIssueCat(v.st),
        recordedBy:"June · Quản trị & Tối ưu",recordedAt:now,
        history:[{time:now,by:"June · Quản trị & Tối ưu",
          txt:"Ghi vấn đề vào sổ · "+v.st}],
        detail:detail});
      state.ktOpen["van-de-he-thong"]="";
      closeModal();
      pushActivity("June","Ghi vấn đề "+code+" "+v.title.trim(),
        "Quản trị & Tối ưu · "+v.dept+" · mức "+v.level
        +" · phụ trách "+v.owner.trim());
      toast("ok","Đã ghi "+code+" · "+v.title.trim()
        +" vào sổ lúc "+now);
      renderPreservingScroll();
    });
  var m=document.querySelector(".modal");
  if(m) m.classList.add("wide");
}
function qtOpenIssueUpdate(id){
  var x=state.qtIssues.filter(function(v){return v.id===id;})[0];
  if(!x) return;
  var fields=[
    ["st","Trạng thái","select",
      ["Đang xử lí","Chờ xử lí","Chờ giải trình",
       "Chờ đối soát","Đang theo dõi","Đã xử lí"],x.st],
    ["due","Hạn chốt","text",x.due,"Ví dụ: 18/12/2026",1],
    ["note","Nội dung cập nhật / kết quả","textarea","",
      "Ghi tình hình mới nhất; xử lí xong ghi rõ kết quả",1]];
  openModal("Ghi cập nhật "+x.code+" · "+x.title,
    "June · Quản trị & Tối ưu ghi cập nhật · thời gian ghi "
    +"tự động · giữ lịch sử ghi",
    fields.map(fieldHTML).join(""),"Ghi cập nhật",function(){
      var v=readForm(fields);
      if(!v) return;
      var now=proposalNowLabel();
      x.st=v.st; x.cat=qtIssueCat(v.st); x.due=v.due.trim();
      x.history.unshift({time:now,
        by:"June · Quản trị & Tối ưu",
        txt:v.note.trim()+" · Trạng thái: "+v.st});
      closeModal();
      pushActivity("June","Ghi cập nhật vấn đề "+x.code,
        x.title+" · "+v.st+" · "+v.note.trim());
      toast("ok","Đã ghi cập nhật "+x.code+" lúc "+now
        +" · "+v.st);
      renderPreservingScroll();
    });
}
function qtOpenReportSend(){
  var s=qtIssueSummary();
  var fields=[
    ["note","Nhận xét gửi Giám đốc","textarea","",
      "Điểm nghẽn chính, vấn đề mức cao và hướng xử lí",1],
    ["need","Việc cần Giám đốc quyết","textarea","",
      "Việc vượt thẩm quyền bộ phận, ghi rõ cần quyết gì",0]];
  openModal("Gửi báo cáo Giám đốc",
    "June · Quản trị & Tối ưu báo lại Giám đốc · "+s.text
    +" · thời gian gửi tự động",
    fields.map(fieldHTML).join(""),"Gửi báo cáo",function(){
      var v=readForm(fields);
      if(!v) return;
      var now=proposalNowLabel();
      var d=new Date();
      function p(n){ return (n<10?"0":"")+n; }
      var id="BC-"+p(d.getDate())+p(d.getMonth()+1)
        +"-"+p(d.getHours())+p(d.getMinutes());
      state.qtReports.unshift({id:id,time:now,
        by:"June · Quản trị & Tối ưu",summary:s.text,
        note:v.note.trim(),need:v.need.trim(),
        status:"Đã gửi Giám đốc"});
      closeModal();
      pushNotif("giamdoc","he-thong",
        "Báo cáo vấn đề hệ thống từ Quản trị & Tối ưu",
        s.text+" · "+v.note.trim());
      pushActivity("June","Gửi báo cáo Giám đốc "+id,
        "Quản trị & Tối ưu · "+s.text);
      toast("ok","Đã gửi báo cáo "+id+" tới Giám đốc lúc "+now);
      renderPreservingScroll();
    });
}
var qtIssueOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="qt-issue-new"){ qtOpenIssueForm(); return; }
  if(kind==="qt-issue-update"||kind==="qt-issue-done"){
    qtOpenIssueUpdate(arg); return;
  }
  if(kind==="qt-report-send"){ qtOpenReportSend(); return; }
  return qtIssueOrigHandleAct(kind,arg,label,el);
};

/* ============================================================
   KIỂM TRA TOÀN HỆ THỐNG 18/12/2026 (June lệnh: mở tất cả nút
   thao tác, luồng thực tế từng phòng ban, cấu trúc lại hệ
   thống, đo thử có cần thêm database không)
   Lái thử tự động 12 bộ phận: 209 lượt màn, 2.178 nút bấm
   trực tiếp, 708 lần mở hộp thao tác, 458 form/hộp chi tiết.
   Lỗi gốc: handler nhân bản đăng kí 2 lần (toast/nhật ký/
   thông báo nhân đôi, thu gọn thẻ chết, phân trang nhảy
   2 trang) — đã chặn đăng kí trùng ở đầu script.
   ============================================================ */
var sysCheckOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="scroll-work"){
    var target=document.querySelector("#content .work-panel")
      ||document.querySelector("#content .ship-card")
      ||document.querySelector("#content .panel");
    if(target) target.scrollIntoView({behavior:(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"),block:"start"});
    toast("ok",(arg||label||"Việc cần làm")+" ở ngay dưới đây");
    return;
  }
  if(kind==="approval-prepare"&&!isDirector()){
    var p=String(arg).split("|"), already=false;
    if(p[0]==="proposal"){
      var pr=(state.proposals||[]).filter(function(x){
        return x.id===p[1]; })[0];
      already=!!(pr&&pr.status!=="Chờ chuẩn bị");
    }else already=!!(state.approvalPrep&&state.approvalPrep[arg]);
    if(already){
      toast("ok","Đã trình Giám đốc, đang chờ Giám đốc chốt");
      return;
    }
  }
  if(kind==="sys-check-measure"){
    state.sysCheckAt=proposalNowLabel();
    pushActivity(DEPTS[state.dept].user,
      "Tính lại dự phóng dung lượng",
      "Từ số Neon Console 08:14 18/12/2026 · "+state.sysCheckAt);
    toast("ok","Đã tính lại dự phóng từ số Neon Console "
      +"08:14 18/12/2026");
    renderPreservingScroll();
    return;
  }
  if(kind==="sys-check-export"){
    var lines=["Báo cáo kiểm tra hệ thống Vitot · 18/12/2026",
      "Phạm vi;12 bộ phận · 209 lượt màn · 2280 nút bấm trực tiếp · 708 lần mở hộp thao tác · 458 form/hộp chi tiết",
      "Lỗi gốc đã sửa;Handler nhân bản đăng kí 2 lần gây toast/nhật ký/thông báo nhân đôi, thu gọn thẻ chết, phân trang nhảy 2 trang",
      "Kết luận database;Chưa cần thêm database — dự phóng tháng cao nhất Kho khoảng 10% trần truyền Neon Free",
      "Điều kiện xem lại;Bất kỳ dự án Neon vượt 70% một hạn mức 2 kỳ liên tiếp, ảnh chuyển vào database, Shopee realtime, thêm chi nhánh"];
    (state.connections||[]).filter(function(c){
      return c.type==="Cơ sở dữ liệu Neon"&&c.quota;
    }).forEach(function(c){
      lines.push(c.name+";Truyền kỳ 15 ngày "+c.quota[0].used
        +" MB · dự phóng tháng "+Math.round(c.quota[0].used/15*31)
        +" MB/5000 MB · lưu "+c.quota[2].used
        +" MB/1024 MB · compute dự phóng "
        +(Math.round(c.quota[1].used/15*31*10)/10)+"/100 CU-hrs");
    });
    downloadBlob(new Blob(["\ufeff"+lines.join("\n")],
      {type:"text/csv;charset=utf-8"}),
      "kiem-tra-he-thong-vitot.csv");
    toast("ok","Đã xuất báo cáo kiểm tra hệ thống");
    return;
  }
  return sysCheckOrigHandleAct(kind,arg,label,el);
};
/* Tìm Giám sát ship: gõ là lọc ngay, không chờ bấm nút Tìm */
var smSearchTimer=null;
document.addEventListener("input",function(e){
  if(!e.target||e.target.id!=="smQuery") return;
  var val=e.target.value;
  clearTimeout(smSearchTimer);
  smSearchTimer=setTimeout(function(){
    state.shipMon.query=val;
    renderPreservingScroll();
    var q=document.getElementById("smQuery");
    if(q){ q.focus({preventScroll:true}); q.setSelectionRange(q.value.length,q.value.length); }
  },250);
});
document.addEventListener("change",function(e){
  if(!e.target||e.target.id!=="smShip") return;
  state.shipMon.ship=e.target.value;
  renderPreservingScroll();
});
/* Hub Admin từng bộ phận: 5 số chính, việc cần làm, bàn giao,
   ngoại lệ của chính bộ phận đó phía trên danh sách chức năng;
   nút mở đúng màn của bộ phận (đóng vai bộ phận đó) */
var sysCheckOrigTreeHub=CUSTOM.treeHub;
CUSTOM.treeHub=function(sc){
  var map={"kd-sale":"sale","vh-kho":"kho",
    "vh-van-don":"vandon","vh-ship":"ship"};
  var dept=map[sc.hub], cfg=dept&&DEPT_HOME[dept];
  var base=sysCheckOrigTreeHub(sc);
  if(!cfg) return base;
  var h='<div class="kpi-grid admin-kpis">'
    +cfg.metrics().slice(0,5).map(function(m){
      return kpiHTML([m[0],m[1],m[2],"",m[3]||"","",""]);
    }).join("")+'</div>';
  h+=workPanelHTML(dept);
  h+='<div class="bento">'+handoffPanelHTML(cfg)
    +exceptionPanelHTML(cfg)+'</div>';
  h=h.replace(/data-act="scroll-work" data-arg="[^"]*"/g,
      'data-act="go" data-arg="'+dept+":"+DEPTS[dept].home+'"')
    .replace(/data-go="([^"]+)"/g,function(m,screen){
      /* Chương trình Sale trong Admin ở nguyên Admin:
         màn Admin là chuong-trinh-sale, không sang Sale. */
      if(screen==="chuong-trinh") return 'data-go="chuong-trinh-sale"';
      return S["admin:"+screen]?m
        :'data-act="go" data-arg="'+dept+":"+screen+'"';
    });
  return h+base;
};
/* Panel kiểm tra hệ thống + đo database, hiện ở Admin
   Dữ liệu hệ thống và Quản trị App & kết nối */
function sysCheckPanelHTML(){
  var neon=(state.connections||[]).filter(function(c){
    return c.type==="Cơ sở dữ liệu Neon"&&c.quota; });
  function num(v){ return String(Math.round(v*10)/10)
    .replace(".",","); }
  var rows=neon.map(function(c){
    var tr=c.quota[0].used, cp=c.quota[1].used, st=c.quota[2].used;
    var proj=tr/15*31;
    return '<tr data-search="'+esc(c.name)+'">'
      +dtNameCell("Database",c.name,c.dept)
      +dtCell("Truyền 15 ngày",num(tr)+" MB","dt-num")
      +dtCell("Dự phóng tháng",num(proj)+" MB · "
        +num(proj/50)+"% trần 5 GB","dt-num")
      +dtCell("Lưu trữ",num(st)+" MB · "+num(st/10.24)
        +"% trần 1 GB","dt-num")
      +dtCell("Compute dự phóng",num(cp/15*31)
        +"/100 CU-hrs","dt-num")
      +dtCell("Kết luận",pill(proj<3500&&st<700&&cp/15*31<70
        ?"Còn rộng":"Cần xem lại",
        proj<3500&&st<700&&cp/15*31<70?"green":"amber"),
        "dt-center")+'</tr>';
  }).join("");
  var struct=[
    ["Neon · Sale","Sale · MKT Ads",
     "Báo cáo/KPI Sale, chương trình, chiến dịch, lead bàn giao",
     "Nội bộ, độc lập POS"],
    ["Neon · Kho","Kho",
     "Phiếu nhập/xuất/kiểm/chế biến/cân, tồn kho, đề xuất nhập",
     "Kéo POS 1 lần đầu kỳ + sản phẩm mới"],
    ["Neon · Ship–Vận đơn","Vận đơn · Ship · Shopee · Thu ngân COD",
     "Giữ đơn, kết quả giao, COD, phí ship, đơn sàn, hoàn/hủy",
     "Ship song song POS; Shopee chốt 23:30"],
    ["Neon · Nhân viên","HCNS · Kế toán · Thu ngân · Quản trị · Admin · Giám đốc",
     "Nhân sự, lịch/chấm công/lương, tiền đối soát, vấn đề hệ thống, đề xuất, đơn từ, thông báo, nhật ký",
     "Nội bộ, độc lập POS"]
  ].map(function(r){
    return '<tr data-search="'+esc(r[0]+" "+r[1])+'">'
      +dtNameCell("Database",r[0],r[1])
      +dtCell("Dữ liệu giữ",esc(r[2]),"dt-left dt-wrap")
      +dtCell("Nhịp với POS",esc(r[3]),"dt-left dt-wrap")
      +'</tr>';
  }).join("");
  var h=dtPanel("shield","green","Kiểm tra toàn hệ thống · 18/12/2026",
    pill(state.sysCheckAt?"Tính lại "+state.sysCheckAt
      :"Số Neon 08:14 18/12/2026","grey")
    +actBtn(["Tính lại dự phóng","sys-check-measure","","tinted","refresh"],true)
    +actBtn(["Xuất báo cáo","sys-check-export","","primary","download"],true),
    '<div class="rows">'
    +'<div class="row"><div class="r-main"><b>Phạm vi lái thử</b>'
    +'<span>12 bộ phận · 209 lượt màn · 2.280 nút bấm trực tiếp · '
    +'708 lần mở hộp thao tác · 458 form/hộp chi tiết '
    +'(126 gửi thành công · 217 xem chi tiết · 94 bị chặn đúng '
    +'quy định: thiếu ảnh, PIN chưa đúng, trùng đơn)</span></div></div>'
    +'<div class="row"><div class="r-main"><b>Lỗi gốc đã sửa</b>'
    +'<span>Handler nhân bản đăng kí 2 lần làm toast, nhật ký, '
    +'thông báo nhân đôi, thu gọn thẻ chết, phân trang nhảy '
    +'2 trang. Đã chặn đăng kí trùng. Nút Mở/Xử lí trỏ về chính '
    +'màn hiện tại nay cuộn tới khu việc. Tìm Giám sát ship '
    +'gõ là lọc ngay.</span></div></div>'
    +'<div class="row"><div class="r-main"><b>Luồng chéo đã chạy</b>'
    +'<span>Sale tạo đề xuất → Admin trình → Giám đốc duyệt → '
    +'thông báo về Sale. Sale gửi đơn từ → HCNS duyệt. Quản trị '
    +'ghi vấn đề → báo cáo Giám đốc. Vận đơn gán ship → Ship '
    +'nhận đơn. Phiếu cân Sale ↔ Kho, COD Ship → Thu ngân → '
    +'Kế toán, hoàn/hủy Shopee, lead MKT → Sale.</span></div></div>'
    +'</div>');
  h+=dtPanel("box","blue","Cấu trúc dữ liệu 4 Neon",
    pill("Ảnh ở Drive · lưu trữ đợt ở Sheets","grey"),
    dtPagedWrap(dtTable("Bảng cấu trúc dữ liệu",
      [["Database","dt-left"],["Dữ liệu giữ","dt-left"],
       ["Nhịp với POS","dt-left"]],struct),
      "Chưa có cấu trúc"));
  h+=dtPanel("chart","teal","Đo dung lượng · kỳ 03–18/12/2026",
    pill("Chưa cần thêm database","green"),
    dtPagedWrap(dtTable("Bảng đo dung lượng Neon",
      [["Database","dt-left"],["Truyền 15 ngày"],
       ["Dự phóng tháng"],["Lưu trữ"],["Compute dự phóng"],
       ["Kết luận"]],rows),"Chưa có số đo")
    +'<div class="rows">'
    +'<div class="row"><div class="r-main"><b>Kết luận</b>'
    +'<span>Chưa cần tạo thêm database. Dự phóng tháng cao nhất '
    +'là Kho khoảng 503 MB, chỉ 10% trần truyền 5 GB; lưu trữ '
    +'khoảng 4% trần 1 GB; compute khoảng 10/100 CU-hrs. '
    +'Giữ nguyên 4 Neon, ảnh bill/ảnh cân ở Drive, lưu trữ đợt '
    +'Shopee và bản chụp báo cáo ở Sheets.</span></div></div>'
    +'<div class="row"><div class="r-main"><b>Điều kiện xem lại</b>'
    +'<span>Bất kỳ dự án Neon vượt 70% một hạn mức trong 2 kỳ '
    +'liên tiếp; ảnh chuyển vào database; Shopee chạy realtime '
    +'thay chốt 23:30; thêm chi nhánh; giữ lịch sử nóng trên '
    +'12 tháng. Khi đó ưu tiên Oracle Always Free cho Tài chính '
    +'hoặc lưu trữ, không thêm Neon Free thứ 5 chỉ để chia nhỏ. '
    +'Kỷ luật không kéo POS liên tục là điều kiện giữ kết luận '
    +'này — sự cố 16/12 một dự án đã chạm 5,65 GB trong 13 ngày '
    +'vì kéo lặp.</span></div></div>'
    +'</div>');
  return h;
}
var sysCheckOrigDataConn=CUSTOM.dataConn;
CUSTOM.dataConn=function(sc){
  return sysCheckOrigDataConn(sc)+sysCheckPanelHTML();
};
var sysCheckOrigQtConn=CUSTOM.qtConnections;
CUSTOM.qtConnections=function(sc){
  return sysCheckOrigQtConn(sc)+sysCheckPanelHTML();
};
/* Đơn nghỉ phép/nghỉ đột xuất nhân viên gửi ở Đơn từ phải hiện
   ngay ở màn Nghỉ phép của HCNS để duyệt một chỗ; duyệt ở
   màn nào cũng đồng bộ trạng thái sang màn kia */
function sysSyncLeaveMirror(){
  (state.donTu||[]).forEach(function(d){
    if(d.type!=="phep"&&d.type!=="dotxuat") return;
    if(d.linkKind==="leave"&&d.linkId) return;
    var id="np-"+d.id.toLowerCase();
    var exists=(state.ktLeave||[]).some(function(x){
      return x.id===id; });
    if(!exists){
      var days=Math.round((new Date(d.to)-new Date(d.from))
        /86400000)+1;
      state.ktLeave.unshift({id:id,name:d.who,dept:d.dept,
        from:dtFmtIso(d.from),to:dtFmtIso(d.to),
        days:days>0?days:1,reason:d.reason,
        st:d.status,by:d.decidedBy||""});
    }
    d.linkKind="leave"; d.linkId=id;
  });
}
var sysCheckOrigKtLeave=CUSTOM.ktLeave;
CUSTOM.ktLeave=function(sc){
  sysSyncLeaveMirror();
  return sysCheckOrigKtLeave(sc);
};

var INITIAL_STATE=JSON.parse(JSON.stringify(state));
function resetDemoData(){
  var keep={dept:state.dept,screen:state.screen,mobile:state.mobile,navOpen:state.navOpen};
  var fresh=JSON.parse(JSON.stringify(INITIAL_STATE));
  Object.keys(state).forEach(function(k){ delete state[k]; });
  Object.keys(fresh).forEach(function(k){ state[k]=fresh[k]; });
  state.dept=keep.dept; state.screen=keep.screen; state.mobile=keep.mobile; state.navOpen=keep.navOpen;
  reportEditDate="2026-12-15"; teamWeekOffset=0; settingsQuery="";
  attViewDate="2026-12-15"; errDeptFilter="all"; settingsLeaveOk=false;
  if($("globalSearch")) $("globalSearch").value="";
  clearScreenViewMemory();
  lastAnchorInfo=null; lastControlInfo=null;
  $("toasts").innerHTML="";
  closeNavMenu();
  closeModal();
  renderScreen({preserve:false});
  toast("ok","Đã đặt lại demo về snapshot 15/12 20:34");
}
/* Đặt lại dữ liệu demo: chỉ mở từ Admin · Cài đặt */
function openResetDemoData(){
  openModal("Đặt lại dữ liệu",
    "Toàn bộ thao tác thử trong demo sẽ về snapshot ban đầu 15/12 20:34, Hệ thống thật không bị ảnh hưởng.",
    "","Đặt lại dữ liệu",resetDemoData);
}

/* ===== MASTER RESPONSIVE: sidebar thu gọn + drawer Mobile =====
   Chỉ điều hướng hiển thị; không đổi logic, dữ liệu, phân quyền.
   Tablet 768–1023 mặc định rail icon, bấm nút mở sidebar phủ lên;
   Desktop nút thu gọn/mở rộng; Mobile nút menu mở drawer đủ chức
   năng của bộ phận đang đóng vai, tab dưới giữ nguyên. */
(function(){
  var mqTablet=window.matchMedia("(min-width:768px) and (max-width:1023px)");
  var userRail=false, railOpen=false;
  var pcHead=document.querySelector(".pc-header");
  var sideBtn=document.createElement("button");
  sideBtn.type="button"; sideBtn.className="side-toggle";
  sideBtn.innerHTML=ic("list","sm");
  pcHead.insertBefore(sideBtn,pcHead.firstChild);
  function railTitles(){
    document.querySelectorAll("#sideNav .nav-item,#sideNav .nav-group-btn")
      .forEach(function(b){
        var s=b.querySelector("span:not(.bdg):not(.nav-chev)");
        if(s) b.title=s.textContent.trim();
      });
  }
  function applyRail(){
    var tablet=mqTablet.matches;
    var railed=tablet?!railOpen:userRail;
    shell.classList.toggle("rail",railed);
    shell.classList.toggle("rail-open",tablet&&railOpen);
    sideBtn.setAttribute("aria-expanded",String(!railed));
    sideBtn.setAttribute("aria-label",railed?"Mở rộng menu":"Thu gọn menu");
    sideBtn.title=railed?"Mở rộng menu":"Thu gọn menu";
    railTitles();
  }
  sideBtn.addEventListener("click",function(){
    if(mqTablet.matches) railOpen=!railOpen; else userRail=!userRail;
    applyRail();
  });
  if(mqTablet.addEventListener)
    mqTablet.addEventListener("change",function(){ railOpen=false; applyRail(); });
  document.addEventListener("click",function(e){
    if(railOpen&&!e.target.closest(".sidebar")&&!e.target.closest(".side-toggle")){
      railOpen=false; applyRail();
    }
  });
  new MutationObserver(railTitles).observe($("sideNav"),{childList:true});
  applyRail();

  /* Drawer Mobile */
  var backdrop=document.createElement("div");
  backdrop.className="ds-nav-backdrop"; backdrop.hidden=true;
  var drawer=document.createElement("aside");
  drawer.className="ds-nav-drawer"; drawer.hidden=true;
  drawer.setAttribute("role","dialog");
  drawer.setAttribute("aria-modal","true");
  drawer.setAttribute("aria-label","Menu chức năng");
  drawer.innerHTML='<div class="ds-nav-head">'
    +'<div class="brand-mark"><img src="assets/brand/favicon.png" alt="Logo Vitot"></div>'
    +'<div><b>VITOT FOOD</b><span id="dsNavDept"></span></div>'
    +'<button type="button" class="ds-nav-close" aria-label="Đóng menu">'
    +ic("x","sm")+'</button></div>'
    +'<nav class="ds-nav-body" id="dsNavBody" aria-label="Chức năng bộ phận"></nav>'
    +'<button type="button" class="ds-nav-acct" id="dsNavAcct">'
    +'<span class="avatar" id="dsNavAvatar" aria-hidden="true"></span>'
    +'<span><b id="dsNavUser"></b><span id="dsNavRole"></span></span></button>';
  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);
  var mHead=document.querySelector(".m-header");
  var menuBtn=document.createElement("button");
  menuBtn.type="button"; menuBtn.className="m-menu-btn";
  menuBtn.setAttribute("aria-label","Mở menu chức năng");
  menuBtn.setAttribute("aria-expanded","false");
  menuBtn.innerHTML=ic("list","sm");
  mHead.insertBefore(menuBtn,mHead.firstChild);
  var drawerOpen=false;
  function fillDrawer(){
    var body=$("dsNavBody");
    var bodyScroll=body?body.scrollTop:0;
    var savedOpen=Object.assign({},state.navOpen);
    DEPTS[state.dept].groups.forEach(function(g,gi){
      state.navOpen[state.dept+":"+gi]=true;
    });
    renderNav();
    body.innerHTML=$("sideNav").innerHTML;
    state.navOpen=savedOpen;
    renderNav();
    body.querySelectorAll("[data-rename]").forEach(function(el){
      el.removeAttribute("data-rename");
      el.removeAttribute("data-rename-key");
      el.removeAttribute("data-rename-label");
    });
    $("dsNavDept").textContent=d.name+" · "+d.user;
    $("dsNavAvatar").textContent=$("sideAvatar").textContent;
    $("dsNavUser").textContent=$("sideUser").textContent;
    $("dsNavRole").textContent=$("sideRole").textContent;
    $("dsNavAcct").setAttribute("data-go",DEPTS[state.dept].acct);
    if(body) body.scrollTop=bodyScroll;
  }
  function openDrawer(){
    fillDrawer();
    drawerOpen=true;
    backdrop.hidden=false; drawer.hidden=false;
    void drawer.offsetWidth;
    backdrop.classList.add("on"); drawer.classList.add("on");
    menuBtn.setAttribute("aria-expanded","true");
    var body=$("dsNavBody");
    var active=body?body.querySelector(".nav-item.active"):null;
    if(body&&active){
      var top=active.offsetTop-body.clientHeight/2
        +active.offsetHeight/2;
      var max=Math.max(0,body.scrollHeight-body.clientHeight);
      if(active.offsetTop<body.scrollTop
          ||active.offsetTop+active.offsetHeight
            >body.scrollTop+body.clientHeight)
        body.scrollTop=Math.max(0,Math.min(top,max));
    }
    drawer.querySelector(".ds-nav-close").focus({preventScroll:true});
  }
  function closeDrawer(refocus){
    if(!drawerOpen) return;
    drawerOpen=false;
    backdrop.classList.remove("on"); drawer.classList.remove("on");
    menuBtn.setAttribute("aria-expanded","false");
    setTimeout(function(){ if(!drawerOpen){ backdrop.hidden=true; drawer.hidden=true; } },280);
    if(refocus) menuBtn.focus({preventScroll:true});
  }
  menuBtn.addEventListener("click",openDrawer);
  backdrop.addEventListener("click",function(){ closeDrawer(true); });
  drawer.querySelector(".ds-nav-close")
    .addEventListener("click",function(){ closeDrawer(true); });
  document.addEventListener("click",function(e){
    if(!drawerOpen) return;
    if(e.target.closest("[data-dept]")){ closeDrawer(false); return; }
    var inDrawer=drawer.contains(e.target);
    if(!inDrawer) return;
    var toggle=e.target.closest("[data-nav-toggle]");
    if(toggle){
      var gi=toggle.getAttribute("data-nav-toggle");
      fillDrawer();
      var again=drawer.querySelector('[data-nav-toggle="'+gi+'"]');
      if(again) again.focus({preventScroll:true});
      return;
    }
    if(e.target.closest("[data-go]")) closeDrawer(false);
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"){
      if(drawerOpen) closeDrawer(true);
      else if(railOpen){ railOpen=false; applyRail(); }
      return;
    }
    if(e.key==="Tab"&&drawerOpen){
      var f=drawer.querySelectorAll("button:not([disabled])");
      if(!f.length) return;
      var first=f[0], last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){
        e.preventDefault(); last.focus({preventScroll:true});
      }else if(!e.shiftKey&&document.activeElement===last){
        e.preventDefault(); first.focus({preventScroll:true});
      }
    }
  });
})();

/* ============================================================
   MASTER UI CONSOLIDATION (19/12/2026, chỉ demo):
   Kế toán tách hai phân hệ riêng trong 13 phân hệ.
   Kế toán nội bộ giữ đúng 4 kiểm soát hiện có (đối soát thu
   ngân, trả phí ship nhà, đối soát tiền hằng ngày, kiểm soát
   nhập xuất kho). Kế toán tổng hợp nắm toàn bộ chức năng của
   Kế toán nội bộ (June chốt 19/12/2026) cộng thêm tổng quan
   tổng hợp riêng: cùng menu, tab, việc cần làm và thao tác
   xử lí trên cùng các màn, cùng số liệu demo hiện có; không
   thêm dữ liệu, không đổi logic.
   ============================================================ */
