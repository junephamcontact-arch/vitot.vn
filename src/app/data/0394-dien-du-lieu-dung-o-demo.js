"use strict";
/* ============================================================
   CHỨC NĂNG THẬT TRÊN NỀN DEMO 01-admin.html (v26)
   - Dữ liệu thật đổ vào đúng state demo: bảng/form/KPI demo
     tự vẽ đúng cột, lọc, tìm, phân trang như chuẩn 22:23.
   - Không chèn panel/bảng/thẻ mới, không đổi giao diện demo.
   - Nút/modal/form demo chạy logic gốc rồi lưu bền server
     (/api/workflow record-upsert + nhật ký), tải lại còn nguyên.
   - Chỉ lấy dữ liệu khi đăng nhập/mở bộ phận, đệm 15 phút.
   ============================================================ */
(function(){
  try{ if(typeof DEPTS!=="undefined"&&DEPTS.ketoan&&!DEPTS["ketoan-th"])
    DEPTS["ketoan-th"]=Object.assign({},DEPTS.ketoan,
      {name:"Kế toán tổng hợp",role:"Kế toán tổng hợp"}); }catch(e){}

  var TTL=15*60*1000, loadedDept="", loadedAt=0, loading=false;
  var datasets={}, workflow=null, saveTimer=null, applying=false;
  function norm(s){return String(s||"").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")
    .replace(/[^a-z0-9]+/g," ").trim();}
  function rows(key){var d=datasets[key];
    return d&&Array.isArray(d.rows)?d.rows:[];}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function todayIso(){var d=new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
      +"-"+String(d.getDate()).padStart(2,"0");}
  function dmy(iso){var m=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m?m[3]+"/"+m[2]+"/"+m[1]:String(iso||"—");}
  function hm(v){var m=String(v||"").match(/(\d{1,2}):(\d{2})/);
    return m?String(m[1]).padStart(2,"0")+":"+m[2]:"";}
  function deptKey(v){
    var t=norm(v);
    if(!t)return "";
    if(/giam doc/.test(t))return "giamdoc";
    if(/hcns|nhan su/.test(t))return "hcns";
    if(/ke toan tong hop/.test(t))return "ketoan-th";
    if(/ke toan/.test(t))return "ketoan";
    if(/thu ngan/.test(t))return "thungan";
    if(/van don/.test(t))return "vandon";
    if(/quan tri/.test(t))return "quantri";
    if(/mkt|ads|marketing/.test(t))return "mkt";
    if(/shopee/.test(t))return "shopee";
    if(/ship|giao hang/.test(t))return "ship";
    if(/kho/.test(t))return "kho";
    if(/sale|ban hang|cskh/.test(t))return "sale";
    if(/admin/.test(t))return "admin";
    return String(v||"").trim();
  }
  function deptLabel(k){
    return {admin:"Admin",giamdoc:"Giám đốc",sale:"Sale",kho:"Kho",
      vandon:"Vận đơn",ship:"Ship",thungan:"Thu ngân",ketoan:"Kế toán",
      "ketoan-th":"Kế toán tổng hợp",hcns:"HCNS",quantri:"Quản trị & Tối ưu",
      mkt:"MKT Ads",shopee:"Shopee"}[k]||k||"Chưa rõ bộ phận";
  }

  /* ---------- Đổ dataset vào đúng state demo ---------- */
  function applyPeople(){
    var people=rows("hr.people").filter(function(r){return r.name;});
    if(!people.length)return;
    state.staffList=people.map(function(r){
      return {name:r.name,role:r.role||deptLabel(deptKey(r.dept)),
        dept:deptKey(r.dept)};
    });
    var att={}; rows("hr.attendance").forEach(function(r){
      if(String(r.date||"").slice(0,10)===todayIso())att[r.name]=r;
    });
    state.ktRoster=people.map(function(r){
      var a=att[r.name]||{};
      return {id:r.id||"",name:r.name,dept:deptKey(r.dept),
        role:r.role||deptLabel(deptKey(r.dept)),
        pin:r.pinStatus||"Chưa đặt",key:r.keyStatus||"Chưa cài",
        mode:r.form||r.workForm||a.status||"",in:hm(a.checkIn),
        out:hm(a.checkOut),flag:"",
        contractEnd:r.contractEnd?dmy(r.contractEnd):"—",
        contractType:r.contractType||"",doc:r.doc||"Chưa rõ hồ sơ",
        phone:r.phone||"",dob:r.dob||"",address:r.address||"",
        gmail:r.gmail||"",startDate:r.startDate||r.joined||"",
        workTime:r.workTime||"",baseSalary:num(r.baseSalary),
        status:r.status||""};
    });
    function names(dept){return people.filter(function(r){
      return deptKey(r.dept)===dept;}).map(function(r){return r.name;});}
    try{ SALE9.splice.apply(SALE9,[0,SALE9.length].concat(names("sale"))); }catch(e){}
    try{ SHIP5.splice.apply(SHIP5,[0,SHIP5.length].concat(names("ship"))); }catch(e){}
    try{ KHO_STAFF.splice.apply(KHO_STAFF,
      [0,KHO_STAFF.length].concat(names("kho"))); }catch(e){}
    state.workForms={};
    people.forEach(function(r){
      if(r.form||r.workForm)state.workForms[r.name]=r.form||r.workForm;
    });
    var old={}; (state.salePeople||[]).forEach(function(p){old[p.name]=p;});
    state.salePeople=people.filter(function(r){
      return deptKey(r.dept)==="sale";
    }).map(function(r){
      var p=old[r.name]||{};
      return {name:r.name,workHours:r.workTime||p.workHours||"",
        mode:r.form||r.workForm||p.mode||"",
        today:p.today||{orders:0,lead:0,newOrders:0,rev:0,
          reported:false,reportTime:"",note:"",edited:""},
        month:p.month||{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
          ordersTarget:0,profit:0,profitTarget:0},
        attitude:p.attitude||[0,0,0,0],attitudeBy:p.attitudeBy||"",
        errors:p.errors||[],review:p.review||null};
    });
  }
  function applyAttendance(){
    var list=rows("hr.attendance");
    if(!list.length&&!(workflow&&workflow.attendance&&workflow.attendance.length))return;
    var today=todayIso();
    var y=new Date(); y.setDate(y.getDate()-1);
    var yIso=y.getFullYear()+"-"+String(y.getMonth()+1).padStart(2,"0")
      +"-"+String(y.getDate()).padStart(2,"0");
    state.attendanceToday={}; state.attendancePrev={};
    list.forEach(function(r){
      var d=String(r.date||"").slice(0,10);
      var rec={mode:r.status||"",in:hm(r.checkIn),out:hm(r.checkOut),flag:""};
      if(d===today)state.attendanceToday[r.name]=rec;
      if(d===yIso)state.attendancePrev[r.name]=rec;
    });
    if(workflow&&Array.isArray(workflow.attendance)){
      workflow.attendance.forEach(function(a){
        var d=String(a.at||"").slice(0,10);
        if(d!==today)return;
        var rec=state.attendanceToday[a.name]
          ||{mode:deptLabel(a.dept),in:"",out:"",flag:""};
        if(a.type==="in")rec.in=hm(a.at); else rec.out=hm(a.at);
        state.attendanceToday[a.name]=rec;
      });
    }
    var me=(window.VITOT_AUTH_USER||{}).name||"";
    state.myAttendanceHistory=list.filter(function(r){return r.name===me;})
      .slice(0,31).map(function(r){
        var i=hm(r.checkIn),o=hm(r.checkOut),hours="—";
        if(i&&o){
          var mins=(Number(o.slice(0,2))*60+Number(o.slice(3)))
            -(Number(i.slice(0,2))*60+Number(i.slice(3)));
          if(mins>0)hours=Math.floor(mins/60)+" giờ "
            +String(mins%60).padStart(2,"0")+" phút";
        }
        return {day:dmy(r.date),mode:r.status||"",in:i,out:o,
          hours:hours,badge:i&&o?"Đủ giờ":"Thiếu chấm công"};
      });
    var mine=state.attendanceToday[me];
    state.attendanceIn=!!(mine&&mine.in&&!mine.out);
    state.checkedOut=!!(mine&&mine.out);
  }
  function applySchedule(){
    var list=rows("hr.schedule");
    if(!list.length)return;
    state.wsCalModes={}; state.calModes={}; state.calRegistered={};
    list.forEach(function(r){
      var mode=/online/i.test(r.form||r.mode||"")?"online"
        :/part/i.test(r.form||r.mode||"")?"parttime"
        :/nghi|off/i.test(r.form||r.mode||"")?"off":"cty";
      var key=deptKey(r.dept)+"|"+r.name+"|"+String(r.date||"").slice(0,10);
      state.wsCalModes[key]=mode;
      state.calModes[r.name+"|"+String(r.date||"").slice(0,10)]=mode;
      state.calRegistered[key]=true;
      if(r.workTime){
        state.shiftTimes=state.shiftTimes||{};
        state.shiftTimes[r.name+"|"+String(r.date||"").slice(0,10)]=r.workTime;
      }
    });
    var now=new Date(), dow=(now.getDay()+6)%7;
    var mon=new Date(now); mon.setDate(now.getDate()-dow);
    state.scheduleWeek={};
    list.forEach(function(r){
      var d=new Date(String(r.date||"").slice(0,10)+"T00:00:00");
      var idx=Math.round((d-mon)/86400000);
      if(idx<0||idx>6)return;
      if(!state.scheduleWeek[r.name])
        state.scheduleWeek[r.name]=["off","off","off","off","off","off","off"];
      state.scheduleWeek[r.name][idx]=/online/i.test(r.form||r.mode||"")?"online"
        :/part/i.test(r.form||r.mode||"")?"parttime"
        :/nghi|off/i.test(r.form||r.mode||"")?"off":"cty";
    });
  }
  function applyLeaveContractsPayroll(){
    var leave=rows("hr.leave");
    if(leave.length){
      state.ktLeave=leave.map(function(r){
        return {id:r.id||"",name:r.name||"",dept:deptKey(r.dept),
          from:dmy(r.from),to:dmy(r.to),days:num(r.days),
          reason:r.reason||"",st:r.st||"Chờ duyệt",by:r.by||r.decidedBy||""};
      });
      state.donTu=state.ktLeave.slice();
    }
    var contracts=rows("hr.contracts");
    if(contracts.length&&Array.isArray(state.ktRoster)){
      contracts.forEach(function(c){
        var p=state.ktRoster.filter(function(x){return x.name===c.name;})[0];
        if(!p)return;
        if(c.endDate||c.contractEnd)p.contractEnd=dmy(c.endDate||c.contractEnd);
        if(c.contractType||c.type)p.contractType=c.contractType||c.type;
        if(c.doc)p.doc=c.doc;
        if(num(c.baseSalary))p.baseSalary=num(c.baseSalary);
      });
    }
    var payroll=rows("hr.payroll");
    if(payroll.length){
      state.ktSalary=payroll.map(function(r,i){
        var base=num(r.base||r.baseSalary),bonus=num(r.kpi||r.bonus),
          fine=num(r.fine);
        return {id:r.id||("l"+(i+1)),name:r.name||"",dept:deptKey(r.dept),
          role:r.role||"",period:r.period||"",base:base,bonus:bonus,
          fine:fine,days:num(r.days),hours:num(r.hours),ot:num(r.ot),
          leave:num(r.leave),missing:num(r.missing),lunchH:num(r.lunchH),
          mgr:num(r.mgr),allow:num(r.allow),advance:num(r.advance),
          bhxh:num(r.bhxh),
          total:r.total==null?base+bonus-fine:num(r.total),
          st:r.status||r.state||"Chưa chi",
          tone:/da chi|đã chi/i.test(r.status||"")?"green":"amber",
          locked:!!r.locked};
      });
      var locked=payroll.filter(function(r){return r.locked;})[0];
      if(locked&&state.ktPayroll){
        state.ktPayroll.locked=true;
        state.ktPayroll.lockedAt=locked.period||"";
      }
    }
  }
  function applyNotifications(){
    var notifs=rows("hr.notifications");
    if(notifs.length){
      var mapped=notifs.map(function(r){
        return {type:"he-thong",t:r.content||"",s:[r.sender,r.at]
          .filter(Boolean).join(" · "),unread:!r.read};
      });
      state.adminNotifs=mapped;
      state.deptNotifs=state.deptNotifs||{};
      state.deptNotifs[state.dept]=mapped;
      state.notifUnread=mapped.filter(function(x){return x.unread;}).length;
    }
    var reminders=rows("hr.reminders");
    if(reminders.length)state.reminders=reminders.map(function(r){
      return {title:r.title||"",due:r.due||"",who:r.assignee||"",
        done:!!r.done};
    });
  }
  function applyPos(){
    var pos=datasets["pos.today"], shopee=datasets["pos.shopee"];
    var d=pos&&!pos.missing?pos:(shopee&&!shopee.missing?shopee:null);
    if(!d)return;
    var by=d.byStatus||{};
    function st(){var t=0;for(var i=0;i<arguments.length;i++)
      t+=num(by[arguments[i]]);return t;}
    try{
      SNAP.label="Dữ liệu thật · hôm nay";
      SNAP.rev=num(d.revenue); SNAP.revOrders=num(d.orders);
      SNAP.created=num(d.orders); SNAP.codToday=num(d.cod);
      SNAP.prepaid=num(d.prepaid);
      SNAP.moi=st("0","MỚI","Mới"); SNAP.xacNhan=st("1","ĐÃ XÁC NHẬN");
      SNAP.dangDong=st("8","ĐANG ĐÓNG HÀNG");
      SNAP.choChuyen=st("9","CHỜ CHUYỂN HÀNG");
      SNAP.daGui=st("2","ĐÃ GỬI HÀNG");
      SNAP.collectedOrders=st("16","ĐÃ THU TIỀN");
      SNAP.codUnpaidToday=Math.max(0,num(d.cod));
      SNAP.codUnpaidTodayN=num(d.orders);
    }catch(e){}
    if(shopee&&!shopee.missing){
      state.spOrders=(shopee.shops||[]).map(function(s,i){
        return {id:s.id||("sp"+i),code:s.name||"VITOT SHOPEE",
          shop:s.name||"Shopee",orders:num(s.orders),
          rev:num(s.revenue),cod:num(s.cod),prepaid:num(s.prepaid),
          st:s.ok===false?"Lỗi kết nối":"Đang đồng bộ",
          tone:s.ok===false?"red":"green"};
      });
    }
  }
  function applyWorkflow(){
    if(!workflow)return;
    var stageMap={"MỚI":"moi","ĐÃ XÁC NHẬN":"xac-nhan",
      "ĐANG ĐÓNG HÀNG":"dong","CHỜ CHUYỂN HÀNG":"cho",
      "ĐÃ GỬI HÀNG":"sent","ĐÃ NHẬN":"done","ĐÃ THU TIỀN":"done",
      "ĐÃ HỦY":"cancel","HOÀN":"return"};
    if(Array.isArray(workflow.orders)&&workflow.orders.length){
      state.orders=workflow.orders.map(function(o){
        return {code:o.id,cust:o.customer||"",phone:o.phone||"",
          addr:o.address||"",note:o.note||"",items:o.items?[[o.items,"x1"]]:[],
          total:num(o.cod),cod:num(o.cod),stage:stageMap[o.state]||"moi",
          state:o.state,ship:o.ship||"",sale:o.createdBy||"",
          createdAt:o.createdAt||"",history:o.history||[]};
      });
    }
    if(Array.isArray(workflow.weigh)&&workflow.weigh.length){
      state.weighTickets=workflow.weigh.map(function(t){
        var done=t.state==="ĐÃ CÂN";
        return {id:t.id,sale:t.createdBy||"",
          created:hm(t.createdAt),createdMin:0,wait:"",
          status:done?"Đã cân xong":"Chờ cân",prod:t.items||"",
          kg:t.kg==null?"":String(t.kg).replace(".",","),
          khoBy:t.weighedBy||"",
          lines:[{prod:t.items||"",note:t.note||"",
            st:done?"da-can":"cho",
            kg:t.kg==null?"":String(t.kg).replace(".",","),
            khoBy:t.weighedBy||"",photo:"",order:"",recall:0,takenBy:""}]};
      });
      state.saleTickets=state.weighTickets.map(function(t){
        return {id:t.id,prod:t.prod,status:t.status,khoBy:t.khoBy,
          lines:t.lines.map(function(l){
            return [l.prod,l.st==="da-can"?"Đã cân "+l.kg+" kg":"Chưa cân"];
          })};
      });
    }
    if(Array.isArray(workflow.proposals)&&workflow.proposals.length){
      state.proposals=workflow.proposals.map(function(p){
        return {id:p.id,title:p.title||"",detail:p.detail||"",
          status:p.state==="CHỜ DUYỆT"?"Chờ duyệt":p.state,
          by:p.createdBy||"",dept:p.dept||"",time:hm(p.createdAt)};
      });
    }
    if(Array.isArray(workflow.actions)&&workflow.actions.length){
      state.activityLog=workflow.actions.map(function(a){
        return {actor:a.actor||"",dept:deptLabel(a.dept),
          action:a.label||a.kind||"",detail:a.detail||"",
          time:hm(a.at)+" "+dmy(String(a.at||"").slice(0,10)),
          badge:[deptLabel(a.dept),"blue"]};
      });
    }
    if(Array.isArray(workflow.schedule)&&workflow.schedule.length
        &&!rows("hr.schedule").length){
      datasets["hr.schedule"]={rows:workflow.schedule.map(function(r){
        return {name:r.name,dept:r.dept,date:r.date,shift:r.shift,
          form:r.form,mode:r.form};
      })};
      applySchedule();
    }
  }
  function applySnapshots(){
    if(!workflow||!Array.isArray(workflow.records))return;
    workflow.records.forEach(function(rec){
      if(rec.collection!=="state"||!rec.payload||!rec.payload.state)return;
      var saved=rec.payload.state;
      Object.keys(saved).forEach(function(k){
        if(["dept","screen","mobile","navOpen"].indexOf(k)>=0)return;
        state[k]=saved[k];
      });
    });
  }
  function applyAll(){
    applying=true;
    try{
      var me=window.VITOT_AUTH_USER||{};
      if(me.name){
        if(state.dept==="sale")MY_SALE=me.name;
        if(state.dept==="ship")MY_SHIP=me.name;
        if(state.dept==="kho")MY_KHO=me.name;
        if(state.dept==="admin")MY_ADMIN=me.name;
      }
    }catch(e){}
    try{
      applyPeople(); applyAttendance(); applySchedule();
      applyLeaveContractsPayroll(); applyNotifications();
      applyPos(); applyWorkflow(); applySnapshots();
      try{
        var me2=window.VITOT_AUTH_USER||{};
        if(state.dept==="sale"&&me2.name
           &&!(state.salePeople||[]).some(function(x){return x.name===me2.name;})){
          state.salePeople=(state.salePeople||[]).concat([{name:me2.name,
            workHours:"",mode:"",
            today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,
              reportTime:"",note:"",edited:""},
            month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
              ordersTarget:0,profit:0,profitTarget:0},
            attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null}]);
        }
        if(datasets["pos.shopee"]&&!datasets["pos.shopee"].missing
           &&state.spRecon&&state.spRecon[0]&&state.spRecon[0].id==="ds0"){
          state.spRecon[0].rev=num(datasets["pos.shopee"].revenue);
          state.spRecon[0].day=dmy(todayIso());
          state.spRecon[0].st="Chưa đối soát tiền sàn";
        }
      }catch(e){}
      window.VITOT_DATA_CONNECTED=Object.keys(datasets).some(function(k){
        var d=datasets[k]; return d&&!d.missing;
      })||!!workflow;
    }finally{applying=false;}
  }

  /* ---------- KPI + bảng demo: lọc/tìm/phân trang ---------- */
  var KPI_RULES=[
    [/doanh thu/,function(){var d=datasets["pos.today"]||datasets["pos.shopee"];
      return d&&!d.missing?num(d.revenue):null;}],
    [/tong don|so don|don hang/,function(){var d=datasets["pos.today"];
      return d&&!d.missing?num(d.orders):null;}],
    [/don moi/,function(){return typeof SNAP!=="undefined"?SNAP.moi:null;}],
    [/cho kho|dang dong|cho dong/,function(){
      return typeof SNAP!=="undefined"?SNAP.dangDong+SNAP.xacNhan:null;}],
    [/cho chuyen/,function(){return typeof SNAP!=="undefined"?SNAP.choChuyen:null;}],
    [/da gui|dang giao/,function(){return typeof SNAP!=="undefined"?SNAP.daGui:null;}],
    [/cod/,function(){var d=datasets["pos.today"];
      return d&&!d.missing?num(d.cod):null;}],
    [/nhan su|nhan vien|tong nguoi/,function(){
      var r=rows("hr.people");return r.length?r.length:null;}],
    [/cham cong|di lam|dang lam/,function(){
      var n=Object.keys(state.attendanceToday||{}).length;
      return n||null;}],
    [/cho can|phieu can/,function(){
      return workflow&&workflow.summary?workflow.summary.weighWaiting:null;}],
    [/cho duyet|de xuat/,function(){
      return workflow&&workflow.summary?workflow.summary.proposalsWaiting:null;}]
  ];
  function fillKpis(){
    document.querySelectorAll(".kpi").forEach(function(card){
      var lbl=card.querySelector(".lbl"),numEl=card.querySelector(".num");
      if(!lbl||!numEl)return;
      var t=norm(lbl.textContent);
      for(var i=0;i<KPI_RULES.length;i++){
        if(KPI_RULES[i][0].test(t)){
          var v=KPI_RULES[i][1]();
          if(v!=null&&isFinite(v))numEl.textContent=Number(v).toLocaleString("vi-VN");
          break;
        }
      }
    });
    document.querySelectorAll(".src-tag").forEach(function(el){
      el.textContent=window.VITOT_DATA_CONNECTED
        ?"Dữ liệu thật":"Chưa kết nối dữ liệu";
    });
  }
  function enhanceTables(){
    document.querySelectorAll("#content table").forEach(function(table){
      var tbody=table.querySelector("tbody");
      if(!tbody||!tbody.children.length)return;
      Array.prototype.forEach.call(tbody.children,function(tr){
        if(!tr.getAttribute("data-search"))
          tr.setAttribute("data-search",tr.textContent.replace(/\s+/g," ").trim());
        if(!tr.getAttribute("data-cat"))tr.setAttribute("data-cat","all");
      });
      var box=table.closest("[data-paged]");
      if(!box){
        box=table.parentElement;
        if(box&&box.querySelectorAll("table").length===1){
          box.setAttribute("data-paged","");
          box.setAttribute("data-paged-unit","dòng");
          if(!box.getAttribute("data-filter"))
            box.setAttribute("data-filter","all");
        }
      }
    });
    try{ if(typeof initPagedLists==="function")initPagedLists(); }catch(e){}
    try{ if(typeof applyPaged==="function")
      document.querySelectorAll("#content [data-paged]").forEach(applyPaged);
    }catch(e){}
  }
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    var out=origRenderScreen(opts);
    fillKpis(); enhanceTables();
    return out;
  };
  window.renderScreen=renderScreen;

  /* ---------- Lưu thật mọi nút/form demo ---------- */
  var SNAP_KEYS=["orders","weighTickets","saleTickets","stockIn","stockOut",
    "khoChecks","khoProcess","khoSuggests","inventory","salePeople",
    "myReports","attendanceToday","attendancePrev","myAttendanceHistory",
    "scheduleWeek","calModes","wsCalModes","calRegistered","shiftTimes",
    "workForms","otList","staffList","ktRoster","ktLeave","ktSalary",
    "ktPayroll","ktPayCfg","donTu","proposals","reminders","adminNotifs",
    "deptNotifs","activityLog","tnTien","tnDoiSoat","tnPhiQuay","tnCa",
    "ktCod","ktCashier","ktDaily","ktShipPay","recon","spOrders",
    "spReturns","spRecon","spBatches","mktCampaigns","mktLeads",
    "mktChannels","mktDaily","qtIssues","qtImprovements","qtBottlenecks",
    "promos","kpiPlan","settings","khoSettings","departments","navLabels",
    "codPaid","shipSeq","shipProofBills","attendanceIn","checkedOut",
    "notifUnread"];
  function clean(v,depth){
    if(depth>8)return null;
    if(Array.isArray(v))return v.slice(0,500).map(function(x){
      return clean(x,depth+1);});
    if(v&&typeof v==="object"){
      var out={};
      Object.keys(v).slice(0,300).forEach(function(k){
        if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key/i.test(k)
           &&!/status/i.test(k))return;
        out[k]=clean(v[k],depth+1);
      });
      return out;
    }
    if(typeof v==="string")
      return v.indexOf("data:image/")===0?"":v.slice(0,4000);
    return v;
  }
  function snapshotState(){
    var out={};
    SNAP_KEYS.forEach(function(k){
      if(state[k]!==undefined)out[k]=clean(state[k],0);
    });
    return out;
  }
  function persist(kind,label,fields){
    if(applying||!document.body.classList.contains("authed"))return;
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function(){
      var body={action:"record-upsert",collection:"state",
        screen:state.screen,kind:String(kind||"").slice(0,80),
        label:String(label||kind||"Lưu dữ liệu").slice(0,200),
        fields:clean(fields||{},0),
        payload:{state:snapshotState()}};
      window.vitotApiFetch("/api/workflow",body).then(function(j){
        if(j&&j.records)workflow=j;
      }).catch(function(e){
        if(typeof toast==="function")
          toast("err","Chưa lưu được: "+(e.message||e));
      });
    },250);
  }
  var UI_KINDS={go:1,"ws-cal-nav":1,"ws-week-step":1,"kpi-period-step":1,
    "rev3-step":1,"rev3-mode":1,"report-date-step":1,"report-date-today":1,
    "partner-date-today":1,"partner-date-open":1,"att-date":1,
    "hr-contract-filter":1,"kt-week-dept":1,"ws-dept":1,"pay-dept":1,
    "data-period":1,"lk-toggle":1,"ops-toggle":1,"kpi-cal-year":1,
    "scroll-work":1,"ship-refresh":1,"ship-items":1};
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    var out=origHandleAct(kind,arg,label,el);
    if(!UI_KINDS[kind]&&kind!=="form:pin")
      persist(kind,label||kind,{arg:String(arg||"").slice(0,200)});
    return out;
  };
  window.handleAct=handleAct;
  var origOpenModal=openModal;
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    var wrapped=onOk?function(){
      var fields={};
      document.querySelectorAll("#modalBody [data-field]").forEach(function(w){
        var key=w.getAttribute("data-field");
        var input=w.querySelector("input,select,textarea");
        if(input&&!/pin|password/i.test(key))fields[key]=input.value;
      });
      var out=onOk();
      if(!/PIN/i.test(String(title||"")))
        persist("form:"+String(title||"").slice(0,60),
          okLabel||title,fields);
      return out;
    }:null;
    return origOpenModal(title,sub,bodyHTML,okLabel,wrapped);
  };
  window.openModal=openModal;
  document.addEventListener("change",function(e){
    var el=e.target;
    if(!el||!el.closest||!el.closest("#content"))return;
    if(el.matches("[data-list-search],[data-page-size],.fchip,select[data-filter]"))
      return;
    persist("change:"+(el.id||el.name||el.type||"field"),
      "Lưu thay đổi trên màn",{value:String(el.value||"").slice(0,500)});
  });

  /* ---------- Nạp dữ liệu theo bộ phận ---------- */
  function keysForDept(){
    var reg=(window.VITOT_SCREENS||{})[state.dept]||{};
    var keys=(reg.dataKeys||[]).slice();
    ["hr.attendance","hr.schedule","hr.notifications","hr.reminders",
     "hr.errors"].forEach(function(k){
      if(keys.indexOf(k)<0)keys.push(k);
    });
    if(["admin","giamdoc","hcns","quantri"].indexOf(state.dept)>=0){
      ["hr.people","hr.leave","hr.contracts","hr.payroll"].forEach(function(k){
        if(keys.indexOf(k)<0)keys.push(k);
      });
    }
    return keys;
  }
  function load(force){
    if(loading)return;
    if(!force&&loadedDept===state.dept&&Date.now()-loadedAt<TTL){
      fillKpis(); enhanceTables(); return;
    }
    loading=true;
    var keys=keysForDept();
    Promise.all([
      window.vitotApiFetch("/api/data?keys="+encodeURIComponent(keys.join(",")))
        .catch(function(){return {datasets:{}};}),
      window.vitotApiFetch("/api/workflow")
        .catch(function(){return null;})
    ]).then(function(res){
      datasets=(res[0]&&res[0].datasets)||{};
      workflow=res[1];
      loadedDept=state.dept; loadedAt=Date.now(); loading=false;
      applyAll();
      if(typeof renderNav==="function")renderNav();
      renderScreen({preserve:true});
    }).catch(function(){
      loading=false; fillKpis(); enhanceTables();
    });
  }
  window.vitotFillScreenData=function(){load(false);};
  window.vitotReloadData=function(){load(true);};
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){load(false);});
  var obs=new MutationObserver(function(){
    if(document.body.classList.contains("authed")
       &&loadedDept!==state.dept)load(false);
  });
  function start(){
    var c=document.getElementById("content");
    if(c)obs.observe(c,{childList:true,subtree:false});
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",start);
  else start();
})();
