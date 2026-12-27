"use strict";
/* v2.201226.46 bảng gọn: mỗi nhân sự một dòng PC/Mobile,
   vị trí/lỗi chi tiết bấm dòng mới mở. Nền v2.201226.39 (June 21/12/2026): bảng Chấm công hôm nay của
   quản lí giữ cả người ĐÃ RA CA tới hết ngày, kèm vào/ra, trạng
   thái, vị trí và lỗi/cờ gian lận để đối chiếu. Chưa chấm lượt
   nào hôm nay thì không nằm trong bảng này.
   Admin có icon bút từng dòng để sửa giờ vào/ra hoặc xóa từng
   lượt; mọi sửa/xóa bắt lý do + xác nhận lần cuối, gọi backend
   thật, backend ghi nhật ký + báo nhân viên + tính lại cờ.
   June 27/12/2026: bấm nhân viên/Sale mở centered modal chi
   tiết PC/Mobile, không mở panel inline dưới bảng. */
(function(){
  var cache={key:"",at:0,rows:null,date:"",loading:false,errorAt:0};
  var pending=null;

  function authUser(){ return window.VITOT_AUTH_USER||{}; }
  function canAdmin(){
    var u=authUser();
    return (typeof isAdminLike==="function"&&isAdminLike())
      ||u.dept==="admin"||u.dept==="giamdoc"
      ||(u.dept==="quantri"&&/\badmin\b/i.test(String(u.role||"")))
      ||u.admin===true;
  }
  function canSeeTeam(){
    if(typeof attCanSeeTeam==="function")return attCanSeeTeam();
    return canAdmin()||state.dept==="hcns";
  }
  function todayIso(){
    try{
      return new Intl.DateTimeFormat("en-CA",{
        timeZone:"Asia/Bangkok",year:"numeric",
        month:"2-digit",day:"2-digit"}).format(new Date());
    }catch(e){
      var d=new Date();
      return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
        +"-"+String(d.getDate()).padStart(2,"0");
    }
  }
  function dateLabel(iso){
    var p=String(iso||todayIso()).split("-");
    return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:iso;
  }
  function isTrueAdminAtt(){
    var u=authUser();
    return u.admin===true||u.dept==="admin"||state.dept==="admin"
      ||(u.dept==="quantri"&&/\badmin\b/i.test(String(u.role||""))
        &&!u.director);
  }
  function scopeDept(){
    /* June 27/12/2026: toàn công ty chỉ Admin; HCNS/Giám đốc/
       quản lí chỉ đúng bộ phận mình. */
    return isTrueAdminAtt()?"all":state.dept;
  }
  function cacheKey(){
    return scopeDept()+"|"+(authUser().name||state.dept||"");
  }
  function personKey(p){ return p.dept+"|"+p.name; }
  function rosterPeople(){
    var people=[];
    try{
      people=typeof wsDetailPeople==="function"?wsDetailPeople():[];
    }catch(e){ people=[]; }
    if(!people.length)people=(state.ktRoster||[]).slice();
    var scope=scopeDept();
    return people.filter(function(p){
      if(!p||!p.name)return false;
      if(["ship","admin","giamdoc"].indexOf(p.dept)>=0)return false;
      return scope==="all"||p.dept===scope;
    });
  }
  function findPerson(arg){
    var q=String(arg||"");
    var people=rosterPeople().concat(state.ktRoster||[]);
    var found=people.filter(function(p){
      return personKey(p)===q;
    })[0];
    if(found)return found;
    return people.filter(function(p){return p.name===q;})[0]||null;
  }
  function modeLabelOf(v){
    if(v==="office")return "Offline";
    if(v==="online")return "Online";
    if(v==="off")return "Nghỉ";
    return v||"Offline";
  }
  function attendanceOf(p){
    var a={mode:p.mode||"Offline",in:"",out:"",flag:p.flag||"",
      loc:"",err:"",gps:null};
    try{
      if(typeof wsAttOf==="function"){
        var base=wsAttOf(p)||{};
        a.mode=base.mode||a.mode;
        a.flag=base.flag||a.flag;
        a.loc=base.loc||"";
        a.err=base.err||"";
        a.gps=base.gps||null;
        a.in=base.in||"";
        a.out=base.out||"";
      }
    }catch(e){}
    var today=(state.attendanceToday||{})[p.name]||null;
    if(today){
      a.in=today.in||"";
      a.out=today.out||"";
      if(today.mode)a.mode=today.mode;
      if(today.flag)a.flag=today.flag;
    }else{
      if(p.in)a.in=p.in;
      if(p.out)a.out=p.out;
    }
    var key=(p.dept==="giamdoc"?"admin":p.dept)+"|"+p.name;
    if(state.commonAttIn&&state.commonAttIn[key])
      a.in=state.commonAttIn[key];
    if(state.commonAttOut&&state.commonAttOut[key])
      a.out=state.commonAttOut[key];
    if(cache.rows&&cache.key===cacheKey()){
      var row=cache.rows.filter(function(r){
        return r.name===p.name&&(!r.dept||r.dept===p.dept);
      })[0];
      if(row){
        a.in=row.in||"";
        a.out=row.out||"";
        a.mode=modeLabelOf(row.mode||a.mode);
        a.elapsedMin=row.elapsedMin;
        a.workMin=row.workMin;
        a.shiftLabel=row.shiftLabel||"";
        a.loc=row.location||a.loc||"";
        a.locLines=row.locLines||[];
        a.err=row.error||a.err||"";
        a.errLines=row.errLines||[];
        a.flag=a.err||a.flag||"";
        a.openFlags=row.openFlags||0;
        a.evidence=row.evidence||[];
        a.flags=row.flags||[];
      }
    }
    a.st=a.in&&a.out?"Đã ra ca":a.in?"Đang làm":a.out?"Thiếu giờ vào":"Chưa vào ca";
    a.cat=a.in&&a.out?"hoan-thanh":a.in?"dang-lam":a.out?"thieu-vao":"chua-vao";
    a.tone=a.in&&a.out?"blue":a.in?"green":"amber";
    return a;
  }
  function loadWorking(force){
    if(!canSeeTeam()||!window.vitotApiFetch
        ||!document.body.classList.contains("authed"))
      return Promise.resolve(null);
    var key=cacheKey(), now=Date.now();
    if(cache.loading&&cache.key===key)return Promise.resolve(null);
    if(!force&&cache.key===key&&cache.rows
        &&now-cache.at<15000)return Promise.resolve(cache.rows);
    if(!force&&cache.errorKey===key&&cache.errorAt
        &&now-cache.errorAt<15000)return Promise.resolve(null);
    cache.loading=true;
    var dept=scopeDept();
    return window.vitotApiFetch(
      "/api/legacy/att/working-now?dept="+encodeURIComponent(dept))
      .then(function(j){
        if(!j||!Array.isArray(j.rows))throw new Error("missing rows");
        var rowsChanged=JSON.stringify(cache.rows||null)
          !==JSON.stringify(j.rows);
        cache={key:key,at:Date.now(),rows:j.rows,
          date:j.date||todayIso(),loading:false,errorAt:0,errorKey:""};
        if(rowsChanged&&(document.querySelector("[data-vt-working-att]")
            ||["cham-cong-ca-nhan","giam-sat-cham-cong",
              "lich-lam-viec"].indexOf(state.screen)>=0)
            &&!document.querySelector("#scrim.on")){
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
          else if(typeof renderScreen==="function")
            renderScreen({preserve:true});
        }
        return cache.rows;
      })
      .catch(function(){
        cache.loading=false;
        cache.errorKey=key;
        cache.errorAt=Date.now();
        return null;
      });
  }
  function durationLabel(min){
    min=Math.max(0,Math.round(Number(min)||0));
    if(!min)return "0 phút";
    var h=Math.floor(min/60),m=min%60;
    return h?(h+" giờ"+(m?" "+m+" phút":"")):(m+" phút");
  }
  function workingRows(){
    loadWorking(false);
    var people=rosterPeople();
    if(cache.rows&&cache.key===cacheKey()){
      var byKey={}, byName={};
      people.forEach(function(p){
        byKey[personKey(p)]=p;
        if(!byName[p.name])byName[p.name]=p;
      });
      return cache.rows.filter(function(r){
        return r&&r.name&&(r.in||r.out)&&r.dept!=="ship";
      }).map(function(r){
        var p=byKey[(r.dept||"")+"|"+r.name]||byName[r.name]
          ||{name:r.name,dept:r.dept||scopeDept(),
            role:r.role||r.boPhan||"",mode:modeLabelOf(r.mode),
            in:r.in,out:r.out||"",flag:""};
        var a=attendanceOf(p);
        /* Dòng backend hôm nay là chuẩn, kể cả đã ra ca: không để
           lệch mã bộ phận làm mất lượt chấm. */
        a.in=r.in||""; a.out=r.out||"";
        a.mode=modeLabelOf(r.mode||a.mode);
        a.elapsedMin=r.elapsedMin; a.workMin=r.workMin;
        a.shiftLabel=r.shiftLabel||a.shiftLabel||"";
        a.loc=r.location||a.loc||""; a.locLines=r.locLines||[];
        a.err=r.error||""; a.errLines=r.errLines||[];
        a.flag=a.err; a.openFlags=r.openFlags||0;
        a.evidence=r.evidence||[]; a.flags=r.flags||[];
        a.st=a.in&&a.out?"Đã ra ca":a.in?"Đang làm":"Thiếu giờ vào";
        a.cat=a.in&&a.out?"hoan-thanh":a.in?"dang-lam":"thieu-vao";
        a.tone=a.in&&a.out?"blue":a.in?"green":"amber";
        return {p:p,a:a};
      }).filter(function(x){return x.a.in||x.a.out;});
    }
    return people.map(function(p){
      return {p:p,a:attendanceOf(p)};
    }).filter(function(x){return x.a.in||x.a.out;});
  }
  function deptLabelOf(p){
    if(typeof WS_DEPT_LBL!=="undefined"&&WS_DEPT_LBL[p.dept])
      return WS_DEPT_LBL[p.dept];
    if(typeof hrDeptLabel==="function")return hrDeptLabel(p.dept);
    return p.dept||"";
  }
  function panelHTML(title){
    if(!canSeeTeam())return "";
    var list=workingRows();
    var admin=canAdmin();
    var workingCount=list.filter(function(x){return x.a.cat==="dang-lam";}).length;
    var completedCount=list.filter(function(x){return x.a.cat==="hoan-thanh";}).length;
    var rows=list.map(function(x){
      var p=x.p,a=x.a;
      var wc=null;
      try{
        if(typeof wcCalc==="function"&&typeof WS_TODAY!=="undefined")
          wc=wcCalc(p,WS_TODAY,a.in,a.out);
      }catch(e){}
      var errText=String(a.err||a.flag||"");
      var errCount=errText?errText.split("\n").filter(Boolean).length:0;
      var acts=admin?[["Sửa chấm công của "+p.name,
        "att-admin-edit",personKey(p),"tinted","edit","icon"]]:[];
      return '<tr data-cat="dang-lam" data-ws-att="'
        +esc(personKey(p))+'" tabindex="0" aria-haspopup="dialog"'
        +' title="Bấm xem vị trí và lỗi chi tiết"'
        +' data-search="'+esc(p.name+" "+deptLabelOf(p)+" "
          +(p.role||"")+" "+a.mode+" "+a.st+" "+errText)+'">'
        +dtNameCell("Nhân viên",p.name,
          deptLabelOf(p)+(p.role?" · "+p.role:""))
        +dtCell("Hình thức",pill(a.mode,
          typeof modeTone==="function"&&typeof wsModeKey==="function"
            ?modeTone(wsModeKey(a.mode))
            :(a.mode==="Online"?"blue":"green")),"dt-center vt-att-mode")
        +dtCell("Ca đăng kí",esc(a.shiftLabel||(wc&&wc.regLabel)||"—"),
          "dt-center vt-att-shift")
        +dtCell("Vào",esc(a.in||"—"),"dt-center vt-att-time")
        +dtCell("Ra",esc(a.out||"—"),"dt-center vt-att-time")
        +dtCell("Giờ làm",esc(durationLabel(
          a.workMin!=null?a.workMin:a.elapsedMin)),
          "dt-center vt-att-duration")
        +dtCell("Trạng thái",pill(a.st,a.tone),
          "dt-center vt-att-status")
        +dtCell("Lỗi",errText
          ?pill(errCount>1?errCount+" lỗi":"Có lỗi","amber")
          :pill("Không lỗi","green"),"dt-center vt-att-error")
        +(admin?dtActsCell(acts):"")
        +'</tr>';
    }).join("");
    var cols=[["Nhân viên","dt-left"],
      ["Hình thức","dt-center vt-att-mode"],
      ["Ca đăng kí","dt-center vt-att-shift"],
      ["Vào","dt-center vt-att-time"],
      ["Ra","dt-center vt-att-time"],
      ["Giờ làm","dt-center vt-att-duration"],
      ["Trạng thái","dt-center vt-att-status"],
      ["Lỗi","dt-center vt-att-error"]];
    if(admin)cols.push(["Thao tác","dt-center vt-att-actions"]);
    var table=dtTable("Bảng chấm công hôm nay",cols,rows)
      .replace('class="dt-table"',
        'class="dt-table vt-attendance-table"');
    var h='<div data-vt-working-att="1">'
      +dtPanel("clock","green",title||"Chấm công hôm nay",
        pill(workingCount+" đang làm · "+completedCount+" đã ra ca",
          workingCount?"green":"blue"),
        listSearchHTML("Tìm theo tên tài khoản…")
        +dtPagedWrap(table,"Hôm nay chưa có lượt chấm công"))
      +'</div>';
    return h;
  }
  function detailRows(p,a){
    return [
      ["Tên tài khoản",p.name],
      ["Bộ phận",deptLabelOf(p)],
      ["Chức vụ",p.role||"—"],
      ["Hình thức hôm nay",a.mode],
      ["Ca đăng kí",a.shiftLabel||"—"],
      ["Vào ca",a.in||"—"],
      ["Ra ca",a.out||"Chưa ra ca"],
      ["Giờ làm",a.out?durationLabel(a.workMin!=null?a.workMin:a.elapsedMin)
        :"Đang làm · "+durationLabel(a.elapsedMin)],
      ["Trạng thái",a.st],
      ["Vị trí",(a.locLines&&a.locLines.length
        ?a.locLines.join("\n"):a.loc)||"—"],
      ["Lỗi / cờ gian lận",a.err||a.flag||"Không có"]];
  }
  function clearDetailModalClass(){
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.remove("vt-attendance-detail-modal");
  }
  function openDetail(key){
    var cur=workingRows().filter(function(x){
      return personKey(x.p)===key;
    })[0];
    if(!cur){
      var found=findPerson(key);
      if(found)cur={p:found,a:attendanceOf(found)};
    }
    if(!cur){ toast("err","Không tìm thấy nhân viên này"); return; }
    var p=cur.p,a=cur.a;
    var body='<div class="vt-attendance-detail">'
      +detailRows(p,a).map(function(r){
        var wide=/^(Vị trí|Lỗi \/ cờ gian lận)$/.test(r[0])
          ||String(r[1]==null?"":r[1]).length>72;
        return '<div class="d-row'+(wide?" is-wide":"")+'"><span>'
          +esc(r[0])+'</span><b>'
          +esc(r[1]==null?"—":r[1]).replace(/\n/g,"<br>")
          +'</b></div>';
      }).join("")+'</div>'
      +(canAdmin()?'<div class="row-actions vt-attendance-detail-actions">'
        +actBtn(["Sửa chấm công của "+p.name,"att-admin-edit",
          personKey(p),"primary","edit"],true)+'</div>':"");
    if(window.vitotModal&&window.vitotModal.detail)
      window.vitotModal.detail(p.name+" · "+deptLabelOf(p),a.st,body);
    else openModal(p.name+" · "+deptLabelOf(p),a.st,body,"",null);
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("vt-attendance-detail-modal","wide");
  }
  window.vitotOpenAttendanceDetail=openDetail;
  function detailRowOf(e){
    if(!e.target||!e.target.closest)return null;
    if(e.target.closest("button,a,input,select,textarea,label"))
      return null;
    return e.target.closest("[data-vt-working-att] tr[data-ws-att]");
  }
  document.addEventListener("click",function(e){
    var tr=detailRowOf(e);if(!tr)return;
    e.preventDefault();e.stopPropagation();
    openDetail(tr.getAttribute("data-ws-att"));
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key!=="Enter"&&e.key!==" ")return;
    var tr=e.target&&e.target.closest
      ?e.target.closest("[data-vt-working-att] tr[data-ws-att]"):null;
    if(!tr||e.target!==tr)return;
    e.preventDefault();e.stopPropagation();
    openDetail(tr.getAttribute("data-ws-att"));
  },true);

  if(typeof wsAttPanel==="function"){
    wsAttPanel=function(){ return panelHTML("Chấm công hôm nay"); };
    window.wsAttPanel=wsAttPanel;
  }
  if(typeof hrAttendanceHTML==="function"){
    hrAttendanceHTML=function(){
      return panelHTML("Chấm công hôm nay");
    };
    window.hrAttendanceHTML=hrAttendanceHTML;
  }
  window.vitotWorkingAttendancePanel=panelHTML;
  window.vitotReloadWorkingAttendance=function(force){
    /* Delta thường giữ TTL 15s; sửa ca truyền force=true để
       bảng chấm công đổi ngay, không chờ hết TTL. */
    return loadWorking(force===true);
  };

  function applyLocal(p,nextIn,nextOut){
    p.in=nextIn||""; p.out=nextOut||"";
    state.attendanceToday=state.attendanceToday||{};
    var rec=state.attendanceToday[p.name]
      ||{mode:p.mode||"Offline",flag:p.flag||""};
    rec.in=nextIn||""; rec.out=nextOut||"";
    state.attendanceToday[p.name]=rec;
    var key=(p.dept==="giamdoc"?"admin":p.dept)+"|"+p.name;
    state.commonAttIn=state.commonAttIn||{};
    state.commonAttOut=state.commonAttOut||{};
    if(nextIn)state.commonAttIn[key]=nextIn;
    else delete state.commonAttIn[key];
    if(nextOut)state.commonAttOut[key]=nextOut;
    else delete state.commonAttOut[key];
    if(cache.rows){
      var oldRow=cache.rows.filter(function(r){
        return r.name===p.name&&(!r.dept||r.dept===p.dept);
      })[0]||{};
      cache.rows=cache.rows.filter(function(r){
        return !(r.name===p.name&&(!r.dept||r.dept===p.dept));
      });
      if(nextIn||nextOut)cache.rows.push(Object.assign({},oldRow,{
        name:p.name,dept:p.dept,role:p.role||oldRow.role||"",
        mode:oldRow.mode||p.mode||"Offline",in:nextIn,out:nextOut,
        status:nextIn&&nextOut?"completed":nextIn?"working":"missing_in"}));
      cache.at=Date.now();
    }
    if(authUser().name===p.name){
      state.attendanceIn=!!(nextIn&&!nextOut);
      state.checkedOut=!!(nextIn&&nextOut);
    }
  }
  function refreshAfterSave(){
    cache.at=0;
    loadWorking(true);
    if(window.vitotReloadData)window.vitotReloadData("attendance");
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")
      renderScreen({preserve:true});
  }
  function validHm(v){
    return !v||/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  }
  function openEdit(arg,preset){
    clearDetailModalClass();
    if(!canAdmin()){
      toast("err","Chỉ Admin mới sửa/xóa lượt chấm công được");
      return;
    }
    var p=findPerson(arg);
    if(!p){ toast("err","Không tìm thấy nhân viên này"); return; }
    var a=attendanceOf(p);
    var values=preset||{in:a.in||"",out:a.out||"",reason:""};
    var fields=[
      ["in","Giờ vào ca","time",values.in||"",""],
      ["out","Giờ ra ca","time",values.out||"",""],
      ["reason","Lý do sửa/xóa (cần nhập, ghi nhật ký)",
        "textarea",values.reason||"",
        "Ví dụ: nhân viên quên nhấn ra ca, quản lí xác nhận…",1]
    ];
    var deleteActs='<div class="row-actions" style="margin-top:10px">'
      +actBtn(["Xóa lượt vào","att-admin-delete-in",personKey(p),
        "danger-tinted","trash","text",a.in?"":"disabled"],true)
      +actBtn(["Xóa lượt ra","att-admin-delete-out",personKey(p),
        "danger-tinted","trash","text",a.out?"":"disabled"],true)
      +'</div>'
      +'<p class="report-note">Sửa giờ hoặc xóa lượt đều cần lý do '
      +'và xác nhận lần cuối. Nhật ký ghi người sửa, giờ cũ/mới '
      +'và lý do; nhân viên nhận thông báo.</p>';
    openModal("Sửa chấm công · "+p.name,
      deptLabelOf(p)+(p.role?" · "+p.role:"")
        +" · "+dateLabel(todayIso())+" · "+a.st.toLowerCase(),
      fields.map(fieldHTML).join("")+deleteActs,
      "Tiếp tục xác nhận",function(){
        var v=readForm(fields);
        if(!v){ toast("err","Chưa nhập lý do sửa chấm công"); return; }
        v.in=(v.in||"").trim(); v.out=(v.out||"").trim();
        v.reason=(v.reason||"").trim();
        if(!validHm(v.in)||!validHm(v.out)){
          toast("err","Giờ vào/ra chưa đúng dạng HH:MM"); return;
        }
        if(a.in&&!v.in){
          toast("err","Muốn bỏ giờ vào ca thì bấm Xóa lượt vào");
          return;
        }
        if(a.out&&!v.out){
          toast("err","Muốn bỏ giờ ra ca thì bấm Xóa lượt ra");
          return;
        }
        if(!v.in&&v.out){
          toast("err","Có giờ ra ca thì cần có giờ vào ca"); return;
        }
        if(v.in&&v.out&&v.out<=v.in){
          toast("err","Giờ ra ca cần sau giờ vào ca"); return;
        }
        if(v.in===(a.in||"")&&v.out===(a.out||"")){
          toast("err","Giờ vào/ra chưa thay đổi"); return;
        }
        pending={type:"edit",person:p,oldIn:a.in||"",
          oldOut:a.out||"",in:v.in,out:v.out,reason:v.reason};
        openConfirm();
      });
  }
  function openDelete(arg,action,reasonPreset){
    clearDetailModalClass();
    if(!canAdmin()){
      toast("err","Chỉ Admin mới sửa/xóa lượt chấm công được");
      return;
    }
    var p=findPerson(arg);
    if(!p){ toast("err","Không tìm thấy nhân viên này"); return; }
    var a=attendanceOf(p);
    var hm=action==="in"?a.in:a.out;
    if(!hm){
      toast("err","Không có lượt chấm "
        +(action==="in"?"vào":"ra")+" của "+p.name);
      return;
    }
    if(action==="in"&&a.out){
      toast("err","Đang có giờ ra ca "+a.out
        +" · xóa lượt ra trước hoặc sửa giờ vào bằng bút");
      return;
    }
    var reason=String(reasonPreset||"").trim();
    if(reason.length>=3){
      pending={type:"delete",person:p,action:action,hm:hm,
        oldIn:a.in||"",oldOut:a.out||"",reason:reason};
      openConfirm();
      return;
    }
    var fields=[["reason","Lý do xóa (cần nhập, ghi nhật ký)",
      "textarea","","Ví dụ: chấm nhầm, quản lí xác nhận…",1]];
    openModal("Xóa lượt chấm "+(action==="in"?"vào":"ra")
        +" · "+p.name,
      dateLabel(todayIso())+" · lượt "
        +(action==="in"?"vào":"ra")+" lúc "+hm,
      fields.map(fieldHTML).join(""),
      "Tiếp tục xác nhận",function(){
        var v=readForm(fields);
        if(!v){ toast("err","Chưa nhập lý do xóa lượt chấm"); return; }
        pending={type:"delete",person:p,action:action,hm:hm,
          oldIn:a.in||"",oldOut:a.out||"",
          reason:(v.reason||"").trim()};
        openConfirm();
      });
  }
  function openConfirm(){
    clearDetailModalClass();
    if(!pending)return;
    var p=pending.person;
    var isEdit=pending.type==="edit";
    var title=isEdit?"Xác nhận sửa chấm công · "+p.name
      :"Xác nhận xóa lượt chấm "
        +(pending.action==="in"?"vào":"ra")+" · "+p.name;
    var body='<div class="d-row"><span>Nhân viên</span><b>'
      +esc(p.name)+" · "+esc(deptLabelOf(p))+'</b></div>'
      +'<div class="d-row"><span>Ngày</span><b>'
      +esc(dateLabel(todayIso()))+'</b></div>'
      +'<div class="d-row"><span>Giờ hiện tại</span><b>vào '
      +esc(pending.oldIn||"—")+" · ra "
      +esc(pending.oldOut||"—")+'</b></div>'
      +(isEdit?'<div class="d-row"><span>Giờ sau sửa</span><b>vào '
        +esc(pending.in||"—")+" · ra "
        +esc(pending.out||"—")+'</b></div>'
        :'<div class="d-row"><span>Lượt sẽ xóa</span><b>'
          +(pending.action==="in"?"Vào ca":"Ra ca")+" "
          +esc(pending.hm)+'</b></div>')
      +'<div class="d-row"><span>Lý do</span><b>'
      +esc(pending.reason)+'</b></div>'
      +'<p class="report-note">Bấm xác nhận là lưu ngay vào hệ '
      +'thống, ghi nhật ký thao tác và báo cho nhân viên.</p>'
      +'<div class="row-actions" style="margin-top:10px">'
      +actBtn(["Quay lại sửa","att-admin-edit-back",personKey(p),
        "gray","chev-left"],true)+'</div>';
    openModal(title,"Kiểm tra kỹ trước khi lưu",body,
      isEdit?"Xác nhận lưu":"Xác nhận xóa",function(){
        var ok=document.getElementById("modalOk");
        if(ok&&ok.disabled)return;
        if(ok){ ok.disabled=true; ok.textContent="Đang lưu…"; }
        var job=isEdit
          ?window.vitotApiFetch("/api/legacy/att/admin/edit-punch",{
              name:p.name,date:todayIso(),in:pending.in,
              out:pending.out,reason:pending.reason,confirm:true})
          :window.vitotApiFetch("/api/legacy/att/admin/delete-punch",{
              name:p.name,date:todayIso(),action:pending.action,
              reason:pending.reason,confirm:true});
        job.then(function(j){
          var rec=(j&&j.record)||{};
          var nextIn=rec.in!=null?rec.in:
            (pending.type==="delete"&&pending.action==="in"
              ?"":pending.oldIn);
          var nextOut=rec.out!=null?rec.out:
            (pending.type==="delete"&&pending.action==="out"
              ?"":pending.oldOut);
          applyLocal(p,nextIn,nextOut);
          var doneTitle=isEdit
            ?"Đã sửa chấm công "+p.name+" · vào "
              +(nextIn||"—")+" · ra "+(nextOut||"—")
              +" · đã ghi nhật ký"
            :"Đã xóa lượt chấm "
              +(pending.action==="in"?"vào":"ra")+" của "
              +p.name+" · đã ghi nhật ký";
          pending=null;
          closeModal();
          toast("ok",doneTitle);
          refreshAfterSave();
        }).catch(function(e){
          if(ok){ ok.disabled=false;
            ok.textContent=isEdit?"Xác nhận lưu":"Xác nhận xóa"; }
          toast("err","Chưa lưu được: "+((e&&e.message)||e));
        });
      });
  }

  if(typeof handleAct==="function"){
    var origHandleAct=handleAct;
    handleAct=function(kind,arg,label,el){
      if(kind==="att-admin-edit"||kind==="hr-att-edit"){
        openEdit(arg); return;
      }
      if(kind==="att-admin-delete-in"
          ||kind==="att-admin-delete-out"){
        var reasonEl=document.getElementById("f_reason");
        openDelete(arg,kind==="att-admin-delete-in"?"in":"out",
          reasonEl?reasonEl.value:"");
        return;
      }
      if(kind==="att-del-in"||kind==="att-del-out"){
        openDelete(arg,kind==="att-del-in"?"in":"out","");
        return;
      }
      if(kind==="att-admin-edit-back"){
        if(pending&&pending.type==="edit"){
          openEdit(arg,{in:pending.in,out:pending.out,
            reason:pending.reason});
        }else if(pending&&pending.type==="delete"){
          openEdit(arg,{in:pending.oldIn,out:pending.oldOut,
            reason:pending.reason});
        }else openEdit(arg);
        return;
      }
      return origHandleAct(kind,arg,label,el);
    };
    window.handleAct=handleAct;
  }

  /* Bảng đang mở thì làm mới nhẹ 20 giây để người vừa vào/ra ca
     cập nhật tại chỗ; đã ra ca vẫn giữ tới hết ngày. Không gọi
     khi tab ẩn hoặc đang mở hộp sửa. */
  var lastWorkingPoll=0;
  setInterval(function(){
    if(document.hidden||!canSeeTeam())return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    if(!document.querySelector("[data-vt-working-att]"))return;
    if(document.querySelector("#scrim.on"))return;
    /* Realtime scope attendance đang nối: vào/ra ca tự về qua
       delta (vitotReloadWorkingAttendance), poll giãn 20s ->
       60s. Đứt realtime thì tick 20s kế tiếp poll như cũ. */
    var rt=typeof window.vitotRealtimeConnected==="function"
      &&window.vitotRealtimeConnected("attendance");
    if(rt&&Date.now()-lastWorkingPoll<60000)return;
    lastWorkingPoll=Date.now();
    loadWorking(true);
  },20000);
  /* v106: không kéo working-now lúc đăng nhập; bảng chấm công
     vẽ ra tự gọi loadWorking (workingRows), poll chỉ khi bảng hiện. */
})();
