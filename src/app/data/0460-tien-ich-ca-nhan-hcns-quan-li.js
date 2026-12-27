"use strict";
/* v2.221226.52 (June 23/12/2026): một chức năng một chỗ.
   Tiện ích chung chỉ giữ thao tác cá nhân: chấm vào/ra +
   lịch sử của mình, lịch của mình, đơn của mình, thông báo
   của mình. Bỏ OT chờ duyệt + chấm công toàn bộ nhân viên +
   đổi lịch chờ duyệt + hàng chờ duyệt đơn khỏi Tiện ích
   chung; quản lí toàn bộ chỉ ở HCNS/Admin (Admin ở nguyên
   giao diện Admin, nhóm HCNS). Trước bản này bảng chấm
   công toàn bộ chỉ nằm trong Tiện ích chung, còn màn HCNS
   "Chấm công" và Admin "Giám sát tính lương" chỉ hiện bảng
   lương nên Admin vào HCNS không thấy chấm công. Nay hai
   màn quản lí hiện bảng chấm công hôm nay (đang làm + đã
   ra ca, tải /api/legacy/att/working-now?dept=all từ Neon
   Nhân viên) + OT chờ duyệt + đổi lịch chờ duyệt; lương
   vẫn ở màn Lương riêng, không lặp. Không đổi dữ liệu,
   logic duyệt/sửa/xóa chấm công giữ nguyên. */
(function(){
  function isAdminAccount(){
    var u=window.VITOT_AUTH_USER||{};
    var dept=String(u.dept||state.dept||"");
    return dept==="admin"||state.dept==="admin"
      ||(dept==="quantri"
        &&/\badmin\b/i.test(String(u.role||"")));
  }
  function canManageAll(){
    return (typeof isAdminLike==="function"&&isAdminLike())
      ||state.dept==="hcns";
  }
  function attTeamScoped(){
    if(typeof attTeamPanel!=="function")return "";
    var h=attTeamPanel();
    if(isAdminAccount())
      return h.replace("Chấm công đội "+(typeof WS_DEPT_LBL!=="undefined"
        ?WS_DEPT_LBL[state.dept]:"")+" hôm nay",
        "Chấm công toàn bộ nhân viên hôm nay");
    return h.replace("Chấm công toàn bộ nhân viên hôm nay",
      "Chấm công bộ phận của tôi hôm nay");
  }
  /* June 27/12/2026: Admin tra lịch sử chấm công từng nhân viên
     theo tháng; backend /att/admin/history chỉ Admin, 1 người +
     1 tháng mỗi lượt. */
  var attHist={key:"",loading:false,error:"",data:null};
  function attHistMonth(){
    try{
      return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
        year:"numeric",month:"2-digit"}).format(new Date()).slice(0,7);
    }catch(e){
      var d=new Date();
      return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
    }
  }
  function attHistPeople(){
    var seen={},out=[];
    (state.ktRoster||[]).forEach(function(p){
      if(!p||!p.name||p.active===false)return;
      if(["admin","giamdoc","ship"].indexOf(p.dept)>=0)return;
      var k=p.dept+"|"+p.name;
      if(seen[k])return; seen[k]=1; out.push(p);
    });
    return out.sort(function(a,b){
      return String(a.dept).localeCompare(String(b.dept))
        ||String(a.name).localeCompare(String(b.name),"vi");
    });
  }
  function attHistDur(min){
    min=Math.max(0,Math.round(Number(min)||0));
    if(!min)return "0 phút";
    var h=Math.floor(min/60),m=min%60;
    return h?(h+" giờ"+(m?" "+m+" phút":"")):(m+" phút");
  }
  function attHistDate(iso){
    var p=String(iso||"").split("-");
    return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:iso;
  }
  function attHistMode(v){
    return v==="office"?"Offline":v==="online"?"Online"
      :v==="off"?"Nghỉ":v||"Offline";
  }
  function adminAttHistoryPanel(){
    if(!isAdminAccount())return "";
    var people=attHistPeople();
    var cur=attHist.data&&attHist.data.employee
      ?attHist.data.employee.dept+"|"+attHist.data.employee.name:"";
    var month=attHist.data&&attHist.data.month
      ?attHist.data.month:attHistMonth();
    var opts='<option value="">Chọn nhân viên…</option>'
      +people.map(function(p){
        var k=p.dept+"|"+p.name;
        var lbl=(typeof WS_DEPT_LBL!=="undefined"&&WS_DEPT_LBL[p.dept])
          ||p.boPhan||p.dept;
        return '<option value="'+esc(k)+'"'
          +(k===cur?' selected':'')+'>'+esc(p.name+" · "+lbl)
          +'</option>';
      }).join("");
    var form='<div class="filter-row" style="display:flex;'
      +'flex-wrap:wrap;gap:10px;align-items:end">'
      +'<label style="flex:1 1 240px;min-width:0">Nhân viên'
      +'<select id="vtAdminAttHistWho" style="width:100%;'
      +'min-height:40px;border:1px solid var(--line,#d8e2d8);'
      +'border-radius:10px;padding:8px 10px;background:#fff;'
      +'color:inherit">'+opts+'</select></label>'
      +'<label style="flex:0 1 180px;min-width:150px">Tháng'
      +'<input id="vtAdminAttHistMonth" type="month" value="'
      +esc(month)+'" style="width:100%;min-height:40px;'
      +'border:1px solid var(--line,#d8e2d8);border-radius:10px;'
      +'padding:8px 10px;background:#fff;color:inherit"></label>'
      +actBtn(["Tra lịch sử","att-admin-history-load","",
        "primary","history"],true)
      +'</div>';
    var body=form;
    if(attHist.loading)
      body+='<p class="report-note">Đang tải lịch sử chấm công…</p>';
    else if(attHist.error)
      body+='<p class="report-note">'+esc(attHist.error)+'</p>';
    else if(attHist.data){
      var d=attHist.data, rows=(d.rows||[]).map(function(r){
        var acts=[["Sửa chấm công ngày "+attHistDate(r.date),
            "att-hist-edit",r.date,"tinted","edit","icon"],
          ["Xóa chấm công ngày "+attHistDate(r.date),
            "att-hist-delete",r.date,"danger-tinted","trash","icon"]];
        return '<tr data-search="'+esc(r.date+" "+r.status+" "
          +(r.error||""))+'">'
          +dtCell("Ngày","<b>"+esc(attHistDate(r.date))+"</b>",
            "dt-left vt-hist-date")
          +dtCell("Hình thức",pill(attHistMode(r.mode),
            attHistMode(r.mode)==="Online"?"blue":"green"),
            "dt-center vt-hist-mode")
          +dtCell("Vào",esc(r.in||"—"),"dt-center")
          +dtCell("Ra",esc(r.out||"—"),"dt-center")
          +dtCell("Giờ làm",esc(attHistDur(r.workMin)),
            "dt-center vt-hist-dur")
          +dtCell("Trạng thái",pill(r.status,
            r.status==="Đã ra ca"?"blue":r.status==="Đang làm"
              ?"green":"amber"),"dt-center")
          +dtCell("Lỗi",'<button type="button" class="btn '
            +(r.error?"danger-tinted":"tinted")
            +' sm vt-hist-error-btn" data-act="att-hist-error"'
            +' data-arg="'+esc(r.date)+'" data-label="'
            +(r.error?"Có lỗi":"Không lỗi")+'" aria-label="Xem chi tiết '
            +(r.error?"lỗi":"không lỗi")+' chấm công ngày '
            +esc(attHistDate(r.date))+'">'
            +(r.error?"Có lỗi":"Không lỗi")+'</button>',
            "dt-center vt-hist-error")
          +dtActsCell(acts)
          +'</tr>';
      }).join("");
      body+='<div data-vt-att-history="1">'
        +dtPagedWrap(dtTable("Lịch sử chấm công "+d.employee.name,
        [["Ngày","dt-left"],["Hình thức","dt-center vt-hist-mode"],
         ["Vào","dt-center"],["Ra","dt-center"],
         ["Giờ làm","dt-center vt-hist-dur"],
         ["Trạng thái","dt-center"],
         ["Lỗi","dt-center"],["Thao tác","dt-center"]],rows)
        .replace('class="dt-table"',
          'class="dt-table vt-att-history-table"'),
        "Tháng này chưa có lượt chấm công")+'</div>';
    }else
      body+='<p class="report-note">Chọn nhân viên và tháng, '
        +'bấm Tra lịch sử để xem vào/ra, giờ làm và lỗi từng ngày.</p>';
    var extra=attHist.data&&attHist.data.totals
      ?pill(attHist.data.totals.days+" ngày · "
        +attHistDur(attHist.data.totals.workMin),"green")
      :pill("Chỉ Admin","blue");
    return dtPanel("history","green",
      "Lịch sử chấm công từng nhân viên",extra,body);
  }
  var attHistPending=null;
  function attHistRow(date){
    return attHist.data&&(attHist.data.rows||[]).filter(function(r){
      return r.date===date; })[0]||null;
  }
  function openAttHistError(date){
    if(!isAdminAccount())return;
    var r=attHistRow(date), d=attHist.data;
    if(!r||!d)return;
    var lines=Array.isArray(r.errLines)&&r.errLines.length
      ?r.errLines:String(r.error||"").split(/\n+/)
        .map(function(x){return x.trim();})
        .filter(function(x){return !!x;});
    var body=lines.length
      ?'<ol class="vt-att-error-list">'
        +lines.map(function(line){
          return '<li>'+esc(line)+'</li>'; }).join("")
        +'</ol>'
      :'<p class="vt-att-error-empty">Ngày này không có lỗi chấm công.</p>';
    if(window.vitotModal&&window.vitotModal.detail)
      window.vitotModal.detail("Chi tiết lỗi chấm công",
        d.employee.name+" · "+attHistDate(date)+" · "+r.status,body);
    else
      openModal("Chi tiết lỗi chấm công",
        d.employee.name+" · "+attHistDate(date)+" · "+r.status,
        body,"",null);
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("vt-order-detail-modal");
  }
  function attHistReload(){
    var d=attHist.data;
    if(!d||!d.employee)return;
    attHist={key:d.employee.dept+"|"+d.employee.name+"|"+d.month,
      loading:true,error:"",data:d};
    window.vitotApiFetch("/api/legacy/att/admin/history?name="
      +encodeURIComponent(d.employee.name)+"&dept="
      +encodeURIComponent(d.employee.dept)+"&month="
      +encodeURIComponent(d.month)).then(function(j){
        attHist={key:attHist.key,loading:false,error:"",data:j};
      }).catch(function(e){
        attHist.loading=false;
        attHist.error=(e&&e.message)||"Chưa tải lại được lịch sử";
      }).then(function(){
        if(window.vitotReloadWorkingAttendance)
          window.vitotReloadWorkingAttendance();
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      });
  }
  function attHistConfirm(){
    var x=attHistPending; if(!x)return;
    var isEdit=x.type==="edit";
    var body='<div class="d-row"><span>Nhân viên</span><b>'
      +esc(x.name)+'</b></div>'
      +'<div class="d-row"><span>Ngày</span><b>'
      +esc(attHistDate(x.date))+'</b></div>'
      +'<div class="d-row"><span>Giờ hiện tại</span><b>vào '
      +esc(x.oldIn||"—")+" · ra "+esc(x.oldOut||"—")+'</b></div>'
      +(isEdit?'<div class="d-row"><span>Giờ sau sửa</span><b>vào '
        +esc(x.in||"—")+" · ra "+esc(x.out||"—")+'</b></div>'
        :'<div class="d-row"><span>Lượt sẽ xóa</span><b>'
          +(x.action==="in"?"Vào ca":"Ra ca")+" "+esc(x.hm)
          +'</b></div>')
      +'<div class="d-row"><span>Lý do</span><b>'
      +esc(x.reason)+'</b></div>'
      +'<p class="report-note">Xác nhận là lưu ngay, ghi nhật ký '
      +'người sửa, giờ cũ/mới, lý do và báo cho nhân viên.</p>';
    openModal(isEdit?"Xác nhận sửa chấm công":"Xác nhận xóa lượt chấm",
      x.name+" · "+attHistDate(x.date),body,
      isEdit?"Xác nhận lưu":"Xác nhận xóa",function(){
        var ok=document.getElementById("modalOk");
        if(ok&&ok.disabled)return;
        if(ok){ok.disabled=true;ok.textContent="Đang lưu…";}
        var job=isEdit
          ?window.vitotApiFetch("/api/legacy/att/admin/edit-punch",{
              name:x.name,date:x.date,in:x.in,out:x.out,
              reason:x.reason,confirm:true})
          :window.vitotApiFetch("/api/legacy/att/admin/delete-punch",{
              name:x.name,date:x.date,action:x.action,
              reason:x.reason,confirm:true});
        job.then(function(){
          attHistPending=null; closeModal();
          toast("ok",(isEdit?"Đã sửa chấm công ":"Đã xóa lượt chấm ")
            +x.name+" ngày "+attHistDate(x.date)+" · đã ghi nhật ký");
          attHistReload();
        }).catch(function(e){
          if(ok){ok.disabled=false;
            ok.textContent=isEdit?"Xác nhận lưu":"Xác nhận xóa";}
          toast("err","Chưa lưu được: "+((e&&e.message)||e));
        });
      });
  }
  function openAttHistEdit(date){
    if(!isAdminAccount())return;
    var r=attHistRow(date), d=attHist.data;
    if(!r||!d)return;
    var fields=[["in","Giờ vào ca","time",r.in||"",""],
      ["out","Giờ ra ca","time",r.out||"",""],
      ["reason","Lý do sửa (cần nhập, ghi nhật ký)","textarea","",
        "Ví dụ: nhân viên quên nhấn ra ca, quản lí xác nhận…",1]];
    openModal("Sửa chấm công · "+d.employee.name,
      attHistDate(date)+" · "+r.status,
      fields.map(fieldHTML).join(""),
      "Tiếp tục xác nhận",function(){
        var v=readForm(fields); if(!v)return;
        v.in=(v.in||"").trim(); v.out=(v.out||"").trim();
        v.reason=(v.reason||"").trim();
        if(r.in&&!v.in){toast("err",
          "Muốn bỏ giờ vào thì dùng nút Xóa");return;}
        if(r.out&&!v.out){toast("err",
          "Muốn bỏ giờ ra thì dùng nút Xóa");return;}
        if(!v.in&&v.out){toast("err",
          "Có giờ ra thì cần giờ vào");return;}
        if(v.in&&v.out&&v.out<=v.in){toast("err",
          "Giờ ra cần sau giờ vào");return;}
        if(v.in===(r.in||"")&&v.out===(r.out||"")){
          toast("err","Giờ vào/ra chưa thay đổi");return;}
        attHistPending={type:"edit",name:d.employee.name,
          date:date,oldIn:r.in||"",oldOut:r.out||"",
          in:v.in,out:v.out,reason:v.reason};
        attHistConfirm();
      });
  }
  function openAttHistDelete(date,action){
    if(!isAdminAccount())return;
    var r=attHistRow(date), d=attHist.data;
    if(!r||!d)return;
    if(!action){
      var acts='<div class="row-actions" style="margin-top:10px">'
        +actBtn(["Xóa lượt vào","att-hist-delete-in",date,
          "danger-tinted","trash","text",r.in?"":"disabled"],true)
        +actBtn(["Xóa lượt ra","att-hist-delete-out",date,
          "danger-tinted","trash","text",r.out?"":"disabled"],true)
        +'</div><p class="report-note">Chỉ xóa đúng lượt chọn. '
        +'Cần lý do và xác nhận lần cuối, nhật ký giữ vết xóa.</p>';
      openModal("Xóa chấm công · "+d.employee.name,
        attHistDate(date)+" · vào "+(r.in||"—")+" · ra "
          +(r.out||"—"),acts,"Đóng",function(){closeModal();});
      return;
    }
    var hm=action==="in"?r.in:r.out;
    if(!hm){toast("err","Không có lượt chấm này");return;}
    if(action==="in"&&r.out){toast("err",
      "Đang có giờ ra "+r.out+" · xóa lượt ra trước");return;}
    var fields=[["reason","Lý do xóa (cần nhập, ghi nhật ký)",
      "textarea","","Ví dụ: chấm nhầm, quản lí xác nhận…",1]];
    openModal("Xóa lượt "+(action==="in"?"vào":"ra")
        +" · "+d.employee.name,
      attHistDate(date)+" · "+hm,fields.map(fieldHTML).join(""),
      "Tiếp tục xác nhận",function(){
        var v=readForm(fields); if(!v)return;
        attHistPending={type:"delete",name:d.employee.name,
          date:date,action:action,hm:hm,oldIn:r.in||"",
          oldOut:r.out||"",reason:(v.reason||"").trim()};
        attHistConfirm();
      });
  }
  function loadAdminAttHistory(){
    if(!isAdminAccount())return;
    var who=document.getElementById("vtAdminAttHistWho");
    var mon=document.getElementById("vtAdminAttHistMonth");
    var val=who?who.value:"";
    if(!val){ toast("err","Hãy chọn nhân viên để tra lịch sử"); return; }
    var parts=val.split("|"), dept=parts.shift(), name=parts.join("|");
    var month=(mon&&mon.value)||attHistMonth();
    var key=dept+"|"+name+"|"+month;
    if(attHist.loading&&attHist.key===key)return;
    attHist={key:key,loading:true,error:"",data:attHist.data};
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    window.vitotApiFetch("/api/legacy/att/admin/history?name="
      +encodeURIComponent(name)+"&dept="+encodeURIComponent(dept)
      +"&month="+encodeURIComponent(month))
      .then(function(j){
        attHist={key:key,loading:false,error:"",data:j};
      }).catch(function(e){
        attHist={key:key,loading:false,
          error:(e&&e.message)||"Chưa tải được lịch sử chấm công",
          data:null};
      }).then(function(){
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        else if(typeof renderScreen==="function")
          renderScreen({preserve:true});
      });
  }
  if(typeof handleAct==="function"){
    var origAttHistHandleAct=handleAct;
    handleAct=function(kind,arg,label,el){
      if(kind==="att-admin-history-load"){
        loadAdminAttHistory(); return;
      }
      if(kind==="att-hist-error"){ openAttHistError(arg); return; }
      if(kind==="att-hist-edit"){ openAttHistEdit(arg); return; }
      if(kind==="att-hist-delete"){ openAttHistDelete(arg); return; }
      if(kind==="att-hist-delete-in"){
        openAttHistDelete(arg,"in"); return; }
      if(kind==="att-hist-delete-out"){
        openAttHistDelete(arg,"out"); return; }
      return origAttHistHandleAct(kind,arg,label,el);
    };
    window.handleAct=handleAct;
  }
  function goBtn(label,screen,icon){
    return actBtn([label,"go",screen,"primary",icon||"clock"],
      true);
  }
  function mgmtNote(title,text,screen,label){
    return '<div class="panel"><div class="panel-head">'
      +'<span class="chip green">'+ic("users")+'</span>'
      +'<h3>'+esc(title)+'</h3></div>'
      +'<p class="report-note">'+esc(text)+'</p>'
      +'<div class="row-actions" style="margin-top:10px">'
      +goBtn(label,screen)+'</div></div>';
  }

  /* ---------- Tiện ích chung: chấm công cá nhân ---------- */
  function personalAtt(){
    if(isAdminAccount()){
      /* June 27/12/2026: Admin mở Chấm công thấy thẳng bảng toàn
         công ty + tra lịch sử từng nhân viên, không nút trung gian. */
      var ah=attTeamScoped()+adminAttHistoryPanel();
      if(typeof otApprovePanel==="function")ah+=otApprovePanel();
      if(typeof schedPendingPanel==="function")
        ah+=schedPendingPanel();
      return ah;
    }
    var h="";
    if(typeof attOwnPanel==="function")h+=attOwnPanel();
    if(typeof attHistoryPanel==="function")h+=attHistoryPanel();
    if(typeof otHistoryPanel==="function")h+=otHistoryPanel();
    return h;
  }
  CUSTOM.commonAtt=personalAtt;
  CUSTOM.myAttendance=personalAtt;

  /* ---------- Tiện ích chung: lịch chung theo quyền ----------
     June 27/12/2026: bộ phận thường thấy lịch chung đúng bộ
     phận mình; Admin/HCNS/Giám đốc thấy toàn công ty và lọc
     theo từng bộ phận. Đăng kí lịch cá nhân ở trên giữ nguyên. */
  function weekOwnPanel(){
    if(typeof wsWeekPanel!=="function")return "";
    return wsWeekPanel();
  }
  function personalSchedule(){
    var h="";
    if(typeof schedBannerHTML==="function")h+=schedBannerHTML();
    /* June 27/12/2026: bỏ lịch tháng, chỉ lịch tuần sửa trực tiếp. */
    h+=weekOwnPanel();
    return '<div class="ws-schedule vt-schedule-v37">'+h+'</div>';
  }
  CUSTOM.workSchedule=personalSchedule;
  CUSTOM.mySchedule=personalSchedule;
  CUSTOM.saleSchedule=personalSchedule;

  /* ---------- Quản lí toàn bộ: HCNS/Admin ---------- */
  function managementAtt(){
    if(!canManageAll())
      return mgmtNote("Chấm công bộ phận của tôi",
        "Chấm công toàn công ty chỉ Admin xem. "
        +"Chấm công của bạn nằm ở Tiện ích chung.",
        "cham-cong-ca-nhan","Mở chấm công của tôi");
    if(!isAdminAccount()&&state.dept!=="hcns"){
      /* Giám đốc: chấm công của mình, không toàn công ty. */
      var gh="";
      if(typeof attOwnPanel==="function")gh+=attOwnPanel();
      if(typeof attHistoryPanel==="function")gh+=attHistoryPanel();
      return gh||mgmtNote("Chấm công của tôi",
        "Chấm công toàn công ty chỉ Admin xem.",
        "cham-cong-ca-nhan","Mở chấm công của tôi");
    }
    var h=attTeamScoped();
    if(isAdminAccount())h+=adminAttHistoryPanel();
    if(typeof otApprovePanel==="function")h+=otApprovePanel();
    if(typeof schedPendingPanel==="function")
      h+=schedPendingPanel();
    /* v57: giữ panel bất thường/giải trình HRM (0456) dưới bảng
       chấm công toàn bộ; trước đây ghi đè CUSTOM.ktAttendance làm
       mất nút Giải trình của HCNS/Admin. */
    if(window.__vtHrmPanels&&window.__vtHrmPanels.attendance)
      h+=window.__vtHrmPanels.attendance();
    return h||mgmtNote("Chấm công hôm nay",
      "Hôm nay chưa có lượt chấm công nào.",
      "cham-cong-ca-nhan","Mở chấm công của tôi");
  }
  /* Admin/Giám đốc: nhóm HCNS, ở nguyên giao diện Admin */
  CUSTOM.attendance=managementAtt;
  /* HCNS: màn Chấm công trong nhóm HCNS */
  CUSTOM.ktAttendance=managementAtt;
  TITLES["admin:giam-sat-cham-cong"]="Chấm công";
  TITLES["giamdoc:giam-sat-cham-cong"]="Chấm công";
  TITLES["hcns:cham-cong"]="Chấm công";

  function managementSchedule(){
    if(!canManageAll())
      return mgmtNote("Lịch toàn bộ nhân viên",
        "Lịch toàn bộ chỉ Admin, HCNS và Giám đốc xem. Lịch của bạn "
        +"nằm ở Tiện ích chung.",
        "lich-lam-viec","Mở lịch của tôi");
    var h="";
    if(typeof schedBannerHTML==="function")h+=schedBannerHTML();
    if(typeof wsWeekPanel==="function"){
      var week=wsWeekPanel()
        .replace('<table class="week-table ws-week-table"',
          '<div class="ws-week-scroll" data-scroll-box="ws-week" '
          +'tabindex="0" role="region" '
          +'aria-label="Bảng lịch làm việc, cuộn ngang và dọc '
          +'trong vùng này">'
          +'<table class="week-table ws-week-table"')
        .replace('</tfoot></table></div>',
          '</tfoot></table></div></div>');
      h+=week;
    }
    if(typeof schedPendingPanel==="function")
      h+=schedPendingPanel();
    /* v57: giữ panel lịch/ca HRM (xếp lịch, khóa/mở khóa lịch)
       dưới lịch toàn bộ; trước đây ghi đè CUSTOM.ktWeek làm mất
       các nút thao tác này của HCNS/Admin. */
    if(window.__vtHrmPanels&&window.__vtHrmPanels.schedule)
      h+='</div>'+window.__vtHrmPanels.schedule()
        +'<div class="ws-schedule vt-schedule-v37">';
    return '<div class="ws-schedule vt-schedule-v37">'+h+'</div>';
  }
  CUSTOM.ktWeek=managementSchedule;
  CUSTOM.lichToanBo=managementSchedule;

  /* ---------- Đơn từ: cá nhân ở Tiện ích, duyệt ở HCNS/Admin ---------- */
  function donCreatePanel(){
    return '<div class="panel">'
      +'<div class="filter-row" role="group" '
      +'aria-label="Tạo đơn theo loại">'
      +Object.keys(DT_TYPES).map(function(k){
          return actBtn([DT_TYPES[k].label,"don-tu-new",k,
            "tinted",DT_TYPES[k].icon],true);
        }).join("")
      +'<span style="margin-left:auto">'
      +actBtn(["Tạo đơn","don-tu-new","phep","primary",
        "plus"],true)+'</span>'
      +'</div></div>';
  }
  function donTable(title,list,approve,emptyText){
    var rows=list.length?list.map(function(d){
        return dtRowHTML(d,approve); }).join("")
      :'<tr>'+dtNameCell("Đơn",emptyText,"")
        +dtCell("Bộ phận","—","dt-center")
        +dtCell("Thời gian","—","dt-center")
        +dtCell("Lý do","—","dt-left")
        +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
        +dtCell("Người duyệt","—","dt-left")
        +dtCell("Thao tác","","dt-actions")+'</tr>';
    return dtPanel(approve?"check":"file",
      approve?"orange":"green",title,
      pill(list.length+" đơn",list.length?"amber":"grey"),
      listSearchHTML(approve
        ?"Tìm đơn, nhân viên, lý do…":"Tìm đơn, lý do…")
      +dtPagedWrap(dtTable(title,
        [["Đơn","dt-left"],["Bộ phận","dt-center"],
         ["Thời gian","dt-left"],["Lý do","dt-left"],
         ["Trạng thái","dt-center"],
         ["Người duyệt","dt-left"],["Thao tác"]],rows),
        "Chưa có đơn nào"));
  }
  CUSTOM.donTu=function(){
    var me=DEPTS[state.dept].user;
    var list=(state.donTu||[]).filter(function(d){
      return d.who===me; });
    return donCreatePanel()
      +donTable("Đơn từ của tôi",list,false,
        "Bạn chưa có đơn nào");
  };
  CUSTOM.donQueue=function(){
    if(!canManageAll()&&!(typeof dtIsManager==="function"
        &&dtIsManager()))
      return mgmtNote("Đơn chờ duyệt",
        "Hàng chờ duyệt đơn chỉ quản lí, HCNS và Admin xem. "
        +"Đơn của bạn nằm ở Tiện ích chung.",
        "don-tu","Mở đơn của tôi");
    var queue=typeof dtQueue==="function"?dtQueue():[];
    var all=typeof dtVisible==="function"?dtVisible()
      :(state.donTu||[]);
    return donTable("Đơn chờ duyệt",queue,true,
        "Không có đơn chờ duyệt")
      +donTable("Tất cả đơn từ",all,false,"Chưa có đơn nào");
  };
  /* Huy hiệu Đơn từ ở Tiện ích chung chỉ đếm đơn của mình */
  if(typeof dtBadge==="function"){
    dtBadge=function(){
      var me=DEPTS[state.dept].user;
      return (state.donTu||[]).filter(function(d){
        return d.who===me&&d.status==="Chờ duyệt";
      }).length;
    };
  }

  /* ---------- Màn + menu quản lí ---------- */
  ["admin","giamdoc","hcns"].forEach(function(dk){
    def(dk+":lich-toan-bo",{sub:"Lịch tuần toàn bộ nhân viên",
      src:"demo",custom:"lichToanBo"});
    TITLES[dk+":lich-toan-bo"]="Lịch toàn bộ";
    def(dk+":don-cho-duyet",{sub:"Duyệt đơn từ toàn bộ nhân viên",
      src:"demo",custom:"donQueue"});
    TITLES[dk+":don-cho-duyet"]="Đơn chờ duyệt";
  });
  /* HCNS: thêm Lịch toàn bộ + Đơn chờ duyệt vào nhóm HCNS */
  if(DEPTS.hcns){
    var g=(DEPTS.hcns.groups||[]).filter(function(x){
      return x[0]==="HCNS"; })[0];
    if(g){
      [["lich-toan-bo","Lịch toàn bộ","cal"],
       ["don-cho-duyet","Đơn chờ duyệt","file"]]
      .forEach(function(it){
        if(!g[1].some(function(x){return x[0]===it[0];}))
          g[1].push(it);
      });
    }
  }
  /* Admin/Giám đốc: hub Nhân sự thêm Lịch toàn bộ + Đơn chờ
     duyệt, đổi nhãn Giám sát tính lương thành Chấm công */
  if(typeof TREE_HUBS!=="undefined"&&TREE_HUBS["hcns-nhan-su"]){
    var items=TREE_HUBS["hcns-nhan-su"].items;
    items.forEach(function(it){
      if(it[0]==="giam-sat-cham-cong")it[1]="Chấm công";
    });
    [["lich-toan-bo","Lịch toàn bộ","cal"],
     ["don-cho-duyet","Đơn chờ duyệt","file"]]
    .forEach(function(it){
      if(!items.some(function(x){return x[0]===it[0];}))
        items.push(it);
    });
  }
  if(typeof TREE_SCREEN_GROUP!=="undefined"){
    TREE_SCREEN_GROUP["lich-toan-bo"]=3;
    TREE_SCREEN_GROUP["don-cho-duyet"]=3;
    TREE_SCREEN_GROUP["giam-sat-cham-cong"]=3;
  }
  if(typeof TREE_SCREEN_HUB!=="undefined"){
    TREE_SCREEN_HUB["lich-toan-bo"]="hcns-nhan-su";
    TREE_SCREEN_HUB["don-cho-duyet"]="hcns-nhan-su";
    TREE_SCREEN_HUB["giam-sat-cham-cong"]="hcns-nhan-su";
  }
  window.vitotV52={personalAtt:personalAtt,
    personalSchedule:personalSchedule,
    managementAtt:managementAtt,
    managementSchedule:managementSchedule};
  if(typeof renderNav==="function")renderNav();
  if(typeof renderScreen==="function")renderScreen();
})();
