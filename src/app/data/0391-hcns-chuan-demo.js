"use strict";
/* ============================================================
   HCNS CHUẨN DEMO v20 (v1.191226.20)
   Màn hcns tong-quan/nhan-su/cham-cong/lich/nghi-phep/
   hop-dong/luong + admin nghi-phep/hop-dong/luong/ca-chuan:
   dữ liệu thật /api/data khóa hr.people/hr.attendance/
   hr.leave/hr.contracts/hr.payroll/hr.schedule + /api/workflow
   đổ đúng bảng/cột demo (0356 lương 13 cột, 0359 nhân sự/
   hợp đồng/nghỉ phép/chấm công, lịch tuần, hình thức mặc
   định Sale). Không panel thô chuỗi/dữ liệu: lớp này thay
   thân màn, gỡ panel workflow/detail của 0388/0389 trên các
   màn này. Thiếu dữ liệu: bảng trống đúng cột + nút nhập.
   Ghi server qua workflow actions staff-upsert/
   contract-upsert/payroll-upsert/payroll-close/
   default-mode-set/leave-decide (+leave-create sẵn có).
   Shape kỳ vọng ghi ở cuối file (window.VITOT_HR_SHAPE).
   ============================================================ */
(function(){
  var KEYS="hr.people,hr.attendance,hr.leave,hr.contracts,hr.payroll,hr.schedule";
  var SCREENS={
    "hcns:tong-quan-nhan-su":"tong-quan","hcns:nhan-su":"nhan-su",
    "hcns:cham-cong":"cham-cong","hcns:lich-lam-viec":"lich",
    "hcns:nghi-phep":"nghi-phep","hcns:hop-dong":"hop-dong",
    "hcns:luong":"luong",
    "admin:nhan-su":"nhan-su","admin:tong-quan-nhan-su":"tong-quan",
    "admin:nghi-phep":"nghi-phep","admin:hop-dong":"hop-dong",
    "admin:luong":"luong","admin:ca-chuan":"ca-chuan",
    "giamdoc:nhan-su":"nhan-su","giamdoc:tong-quan-nhan-su":"tong-quan",
    "giamdoc:nghi-phep":"nghi-phep","giamdoc:hop-dong":"hop-dong",
    "giamdoc:luong":"luong","giamdoc:ca-chuan":"ca-chuan"};
  var DOC_ITEMS=["Bản sao CCCD","Giấy khám sức khỏe","Sơ yếu lí lịch","Ảnh thẻ"];
  var CONTRACT_TYPES=["Xác định thời hạn","Không xác định thời hạn",
    "Thử việc","Cộng tác viên / Parttime","Chưa có hợp đồng"];
  var MODES=["Offline","Online","Parttime","Nghỉ","Đối tác"];
  var cache=null,cacheAt=0,seq=0,rendering=false,mutTimer=null;
  var ui={q:"",filter:"all",open:"",weekOff:0,dept:"all"};
  var lastKey="";

  function key(){return state.dept+":"+state.screen;}
  function kind(){return SCREENS[key()]||"";}
  function e(s){return esc(String(s==null?"":s));}
  function fmt(n){return Number(n||0).toLocaleString("vi-VN");}
  function money(n){return fmt(Math.round(Number(n||0)))+"đ";}
  function dec(v){var s=String(Math.round(Number(v||0)*10)/10).replace(".",",");
    return s.indexOf(",")<0?s+",0":s;}
  function norm(s){return String(s||"").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");}
  function num(v){if(v==null||v==="")return 0;
    if(typeof v==="number")return v;
    var n=Number(String(v).replace(/[^\d.,-]/g,"").replace(/\.(?=\d{3}\b)/g,"").replace(",","."));
    return isNaN(n)?0:n;}
  function pick(r,names){if(!r)return "";
    var ks=Object.keys(r);
    for(var i=0;i<names.length;i++){
      for(var j=0;j<ks.length;j++){
        if(ks[j].toLowerCase()===names[i].toLowerCase()
          &&r[ks[j]]!=null&&String(r[ks[j]]).trim()!=="")return r[ks[j]];
      }
    }return "";}
  function rowsOf(ds,k){var v=ds&&ds[k];
    if(!v)return[]; if(Array.isArray(v))return v;
    return v.rows||v.items||v.data||[];}
  function todayKey(){
    try{return new Intl.DateTimeFormat("en-CA",
      {timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"})
      .format(new Date());}
    catch(x){return new Date().toISOString().slice(0,10);}
  }
  function dparse(s){
    s=String(s||"").trim(); if(!s)return null;
    var m=s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m)return new Date(+m[1],+m[2]-1,+m[3]);
    m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m)return new Date(+m[3],+m[2]-1,+m[1]);
    var d=new Date(s); return isNaN(d)?null:d;
  }
  function iso(d){function z(n){return(n<10?"0":"")+n;}
    return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate());}
  function dmy(s){var d=dparse(s);if(!d)return s?String(s):"—";
    function z(n){return(n<10?"0":"")+n;}
    return z(d.getDate())+"/"+z(d.getMonth()+1)+"/"+d.getFullYear();}
  function dm(s){var d=dparse(s);if(!d)return"—";
    function z(n){return(n<10?"0":"")+n;}
    return z(d.getDate())+"/"+z(d.getMonth()+1);}
  function timeOf(s){s=String(s||"");
    var m=s.match(/(\d{1,2}):(\d{2})/);return m?m[1]+":"+m[2]:"";}
  function canEdit(){return state.dept==="hcns"||state.dept==="admin";}
  function api(path,body){
    if(window.vitotApiFetch)
      return window.vitotApiFetch(path,body,{headers:{"X-Vitot-Request":"1"}});
    return fetch(path,{method:body?"POST":"GET",credentials:"same-origin",
      headers:body?{"Content-Type":"application/json","X-Vitot-Request":"1"}:{},
      body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return{};})
        .then(function(j){if(!r.ok||j.ok===false)
          throw new Error(j.error||("Máy chủ trả lỗi "+r.status));return j;});});
  }
  function load(force){
    if(!force&&cache&&Date.now()-cacheAt<900000)return Promise.resolve(cache);
    return Promise.all([
      api("/api/data?keys="+encodeURIComponent(KEYS)+(force?"&force=1":""))
        .catch(function(err){return{ok:false,error:err.message,datasets:{}};}),
      api("/api/workflow").catch(function(err){
        return{workflowError:err.message};})
    ]).then(function(x){
      var ctx=build(x[0],x[1]);
      ctx.workflowError=(x[1]&&x[1].workflowError)||"";
      /* v21: render phần đã có (partial), KHÔNG đệm lỗi/rỗng
         15 phút — cache độc là gốc HCNS Nhân sự trắng. */
      var hasData=ctx.people.length||ctx.att.length||ctx.leaves.length
        ||ctx.payroll.length||ctx.schedule.length;
      if(hasData&&!ctx.dataError){cache=ctx;cacheAt=Date.now();}
      else if(hasData){cache=ctx;cacheAt=Date.now()-840000;}
      return ctx;});
  }

  /* ---------- Chuẩn hoá dữ liệu thật (nhiều alias cột) ---------- */
  function normPerson(r){
    var docMissing=pick(r,["docMissing","missingDocs","doc_missing"]);
    if(typeof docMissing==="string")
      docMissing=docMissing.split(/[;,]/).map(function(s){return s.trim();})
        .filter(Boolean);
    var doc=String(pick(r,["doc","docStatus","documentStatus","hoSo","ho_so"])||"");
    if(!doc)doc=(docMissing&&docMissing.length)
      ?"Thiếu "+docMissing.join(", "):"";
    return {
      id:String(pick(r,["id","staffId","staff_id","employee_id","legacy_id","code"])||""),
      name:String(pick(r,["name","full_name","staff_name","employee_name","ho_ten","ten"])||""),
      dept:String(pick(r,["dept","department","bo_phan","team"])||"Chưa rõ bộ phận"),
      role:String(pick(r,["role","position","title","chuc_vu","job_title"])||"—"),
      phone:String(pick(r,["phone","phone_number","mobile","sdt"])||""),
      dob:String(pick(r,["dob","birthDate","date_of_birth","ngay_sinh"])||""),
      address:String(pick(r,["address","dia_chi"])||""),
      gmail:String(pick(r,["gmail","email","mail"])||""),
      joined:String(pick(r,["joined","startDate","start_date","hire_date","ngay_vao_lam"])||""),
      status:/nghỉ|off|inactive|disabled|khóa/i.test(
        String(pick(r,["employmentStatus","status","state","trang_thai"])||""))
        ?"Nghỉ việc":"Đang làm",
      workForm:String(pick(r,["workForm","defaultMode","mode","form","hinh_thuc"])||"Offline"),
      workTime:String(pick(r,["workTime","work_time","shift","ca","gio_lam"])||""),
      base:num(pick(r,["baseSalary","base","salary","luong_co_ban","basic_salary"])),
      contractType:String(pick(r,["contractType","contract_type","loai_hop_dong"])||""),
      contractEnd:String(pick(r,["contractEnd","contract_end","endDate","end_date","het_han"])||""),
      doc:doc,docMissing:docMissing||[],
      docDue:String(pick(r,["docDue","doc_due","han_bo_sung"])||""),
      pin:String(pick(r,["pinStatus","pin_status"])||""),
      keyPos:String(pick(r,["keyStatus","key_status","posKeyStatus"])||""),
      editedBy:String(pick(r,["editedBy","updatedBy","updated_by"])||""),
      editedAt:String(pick(r,["editedAt","updatedAt","updated_at"])||"")};
  }
  function personKey(p){return p.id||(p.dept+"|"+p.name);}
  function build(data,wf){
    var ds=(data&&data.datasets)||{};
    var people=rowsOf(ds,"hr.people").map(normPerson)
      .filter(function(p){return p.name||p.id;});
    /* Hợp đồng riêng hr.contracts gộp vào hồ sơ người */
    rowsOf(ds,"hr.contracts").forEach(function(r){
      var c=normPerson(r);
      var p=people.filter(function(x){
        return (c.id&&x.id===c.id)||(c.name&&x.name===c.name);})[0];
      if(!p&&c.name){people.push(c);return;}
      if(!p)return;
      ["contractType","contractEnd","doc","docDue"].forEach(function(f){
        if(c[f])p[f]=c[f];});
      if(c.docMissing&&c.docMissing.length)p.docMissing=c.docMissing;
      if(c.base)p.base=c.base;
    });
    people.forEach(function(p){
      if(!p.contractType)p.contractType=p.contractEnd&&p.contractEnd!=="—"
        ?"Xác định thời hạn":"Chưa có hợp đồng";
      if(!p.doc)p.doc=p.docMissing.length
        ?"Thiếu "+p.docMissing.join(", "):"Đủ hồ sơ";
    });
    var att=rowsOf(ds,"hr.attendance").map(function(r){
      return {id:String(pick(r,["staffId","staff_id","employee_id","id"])||""),
        name:String(pick(r,["name","staff_name","full_name"])||""),
        dept:String(pick(r,["dept","department","bo_phan"])||""),
        date:String(pick(r,["date","work_date","ngay","shift_date"])||"").slice(0,10),
        checkIn:String(pick(r,["checkIn","check_in","check_in_at","in","vao_ca"])||""),
        checkOut:String(pick(r,["checkOut","check_out","check_out_at","out","ra_ca"])||""),
        mode:String(pick(r,["mode","form","hinh_thuc"])||""),
        status:String(pick(r,["status","state","trang_thai","shift","ca"])||""),
        otH:num(pick(r,["otH","ot_hours","ot"])),
        note:String(pick(r,["note","flag","ghi_chu"])||"")};
    });
    /* Chấm công workflow (vào/ra ca thật) gộp theo người+ngày */
    ((wf&&wf.attendance)||[]).forEach(function(a){
      var d=a.at?iso(new Date(a.at)):"";
      var row=att.filter(function(x){return x.name===a.name&&x.date===d;})[0];
      if(!row){row={id:"",name:a.name||"",dept:a.dept||"",date:d,
        checkIn:"",checkOut:"",mode:"",status:"",otH:0,note:""};att.push(row);}
      if(a.type==="in"&&!row.checkIn)row.checkIn=a.at;
      if(a.type==="out")row.checkOut=a.at;
    });
    function normLeave(r,src){
      var from=String(pick(r,["from","fromDate","startDate","start_date","tu_ngay","date"])||"");
      var to=String(pick(r,["to","toDate","endDate","end_date","den_ngay"])||from);
      var days=num(pick(r,["days","so_ngay","dayCount"]));
      if(!days&&from&&to){var a=dparse(from),b=dparse(to);
        if(a&&b)days=Math.max(1,Math.round((b-a)/86400000)+1);}
      var st=String(pick(r,["status","state","trang_thai"])||"Chờ duyệt");
      if(/duyệt|approved/i.test(st)&&!/chờ/i.test(st))st="Đã duyệt";
      else if(/từ chối|reject/i.test(st))st="Từ chối";
      else st="Chờ duyệt";
      return {id:String(pick(r,["id","code"])||""),
        name:String(pick(r,["name","staff_name","full_name","createdBy","who"])||""),
        dept:String(pick(r,["dept","department","bo_phan"])||""),
        from:from,to:to,days:days||1,
        reason:String(pick(r,["reason","title","detail","ly_do","content"])||"—"),
        status:st,
        by:String(pick(r,["by","decidedBy","approver","nguoi_duyet"])||""),
        src:src};
    }
    var leaves=rowsOf(ds,"hr.leave").map(function(r){return normLeave(r,"hr.leave");});
    ((wf&&wf.leaves)||[]).forEach(function(r){
      var l=normLeave(r,"workflow");
      if(!leaves.some(function(x){return x.id&&x.id===l.id;}))leaves.push(l);
    });
    var payDs=ds["hr.payroll"]||{};
    var wfPay=(wf&&wf.payroll&&!Array.isArray(wf.payroll))?wf.payroll:{};
    var payRowsRaw=rowsOf(ds,"hr.payroll")
      .concat(wfPay.rows||wf.hrPayroll||[]);
    var payroll=payRowsRaw.map(function(r){
      return {id:String(pick(r,["id","staffId","staff_id"])||""),
        name:String(pick(r,["name","staff_name","full_name"])||""),
        dept:String(pick(r,["dept","department","bo_phan"])||""),
        base:num(pick(r,["base","baseSalary","c1","luong_co_ban"])),
        days:num(pick(r,["days","workDays","c2","ngay_cong"])),
        dayPay:num(pick(r,["dayPay","c3","luong_ngay_cong"])),
        otH:num(pick(r,["otH","otHours","c4","gio_ot"])),
        lunchH:num(pick(r,["lunchH","lunchHours","c5","gio_truc_trua"])),
        otPay:num(pick(r,["otPay","c6","tien_lam_them"])),
        kpi:num(pick(r,["kpi","bonus","c7"])),
        mgr:num(pick(r,["mgr","managerScore","c8","danh_gia_ql"])),
        allow:num(pick(r,["allow","allowance","c9","phu_cap"])),
        advance:num(pick(r,["advance","c10","tam_ung"])),
        fine:num(pick(r,["fine","c11","phat"])),
        bhxh:num(pick(r,["bhxh","insurance","c12"])),
        partPay:num(pick(r,["partPay","parttimePay"])),
        partH:num(pick(r,["partH","partHours"])),
        total:num(pick(r,["total","c13","tong_tien","net"])),
        editedBy:String(pick(r,["editedBy","updatedBy"])||""),
        editedAt:String(pick(r,["editedAt","updatedAt"])||"")};
    }).filter(function(r){return r.name;});
    var cfg=Object.assign({stdDays:26,otRate:50000,lunchRate:30000,partRate:30000},
      payDs.config||wfPay.config||{});
    var period=String(payDs.period||wfPay.period
      ||(todayKey().slice(5,7)+"/"+todayKey().slice(0,4)));
    var locked=!!(payDs.locked||wfPay.locked);
    var schedDs=ds["hr.schedule"]||{};
    var schedule=rowsOf(ds,"hr.schedule").map(function(r){
      return {name:String(pick(r,["name","staff_name","full_name"])||""),
        dept:String(pick(r,["dept","department","bo_phan"])||""),
        date:String(pick(r,["date","work_date","ngay"])||"").slice(0,10),
        mode:String(pick(r,["mode","form","hinh_thuc","status"])||""),
        shift:String(pick(r,["shift","ca","workTime"])||"")};
    }).concat(((wf&&wf.schedule)||[]).map(function(r){
      return {name:r.name||"",dept:r.dept||"",date:String(r.date||"").slice(0,10),
        mode:r.form||r.mode||"",shift:r.shift||""};}));
    var defaults={};
    [schedDs.defaults,wf&&wf.defaultModes,wf&&wf.hrDefaults].forEach(function(o){
      if(!o)return;
      if(Array.isArray(o))o.forEach(function(r){
        var n=pick(r,["name","staff_name"]);if(n)
          defaults[n]={mode:String(pick(r,["mode","defaultMode","form"])||""),
            workTime:String(pick(r,["workTime","shift"])||"")};});
      else Object.keys(o).forEach(function(n){
        var v=o[n];defaults[n]=typeof v==="string"
          ?{mode:v,workTime:""}:{mode:v.mode||v.defaultMode||"",
            workTime:v.workTime||v.shift||""};});
    });
    people.forEach(function(p){
      var d=defaults[p.name];
      if(d){if(d.mode)p.workForm=d.mode;if(d.workTime)p.workTime=d.workTime;}
    });
    var wfHours={};
    if(wf&&Array.isArray(wf.payroll))wf.payroll.forEach(function(h){
      wfHours[h.name]=h;});
    return {people:people,att:att,leaves:leaves,payroll:payroll,
      cfg:cfg,period:period,locked:locked,
      lockedBy:String(payDs.lockedBy||wfPay.lockedBy||""),
      lockedAt:String(payDs.lockedAt||wfPay.lockedAt||""),
      schedule:schedule,defaults:defaults,wfHours:wfHours,
      sources:(data&&data.sources)||[],
      updatedLabel:(data&&data.updatedLabel)||"",
      dataError:(data&&data.ok===false)?data.error
        :((data&&data.datasets&&Object.keys(data.datasets).length
          &&Object.keys(data.datasets).every(function(k){
            return data.datasets[k]&&data.datasets[k].missing;}))
          ?"Nguồn chưa cấp dữ liệu nhân sự cho màn này.":""),
      wf:wf||{}};
  }

  /* ---------- Tính toán dùng chung ---------- */
  function attOf(ctx,p,date){
    return ctx.att.filter(function(a){
      return a.date===date&&((p.id&&a.id===p.id)||a.name===p.name);})[0];
  }
  function todayStatus(ctx,p){
    var leave=ctx.leaves.some(function(l){
      return l.name===p.name&&l.status==="Đã duyệt"
        &&l.from.slice(0,10)<=todayKey()&&todayKey()<=l.to.slice(0,10);});
    if(leave)return["Nghỉ","grey","nghi"];
    var a=attOf(ctx,p,todayKey());
    if(a&&a.checkIn&&a.checkOut)return["Đã hoàn thành","blue","hoan-thanh"];
    if(a&&a.checkIn)return["Đang làm","green","dang-lam"];
    if(a&&/nghỉ|off/i.test(a.status))return["Nghỉ","grey","nghi"];
    return["Chưa vào ca","amber","chua-vao"];
  }
  function daysLeft(p){
    if(/Không xác định|Chưa có/.test(p.contractType))return null;
    var d=dparse(p.contractEnd);if(!d)return null;
    var t=dparse(todayKey());
    return Math.round((d-t)/86400000);
  }
  function remainTxt(p){var n=daysLeft(p);
    if(n==null)return"—";
    if(n<0)return"Quá hạn "+Math.abs(n)+" ngày";
    if(n===0)return"Hết hạn hôm nay";
    return"Còn "+n+" ngày";}
  function isSoon(p){var n=daysLeft(p);return n!=null&&n<=45;}
  function profileMissing(p){
    return [["phone","SĐT"],["dob","ngày sinh"],["address","địa chỉ"],
      ["gmail","Gmail"],["joined","ngày vào làm"]]
      .filter(function(f){return !p[f[0]];})
      .map(function(f){return f[1];});
  }
  function monthAtt(ctx,p){
    var ym=todayKey().slice(0,7);
    return ctx.att.filter(function(a){
      return a.date.slice(0,7)===ym
        &&((p.id&&a.id===p.id)||a.name===p.name);});
  }
  function hoursOf(a){
    if(!a||!a.checkIn||!a.checkOut)return 0;
    var i=timeOf(a.checkIn),o=timeOf(a.checkOut);
    if(!i||!o)return 0;
    var im=+i.slice(0,2)*60+ +i.slice(3),om=+o.slice(0,2)*60+ +o.slice(3);
    return Math.max(0,(om-im)/60);
  }
  function workAgg(ctx,p){
    var rows=monthAtt(ctx,p),dates={},hours=0,missing=0,ot=0;
    rows.forEach(function(a){
      if(a.checkIn)dates[a.date]=1;
      hours+=hoursOf(a);ot+=a.otH||0;
      if((a.checkIn&&!a.checkOut)||(!a.checkIn&&a.checkOut))missing++;
    });
    var ym=todayKey().slice(0,7),leave=0;
    ctx.leaves.forEach(function(l){
      if(l.name===p.name&&l.status==="Đã duyệt"
        &&l.from.slice(0,7)===ym)leave+=l.days;});
    var wh=ctx.wfHours[p.name];
    if(!rows.length&&wh){hours=wh.hours||0;}
    return {days:Object.keys(dates).length,hours:Math.round(hours*100)/100,
      ot:ot,leave:leave,missing:missing};
  }
  function payCalc(ctx,x){
    var p=ctx.people.filter(function(v){
      return (x.id&&v.id===x.id)||v.name===x.name;})[0];
    var agg=p?workAgg(ctx,p):{days:0,ot:0};
    var base=ctx.locked?x.base:(x.base||(p?p.base:0));
    var days=x.days||agg.days,otH=x.otH||agg.ot;
    var dayPay=x.dayPay||(ctx.cfg.stdDays>0
      ?Math.round(base/ctx.cfg.stdDays*days):0);
    var otPay=x.otPay||Math.round(otH*ctx.cfg.otRate+x.lunchH*ctx.cfg.lunchRate);
    var partPay=x.partPay||Math.round((x.partH||0)*ctx.cfg.partRate);
    var total=dayPay+otPay+partPay+x.kpi+x.mgr+x.allow
      -x.advance-x.fine-x.bhxh;
    return {base:base,days:days,dayPay:dayPay,otH:otH,otPay:otPay,
      partPay:partPay,total:total,person:p};
  }
  function payRows(ctx){
    if(ctx.payroll.length)return ctx.payroll;
    /* Chưa có bảng lương server: dựng dòng từ nhân sự + chấm
       công để HCNS nhập/chốt, số HCNS điền để 0 đúng cột. */
    return ctx.people.filter(function(p){return p.status==="Đang làm";})
      .map(function(p){
        return {id:p.id,name:p.name,dept:p.dept,base:p.base,days:0,dayPay:0,
          otH:0,lunchH:0,otPay:0,kpi:0,mgr:0,allow:0,advance:0,fine:0,
          bhxh:0,partPay:0,partH:0,total:0,editedBy:"",editedAt:""};});
  }

  /* ---------- Khung bảng đúng demo ---------- */
  function pill(t,c){return '<span class="pill '+(c||"grey")+'">'+e(t)+"</span>";}
  function btn(label,act,arg,style,icon){
    return '<button type="button" class="btn '+(style||"tinted")+' sm" '
      +'data-vt-hr-act="'+e(act)+'" data-vt-hr-arg="'+e(arg||"")+'">'
      +(icon?ic(icon,"sm"):"")+'<span class="btn-label">'+e(label)
      +"</span></button>";
  }
  function nameCell(label,name,sub){
    return '<td class="dt-name" data-label="'+e(label)+'"><b>'+e(name)
      +"</b>"+(sub?"<span>"+e(sub)+"</span>":"")+"</td>";
  }
  function cell(label,html,cls){
    return "<td"+(cls?' class="'+cls+'"':"")+' data-label="'+e(label)+'">'
      +html+"</td>";
  }
  function actsCell(acts){
    return cell("Thao tác",'<div class="row-actions">'+acts.join("")+"</div>",
      "dt-actions");
  }
  function table(label,cols,rows,foot){
    return '<div class="dt-wrap vt-hr-table"><table class="dt-table" aria-label="'
      +e(label)+'"><thead><tr>'+cols.map(function(c){
        return '<th scope="col"'+(c[1]?' class="'+c[1]+'"':"")+">"
          +e(c[0])+"</th>";}).join("")
      +"</tr></thead><tbody>"+rows+"</tbody>"
      +(foot?"<tfoot>"+foot+"</tfoot>":"")+"</table></div>";
  }
  function blankRow(cols,text){
    return '<tr class="vt-blank-row" data-vt-hr-row="blank">'
      +cols.map(function(c,i){
        return cell(c[0],i===0?"<b>"+e(text)+"</b>":"—",
          i===0?"dt-name":(c[1]||""));}).join("")+"</tr>";
  }
  function totalRow(cols,unit,count,sub,cells){
    return "<tr>"+'<td class="dt-name" data-label=""><b>TỔNG · '
      +fmt(count)+" "+e(unit)+"</b>"
      +(sub?"<span>"+e(sub)+"</span>":"")+"</td>"
      +cols.slice(1).map(function(c,i){
        return cell(c[0],cells&&cells[i]!=null?cells[i]:"—",
          c[1]==="dt-left"?"dt-left":(c[1]||"dt-num"));}).join("")+"</tr>";
  }
  function panel(icon,tone,title,extra,body){
    return '<section class="panel vt-hr-panel"><div class="panel-head">'
      +'<span class="chip '+tone+'">'+ic(icon)+"</span><h3>"+e(title)
      +"</h3>"+(extra||"")+"</div>"+body+"</section>";
  }
  function chips(list,cur,act){
    return '<div class="filter-row" role="group">'
      +list.map(function(f){
        return '<button type="button" class="fchip" data-vt-hr-act="'
          +e(act)+'" data-vt-hr-arg="'+e(f[0])+'" aria-pressed="'
          +(cur===f[0])+'">'+e(f[1])+"</button>";}).join("")+"</div>";
  }
  function searchBox(ph){
    return '<div class="list-search"><label>'+ic("search","sm")
      +'<input type="search" data-vt-hr-q placeholder="'+e(ph)
      +'" aria-label="'+e(ph)+'" value="'+e(ui.q)+'" autocomplete="off">'
      +"</label></div>";
  }
  function matchQ(text){
    return !ui.q||norm(text).indexOf(norm(ui.q))>=0;
  }
  function detailPanel(title,sub,rows,acts){
    return '<section class="panel kt-detail vt-hr-panel"><div class="panel-head">'
      +'<span class="chip green">'+ic("eye")+"</span><h3>"+e(title)+"</h3>"
      +(sub?pill(sub,"grey"):"")+"</div>"
      +rows.map(function(r){
        return '<div class="d-row"><span>'+e(r[0])+"</span><b>"
          +e(r[1])+"</b></div>";}).join("")
      +(acts&&acts.length?'<div class="row-actions vt-hr-actions">'
        +acts.join("")+"</div>":"")+"</section>";
  }
  function srcNote(ctx){
    var ok=ctx.sources.filter(function(s){return s.ok;})
      .map(function(s){return s.name;}).join(" | ");
    return '<div class="vt-src-bar vt-hr-src"><span class="vt-src-txt'
      +(ctx.dataError?" vt-src-err":"")+'">'
      +(ctx.dataError?"Dữ liệu thật chưa về được: "+e(ctx.dataError)
        :"Dữ liệu thật HCNS"+(ok?" · "+e(ok):"")
          +(ctx.updatedLabel?" · cập nhật "+e(ctx.updatedLabel):""))
      +'</span><button type="button" class="btn small" '
      +'data-vt-hr-act="refresh">Làm mới</button></div>';
  }
  function emptyNote(text,act,label){
    return '<div class="vt-hr-empty"><span>'+e(text)+"</span>"
      +(act?btn(label,act,"","primary","plus"):"")+"</div>";
  }

  /* ---------- Tổng quan nhân sự ---------- */
  function htmlTongQuan(ctx){
    var people=ctx.people;
    var dang=people.filter(function(p){
      return todayStatus(ctx,p)[2]==="dang-lam";});
    var chua=people.filter(function(p){
      return todayStatus(ctx,p)[2]==="chua-vao"
        &&p.status==="Đang làm";});
    var wait=ctx.leaves.filter(function(l){return l.status==="Chờ duyệt";});
    var soon=people.filter(isSoon);
    var thieuHoSo=people.filter(function(p){return p.doc!=="Đủ hồ sơ";});
    var thieuInfo=people.filter(function(p){
      return profileMissing(p).length;});
    var byDept={};
    people.forEach(function(p){byDept[p.dept]=(byDept[p.dept]||0)+1;});
    var deptSub=Object.keys(byDept).sort().map(function(k){
      return k+" "+byDept[k];}).join(" · ");
    var kpis=[
      ["users","Tổng nhân viên",fmt(people.length)+" <small>người</small>",
        deptSub||"Chưa có nhân sự, bấm Thêm nhân sự ở màn Nhân sự","","",""],
      ["check","Đang làm hôm nay",fmt(dang.length)+" <small>người</small>",
        "Đã vào ca, đang trong giờ làm","","",""],
      ["clock","Chưa vào ca",fmt(chua.length)+" <small>người</small>",
        chua.length?chua.map(function(p){return p.name;}).join(", ")
          :"Mọi người đã vào ca hoặc đang nghỉ",
        chua.length?"warn":"","",""],
      ["flag","Nghỉ chờ duyệt",fmt(wait.length)+" <small>đơn</small>",
        wait.length?wait.map(function(l){
          return l.name+(l.days>=3?" · Giám đốc duyệt":"");}).join(", ")
          :"Không còn đơn chờ duyệt",wait.length?"warn":"","",""],
      ["file","Hợp đồng sắp hết",fmt(soon.length)+" <small>người</small>",
        soon.length?soon.map(function(p){
          return p.name+" "+dmy(p.contractEnd)
            +" ("+remainTxt(p).toLowerCase()+")";}).join(" · ")
          :"Không có hợp đồng sắp hết hạn",soon.length?"warn":"","",""]
    ];
    var h=ktKpis(kpis);
    var att=[];
    if(wait.length)att.push([wait.length+" đơn nghỉ phép chờ duyệt",
      wait.map(function(l){return l.name+" "+dmy(l.from)
        +(l.days>=3?" · chờ Giám đốc duyệt":"");}).join(" · "),
      "nghi-phep","Duyệt nghỉ phép"]);
    soon.slice(0,3).forEach(function(p){
      att.push(["Hợp đồng "+p.name+" hết hạn "+dmy(p.contractEnd),
        remainTxt(p)+(p.doc!=="Đủ hồ sơ"?" · hồ sơ: "+p.doc:" · hồ sơ đủ")
        +" · gia hạn và cập nhật hồ sơ tại màn Hợp đồng",
        "hop-dong","Xử lí hợp đồng"]);});
    thieuHoSo.forEach(function(p){
      if(isSoon(p))return;
      att.push(["Hồ sơ "+p.name+" còn thiếu",
        p.doc+(p.docDue?" · hạn bổ sung "+dmy(p.docDue):"")
        +" · cập nhật khi đã nhận đủ giấy tờ","hop-dong","Cập nhật hồ sơ"]);});
    thieuInfo.slice(0,3).forEach(function(p){
      att.push([p.name+" chưa điền đủ thông tin cá nhân",
        p.dept+" · "+p.role+" · còn thiếu "
        +profileMissing(p).join(", "),"nhan-su","Xem nhân sự"]);});
    if(!people.length)att.push(["Chưa có nhân sự nào",
      "Thêm nhân sự đầu tiên để chấm công, hợp đồng và lương chạy theo người",
      "nhan-su","Thêm nhân sự"]);
    else if(!att.length)att.push(["Không còn việc HCNS cần xử lí",
      "Nghỉ phép, hợp đồng, hồ sơ và thông tin nhân sự đều đã đủ",
      "nhan-su","Xem nhân sự"]);
    h+='<div class="attention"><h3>'+ic("alert")+'Cần chú ý</h3><div class="rows">'
      +att.map(function(a){
        return '<div class="row"><div class="r-main"><b>'+e(a[0])
          +"</b><span>"+e(a[1])+'</span></div><div class="row-actions">'
          +'<button type="button" class="btn tinted sm" data-go="'+e(a[2])
          +'">'+ic("chev","sm")+'<span class="btn-label">'+e(a[3])
          +"</span></button></div></div>";}).join("")+"</div></div>";
    var deptRows=Object.keys(byDept).sort().map(function(k){
      var list=people.filter(function(p){return p.dept===k;});
      var on=list.filter(function(p){
        return todayStatus(ctx,p)[2]==="dang-lam";}).length;
      return '<div class="row"><div class="r-main"><span>'+e(k)
        +'</span></div><div class="r-amt">'+on+"/"+list.length
        +' đang làm</div><div class="row-actions">'
        +btn("Xem nhân sự","go-dept",k,"tinted","users")+"</div></div>";
    }).join("")||'<div class="row"><div class="r-main"><span>'
      +"Chưa có bộ phận nào</span></div></div>";
    function workRow(label,value,go,labelBtn,icon){
      return '<div class="row"><div class="r-main"><span>'+e(label)
        +'</span></div><div class="r-amt">'+e(value)
        +'</div><div class="row-actions">'
        +'<button type="button" class="btn tinted sm" data-go="'+go+'">'
        +ic(icon,"sm")+'<span class="btn-label">'+e(labelBtn)
        +"</span></button></div></div>";
    }
    var nghi=people.filter(function(p){
      return todayStatus(ctx,p)[2]==="nghi";});
    h+='<div class="bento">'
      +panel("users","green","Nhân sự theo bộ phận",
        '<button type="button" class="link-btn" data-go="nhan-su">Xem '
        +ic("chev","xs")+"</button>",'<div class="rows">'+deptRows+"</div>")
      +panel("clock","blue","Việc HCNS hôm nay",
        '<button type="button" class="link-btn" data-go="cham-cong">Xem '
        +ic("chev","xs")+"</button>",'<div class="rows">'
        +workRow("Chưa vào ca",chua.length+" người","cham-cong","Giám sát","clock")
        +workRow("Đang nghỉ phép",nghi.length+" người"
          +(nghi.length?" · "+nghi.map(function(p){return p.name;}).join(", "):""),
          "nghi-phep","Nghỉ phép","flag")
        +workRow("Hồ sơ còn thiếu giấy tờ",thieuHoSo.length+" người",
          "hop-dong","Hợp đồng & hồ sơ","file")
        +workRow("Chưa điền đủ thông tin cá nhân",thieuInfo.length+" người",
          "nhan-su","Nhân sự","users")
        +workRow("Lương kỳ "+ctx.period,
          ctx.locked?"Đã chốt · khóa sửa"
            :"Chưa chốt · 13 cột, icon bút sửa trường HCNS điền",
          "luong","Lương","money")
        +"</div>")
      +"</div>";
    return h;
  }

  /* ---------- Nhân sự chi tiết ---------- */
  var STAFF_COLS=[["Nhân viên","dt-left"],["SĐT","dt-left"],
    ["Ngày sinh","dt-center"],["Địa chỉ","dt-left"],["Gmail","dt-left"],
    ["Bộ phận / Vai trò","dt-left"],["Ngày vào làm","dt-center"],
    ["Trạng thái","dt-center"],["Thao tác"]];
  function htmlNhanSu(ctx){
    var depts={};ctx.people.forEach(function(p){depts[p.dept]=1;});
    var list=ctx.people.filter(function(p){
      return (ui.filter==="all"||p.dept===ui.filter)
        &&matchQ(p.name+" "+p.dept+" "+p.role+" "+p.phone+" "+p.gmail
          +" "+p.status+" "+p.workForm);});
    var rows=list.map(function(p){
      var id=personKey(p),open=ui.open===id;
      var acts=[];
      if(canEdit())acts.push(btn("Sửa","staff-edit",id,"tinted","edit"));
      acts.push(btn(open?"Thu gọn":"Chi tiết","detail",id,
        open?"gray":"tinted",open?"chev-up":"eye"));
      return '<tr data-vt-hr-row="'+e(id)+'">'
        +nameCell("Nhân viên",p.name,p.role
          +(p.editedBy?" · Sửa bởi "+p.editedBy:""))
        +cell("SĐT",p.phone?'<a class="map-link" href="tel:'
          +e(p.phone.replace(/[^0-9+]/g,""))+'">'+e(p.phone)+"</a>"
          :"Chưa điền","dt-left dt-wrap staff-contact")
        +cell("Ngày sinh",p.dob?dmy(p.dob):"Chưa điền","dt-center")
        +cell("Địa chỉ",e(p.address||"Chưa điền"),
          "dt-left dt-wrap staff-contact")
        +cell("Gmail",p.gmail?'<a class="map-link" href="mailto:'
          +e(p.gmail)+'">'+e(p.gmail)+"</a>":"Chưa điền",
          "dt-left dt-wrap staff-contact")
        +cell("Bộ phận / Vai trò",pill(p.dept,"grey")
          +'<span class="staff-role">'+e(p.role)+"</span>","dt-left")
        +cell("Ngày vào làm",p.joined?dmy(p.joined):"Chưa điền","dt-center")
        +cell("Trạng thái",pill(p.status,
          p.status==="Đang làm"?"green":"grey"),"dt-center")
        +actsCell(acts)+"</tr>";
    }).join("");
    var cur=ctx.people.filter(function(p){
      return personKey(p)===ui.open;})[0];
    var detail="";
    if(cur){
      var dacts=[];
      if(canEdit()){
        dacts.push(btn("Sửa nhân sự","staff-edit",personKey(cur),"primary","edit"));
        dacts.push(btn("Sửa hợp đồng","contract-edit",personKey(cur),"tinted","file"));
        dacts.push(btn("Cập nhật hồ sơ","doc-edit",personKey(cur),"tinted","check"));
      }
      dacts.push('<button type="button" class="btn gray sm" data-go="hop-dong">'
        +ic("file","sm")+'<span class="btn-label">Xem hợp đồng</span></button>');
      detail=detailPanel(cur.name,cur.dept+" · "+cur.role,[
        ["Họ tên",cur.name],["SĐT",cur.phone||"Chưa điền"],
        ["Ngày sinh",cur.dob?dmy(cur.dob):"Chưa điền"],
        ["Địa chỉ",cur.address||"Chưa điền"],
        ["Gmail",cur.gmail||"Chưa điền"],["Bộ phận",cur.dept],
        ["Vai trò",cur.role],
        ["Ngày vào làm",cur.joined?dmy(cur.joined):"Chưa điền"],
        ["Trạng thái",cur.status],["Hình thức làm việc",cur.workForm],
        ["Thời gian làm việc",cur.workTime||"Chưa điền"],
        ["Lương cơ bản",cur.base?money(cur.base)
          +(ctx.locked?" · lương kỳ "+ctx.period
            +" đã chốt, áp từ kỳ sau":" · bảng lương tự lấy")
          :"Chưa nhập"],
        ["Loại hợp đồng",cur.contractType],
        ["Hợp đồng hết hạn",cur.contractEnd
          ?dmy(cur.contractEnd)+" · "+remainTxt(cur):"—"],
        ["Hồ sơ",cur.doc+(cur.docDue?" · hạn bổ sung "+dmy(cur.docDue):"")],
        ["Người sửa gần nhất",cur.editedBy
          ?cur.editedBy+" · "+cur.editedAt:"Chưa sửa trong kỳ này"]
      ],dacts);
    }
    var dang=ctx.people.filter(function(p){
      return p.status==="Đang làm";}).length;
    var filters=[["all","Tất cả"]].concat(Object.keys(depts).sort()
      .map(function(k){return[k,k];}));
    return chips(filters,ui.filter,"filter")
      +panel("users","green","Nhân sự",
        pill(ctx.people.length+" người","grey")
        +pill(dang+" đang làm","green")
        +(canEdit()?btn("Thêm nhân sự","staff-add","","primary","plus"):""),
        searchBox("Tìm họ tên, SĐT, Gmail, bộ phận không dấu…")
        +table("Bảng nhân sự",STAFF_COLS,
          rows||blankRow(STAFF_COLS,"Chưa có nhân sự nào"),
          totalRow(STAFF_COLS,"người",list.length,
            "Cộng các dòng đang hiện sau lọc/tìm"))
        +(!ctx.people.length
          ?emptyNote("Chưa có nhân sự thật. Nhập người đầu tiên, "
            +"chấm công/hợp đồng/lương sẽ chạy theo hồ sơ này.",
            canEdit()?"staff-add":"","Thêm nhân sự"):""))
      +detail;
  }

  /* ---------- Chấm công: giờ làm tính lương (demo 0359) ---------- */
  function htmlChamCong(ctx){
    var people=ctx.people.filter(function(p){
      return p.status==="Đang làm";});
    var agg={};people.forEach(function(p){agg[personKey(p)]=workAgg(ctx,p);});
    function sum(f){return people.reduce(function(t,p){
      return t+f(agg[personKey(p)]);},0);}
    var ym=todayKey();
    var kpis=[
      ["clock","Tổng giờ làm kỳ",dec(sum(function(a){return a.hours;}))
        +" <small>giờ</small>",people.length+" nhân viên · mọi bộ phận","","",""],
      ["cal","Ngày công",dec(sum(function(a){return a.days;}))
        +" <small>ngày</small>","Cộng ngày công từng nhân viên","","",""],
      ["history","Giờ OT đã duyệt",dec(sum(function(a){return a.ot;}))
        +" <small>giờ</small>","OT chờ duyệt chưa tính","","",""],
      ["flag","Nghỉ đã duyệt",dec(sum(function(a){return a.leave;}))
        +" <small>ngày</small>","Chỉ tính đơn đã duyệt trong kỳ","","",""],
      ["alert","Lượt thiếu chấm",fmt(sum(function(a){return a.missing;}))
        +" <small>lượt</small>","Thiếu vào hoặc ra ca tính 0 giờ",
        sum(function(a){return a.missing;})?"warn":"","",""],
      ["users","Đang làm hôm nay",
        fmt(people.filter(function(p){
          return todayStatus(ctx,p)[2]==="dang-lam";}).length)
        +" <small>người</small>","Đã vào ca, chưa ra ca","","",""]
    ];
    var h='<section class="panel pay-panel vt-hr-panel"><div class="panel-head">'
      +'<span class="chip teal">'+ic("wallet")+"</span>"
      +"<h3>Giờ làm tính lương · kỳ "+e(ctx.period)+"</h3>"
      +pill("HCNS chốt lương","green")+"</div>"
      +'<p class="report-note">Tính công theo chấm công thật: '
      +"giờ làm = ra ca − vào ca, thiếu 1 lần nhấn = 0 giờ. "
      +"Ngày công và OT tự chảy sang bảng lương 13 cột.</p>"
      +ktKpis(kpis)+"</section>";
    var depts={};people.forEach(function(p){depts[p.dept]=1;});
    var deptKeys=Object.keys(depts).sort();
    var deptCols=[["Bộ phận","dt-left"],["Ngày công"],["Tổng giờ"],
      ["OT đã duyệt"],["Ngày nghỉ"],["Thiếu chấm"],["Thao tác"]];
    var deptRows=deptKeys.map(function(k){
      var list=people.filter(function(p){return p.dept===k;});
      function s(f){return list.reduce(function(t,p){
        return t+f(agg[personKey(p)]);},0);}
      return '<tr data-vt-hr-row="dept-'+e(k)+'">'
        +nameCell("Bộ phận",k,list.length+" nhân viên")
        +cell("Ngày công",dec(s(function(a){return a.days;}))+" ngày","dt-num")
        +cell("Tổng giờ",dec(s(function(a){return a.hours;}))+" giờ","dt-num")
        +cell("OT đã duyệt",dec(s(function(a){return a.ot;}))+" giờ","dt-num")
        +cell("Ngày nghỉ",dec(s(function(a){return a.leave;}))+" ngày","dt-num")
        +cell("Thiếu chấm",fmt(s(function(a){return a.missing;}))+" lượt","dt-num")
        +actsCell([btn(ui.dept===k?"Xem tất cả":"Xem nhân viên",
          "pay-dept",ui.dept===k?"all":k,"tinted","users")])+"</tr>";
    }).join("");
    h+=panel("users","teal","Giờ làm theo bộ phận",
      pill(deptKeys.length+" bộ phận","grey"),
      table("Bảng giờ làm theo bộ phận",deptCols,
        deptRows||blankRow(deptCols,"Chưa có bộ phận nào"),
        totalRow(deptCols,"bộ phận",deptKeys.length,
          people.length+" nhân viên",
          [dec(sum(function(a){return a.days;}))+" ngày",
           dec(sum(function(a){return a.hours;}))+" giờ",
           dec(sum(function(a){return a.ot;}))+" giờ",
           dec(sum(function(a){return a.leave;}))+" ngày",
           fmt(sum(function(a){return a.missing;}))+" lượt",""])));
    var shown=people.filter(function(p){
      return (ui.dept==="all"||p.dept===ui.dept)
        &&matchQ(p.name+" "+p.dept+" "+p.role);});
    var cols=[["Nhân viên","dt-left"],["Ngày công"],["Tổng giờ"],
      ["OT đã duyệt"],["Ngày nghỉ"],["Thiếu chấm"],
      ["Hôm nay","dt-center"],["Thao tác"]];
    var rows=shown.map(function(p){
      var a=agg[personKey(p)],st=todayStatus(ctx,p);
      var today=attOf(ctx,p,todayKey());
      var stTxt=a.missing>0?"Cần bổ sung chấm":"Đủ để chốt";
      return '<tr data-vt-hr-row="'+e(personKey(p))+'">'
        +nameCell("Nhân viên",p.name,p.dept+" · "+p.role+" · "+stTxt)
        +cell("Ngày công",dec(a.days)+" ngày","dt-num")
        +cell("Tổng giờ",dec(a.hours)+" giờ","dt-num")
        +cell("OT đã duyệt",dec(a.ot)+" giờ","dt-num")
        +cell("Ngày nghỉ",dec(a.leave)+" ngày","dt-num")
        +cell("Thiếu chấm",fmt(a.missing)+" lượt","dt-num")
        +cell("Hôm nay",pill(st[0]
          +(today&&today.checkIn?" · vào "+timeOf(today.checkIn):"")
          +(today&&today.checkOut?" · ra "+timeOf(today.checkOut):""),
          st[1]),"dt-center")
        +actsCell([btn("Chi tiết","detail",personKey(p),"tinted","eye")])
        +"</tr>";
    }).join("");
    var cur=people.filter(function(p){
      return personKey(p)===ui.open;})[0];
    var detail="";
    if(cur){
      var a2=agg[personKey(cur)],t2=attOf(ctx,cur,todayKey());
      detail=detailPanel("Công lương của "+cur.name,
        cur.dept+" · "+cur.role,[
        ["Kỳ tính lương",ctx.period],
        ["Ngày công",dec(a2.days)+" ngày"],
        ["Tổng giờ làm",dec(a2.hours)+" giờ"],
        ["OT đã duyệt",dec(a2.ot)+" giờ"],
        ["Ngày nghỉ đã duyệt",dec(a2.leave)+" ngày"],
        ["Lượt thiếu chấm",fmt(a2.missing)+" lượt"
          +(a2.missing?" · thiếu lượt tính 0 giờ":"")],
        ["Hôm nay",todayStatus(ctx,cur)[0]
          +(t2&&t2.checkIn?" · vào "+timeOf(t2.checkIn):"")
          +(t2&&t2.checkOut?" · ra "+timeOf(t2.checkOut):"")],
        ["Hình thức",cur.workForm+(cur.workTime?" · "+cur.workTime:"")]
      ],['<button type="button" class="btn gray sm" data-go="luong">'
        +ic("money","sm")+'<span class="btn-label">Xem lương</span></button>']);
    }
    void ym;
    return h+panel("wallet","green","Giờ làm tính lương",
      pill(shown.length+" nhân viên","grey"),
      searchBox("Tìm theo tên tài khoản nhân sự…")
      +table("Giờ làm tính lương",cols,
        rows||blankRow(cols,"Chưa có nhân sự nào"),
        totalRow(cols,"nhân viên",shown.length,
          ui.dept==="all"?"Mọi bộ phận":"Bộ phận "+ui.dept))
      +(!people.length?emptyNote(
        "Chưa có nhân sự để tính công. Thêm nhân sự trước, "
        +"chấm công vào/ra sẽ tự cộng giờ tại đây.",
        canEdit()?"staff-add":"","Thêm nhân sự"):""))
      +detail;
  }

  /* ---------- Lịch tuần ---------- */
  function modeOfDay(ctx,p,date){
    var s=ctx.schedule.filter(function(x){
      return x.date===date&&x.name===p.name;})[0];
    if(s&&s.mode)return normalizeMode(s.mode);
    var leave=ctx.leaves.some(function(l){
      return l.name===p.name&&l.status==="Đã duyệt"
        &&l.from.slice(0,10)<=date&&date<=l.to.slice(0,10);});
    if(leave)return"off";
    var a=attOf(ctx,p,date);
    if(a&&a.mode)return normalizeMode(a.mode);
    return normalizeMode(p.workForm);
  }
  function normalizeMode(m){
    m=String(m||"");
    if(/online/i.test(m))return"online";
    if(/part/i.test(m))return"parttime";
    if(/nghỉ|off/i.test(m))return"off";
    if(/đối tác|partner/i.test(m))return"partner";
    return"cty";
  }
  function modeLabel(m){
    return {cty:"Offline",online:"Online",parttime:"Parttime",
      off:"Nghỉ",partner:"Đối tác"}[m]||m;
  }
  function htmlLich(ctx){
    var t=dparse(todayKey());
    var dow=(t.getDay()+6)%7;
    var mon=new Date(t);mon.setDate(t.getDate()-dow+ui.weekOff*7);
    var dates=[];for(var i=0;i<7;i++){
      var d=new Date(mon);d.setDate(mon.getDate()+i);dates.push(d);}
    var depts={};ctx.people.forEach(function(p){depts[p.dept]=1;});
    var list=ctx.people.filter(function(p){
      return p.status==="Đang làm"
        &&(ui.dept==="all"||p.dept===ui.dept)&&matchQ(p.name+" "+p.dept);});
    var dowLbl=["T2","T3","T4","T5","T6","T7","CN"];
    var head='<th class="wk-name" scope="col">Nhân viên · bộ phận</th>'
      +dates.map(function(d,i){
        var isToday=iso(d)===todayKey();
        return '<th scope="col"'+(isToday?' class="today"':"")+">"
          +dowLbl[i]+"<br>"+dm(iso(d))+(isToday?"<br>Hôm nay":"")+"</th>";
      }).join("");
    var body=list.map(function(p){
      return '<tr data-vt-hr-row="'+e(personKey(p))+'">'
        +'<td class="wk-name"><b>'+e(p.name)+"</b><span>"
        +e(p.dept+" · "+p.role)+"</span></td>"
        +dates.map(function(d){
          var m=modeOfDay(ctx,p,iso(d));
          return '<td class="wk-cell '+m
            +(iso(d)===todayKey()?" today":"")+'" aria-label="'
            +e(p.name+" "+dm(iso(d))+": "+modeLabel(m))+'">'
            +'<span class="wk-full">'+modeLabel(m)+"</span>"
            +'<span class="wk-short">'+modeLabel(m)+"</span></td>";
        }).join("")+"</tr>";
    }).join("");
    if(!list.length)body='<tr class="vt-blank-row" data-vt-hr-row="blank">'
      +'<td class="wk-name"><b>Chưa có nhân viên</b>'
      +"<span>Thêm nhân sự để hiện lịch tuần</span></td>"
      +dates.map(function(){return '<td class="wk-cell">—</td>';}).join("")
      +"</tr>";
    var foot='<tr><td class="wk-name"><b>TỔNG · '+list.length
      +" người</b><span>Đếm theo từng ngày</span></td>"
      +dates.map(function(d){
        var c={cty:0,online:0,parttime:0,off:0,partner:0};
        list.forEach(function(p){c[modeOfDay(ctx,p,iso(d))]++;});
        return "<td>Offline "+c.cty+"<br>Online "+c.online
          +(c.parttime?"<br>Parttime "+c.parttime:"")
          +"<br>Nghỉ "+c.off+"</td>";
      }).join("")+"</tr>";
    var filters=[["all","Tất cả bộ phận"]].concat(
      Object.keys(depts).sort().map(function(k){return[k,k];}));
    return chips(filters,ui.dept,"pay-dept")
      +panel("cal","blue","Lịch làm việc · tuần "
        +dm(iso(dates[0]))+"–"+dmy(iso(dates[6])),
        pill(list.length+" người","grey")
        +'<span class="row-actions">'
        +btn("Tuần trước","week","-1","gray","chev")
        +btn("Tuần này","week","0","tinted","cal")
        +btn("Tuần sau","week","1","gray","chev")+"</span>",
        '<div class="cal-legend vt-hr-legend">'
        +'<span class="lg"><span class="sw cty"></span>Offline</span>'
        +'<span class="lg"><span class="sw online"></span>Online</span>'
        +'<span class="lg"><span class="sw parttime"></span>Parttime</span>'
        +'<span class="lg"><span class="sw off"></span>Nghỉ</span></div>'
        +searchBox("Tìm nhân sự…")
        +'<div class="kt-week-wrap"><table class="week-table" '
        +'aria-label="Lịch làm việc mọi bộ phận theo tuần"><thead><tr>'
        +head+"</tr></thead><tbody>"+body+"</tbody><tfoot>"+foot
        +"</tfoot></table></div>"
        +(!ctx.people.length?emptyNote(
          "Chưa có nhân sự/lịch đăng kí. Thêm nhân sự, lịch tuần "
          +"theo hình thức mặc định và đăng kí từng ngày.",
          canEdit()?"staff-add":"","Thêm nhân sự"):""));
  }

  /* ---------- Nghỉ phép duyệt/từ chối ---------- */
  function leaveCanDecide(l){
    if(l.status!=="Chờ duyệt")return false;
    if(l.days>=3)return state.dept==="giamdoc"||state.dept==="admin";
    return canEdit();
  }
  var LEAVE_COLS=[["Nhân viên","dt-left"],["Thời gian nghỉ","dt-center"],
    ["Số ngày"],["Lý do","dt-left"],["Trạng thái","dt-center"],
    ["Người duyệt","dt-center"],["Thao tác"]];
  function htmlNghiPhep(ctx){
    var counts={all:ctx.leaves.length,"cho-duyet":0,"da-duyet":0,"tu-choi":0};
    ctx.leaves.forEach(function(l){
      counts[l.status==="Chờ duyệt"?"cho-duyet"
        :l.status==="Đã duyệt"?"da-duyet":"tu-choi"]++;});
    var list=ctx.leaves.filter(function(l){
      var cat=l.status==="Chờ duyệt"?"cho-duyet"
        :l.status==="Đã duyệt"?"da-duyet":"tu-choi";
      return (ui.filter==="all"||ui.filter===cat)
        &&matchQ(l.name+" "+l.dept+" "+l.reason+" "+l.status);});
    var rows=list.map(function(l){
      var open=ui.open===l.id;
      var acts=[btn(open?"Thu gọn":"Chi tiết","detail",l.id,
        open?"gray":"tinted",open?"chev-up":"eye")];
      if(leaveCanDecide(l)){
        acts.push(btn("Duyệt","leave-ok",l.id,"primary","check"));
        acts.push(btn("Từ chối","leave-no",l.id,"danger-tinted","x"));
      }else if(l.status==="Chờ duyệt"&&l.days>=3
        &&state.dept!=="giamdoc"){
        acts.push(pill("Chờ Giám đốc duyệt","amber"));
      }
      var stTxt=l.status==="Chờ duyệt"&&l.days>=3
        ?"Chờ Giám đốc duyệt":l.status;
      return '<tr data-vt-hr-row="'+e(l.id)+'">'
        +nameCell("Nhân viên",l.name,l.dept||"—")
        +cell("Thời gian nghỉ",e(l.from===l.to?dmy(l.from)
          :dmy(l.from)+" – "+dmy(l.to)),"dt-center")
        +cell("Số ngày",dec(l.days)+" ngày","dt-num")
        +cell("Lý do",e(l.reason),"dt-left dt-wrap")
        +cell("Trạng thái",pill(stTxt,
          l.status==="Chờ duyệt"?"amber"
          :l.status==="Đã duyệt"?"green":"red"),"dt-center")
        +cell("Người duyệt",e(l.by||"—"),"dt-center")
        +actsCell(acts)+"</tr>";
    }).join("");
    var cur=ctx.leaves.filter(function(l){return l.id===ui.open;})[0];
    var detail="";
    if(cur){
      var dacts=[];
      if(leaveCanDecide(cur)){
        dacts.push(btn("Duyệt đơn","leave-ok",cur.id,"primary","check"));
        dacts.push(btn("Từ chối đơn","leave-no",cur.id,"danger-tinted","x"));
      }
      detail=detailPanel("Đơn nghỉ của "+cur.name,cur.status,[
        ["Bộ phận",cur.dept||"—"],
        ["Thời gian nghỉ",cur.from===cur.to?dmy(cur.from)
          :dmy(cur.from)+" – "+dmy(cur.to)],
        ["Số ngày",dec(cur.days)+" ngày"],
        ["Lý do xin nghỉ",cur.reason],
        ["Trạng thái",cur.status==="Chờ duyệt"&&cur.days>=3
          ?"Chờ Giám đốc duyệt (nghỉ từ 3 ngày liên tục)":cur.status],
        ["Người duyệt",cur.by||"Chưa duyệt"]
      ],dacts);
    }
    return chips([["all","Tất cả ("+counts.all+")"],
        ["cho-duyet","Chờ duyệt ("+counts["cho-duyet"]+")"],
        ["da-duyet","Đã duyệt ("+counts["da-duyet"]+")"],
        ["tu-choi","Từ chối ("+counts["tu-choi"]+")"]],ui.filter,"filter")
      +panel("flag","orange","Đơn nghỉ phép",
        pill(counts["cho-duyet"]+" chờ duyệt","amber")
        +pill("Nghỉ từ 3 ngày: Giám đốc duyệt","grey")
        +btn("Tạo đơn nghỉ","leave-add","","primary","plus"),
        searchBox("Tìm theo tên tài khoản nhân sự…")
        +table("Bảng đơn nghỉ phép",LEAVE_COLS,
          rows||blankRow(LEAVE_COLS,"Chưa có đơn nghỉ nào"),
          totalRow(LEAVE_COLS,"đơn",list.length,"Cộng các dòng đang hiện",
            ["—",dec(list.reduce(function(t,l){return t+l.days;},0))+" ngày",
             "—","—","—",""]))
        +(!ctx.leaves.length?emptyNote(
          "Chưa có đơn nghỉ phép thật. Tạo đơn tại đây, "
          +"HCNS/Admin duyệt, nghỉ từ 3 ngày Giám đốc duyệt.",
          "leave-add","Tạo đơn nghỉ"):""))
      +detail;
  }

  /* ---------- Hợp đồng sắp hết / thiếu hồ sơ ---------- */
  var CONTRACT_COLS=[["Nhân viên","dt-left"],["Loại hợp đồng","dt-center"],
    ["Hết hạn","dt-center"],["Còn lại","dt-center"],
    ["Hồ sơ","dt-center"],["Thao tác"]];
  function htmlHopDong(ctx){
    var counts={all:ctx.people.length,"sap-het":0,"thieu-ho-so":0,"on-dinh":0};
    ctx.people.forEach(function(p){
      if(isSoon(p))counts["sap-het"]++;
      if(p.doc!=="Đủ hồ sơ")counts["thieu-ho-so"]++;
      if(!isSoon(p)&&p.doc==="Đủ hồ sơ")counts["on-dinh"]++;});
    var list=ctx.people.filter(function(p){
      if(ui.filter==="sap-het"&&!isSoon(p))return false;
      if(ui.filter==="thieu-ho-so"&&p.doc==="Đủ hồ sơ")return false;
      if(ui.filter==="on-dinh"&&(isSoon(p)||p.doc!=="Đủ hồ sơ"))return false;
      return matchQ(p.name+" "+p.dept+" "+p.role+" "
        +p.contractType+" "+p.doc);});
    var rows=list.map(function(p){
      var id=personKey(p),open=ui.open===id,n=daysLeft(p);
      var acts=[btn(open?"Thu gọn":"Chi tiết","detail",id,
        open?"gray":"tinted",open?"chev-up":"eye")];
      if(canEdit()){
        acts.push(btn("Sửa","contract-edit",id,"tinted","edit"));
        acts.push(btn("Gia hạn","contract-renew",id,"primary","refresh"));
        acts.push(btn("Hồ sơ","doc-edit",id,"gray","check"));
      }
      return '<tr data-vt-hr-row="'+e(id)+'">'
        +nameCell("Nhân viên",p.name,p.dept+" · "+p.role
          +(p.editedBy?" · Sửa bởi "+p.editedBy:""))
        +cell("Loại hợp đồng",e(p.contractType),"dt-center")
        +cell("Hết hạn",p.contractEnd?dmy(p.contractEnd):"—","dt-center")
        +cell("Còn lại",n==null?"—":pill(remainTxt(p),
          n<0||n<=16?"red":n<=45?"amber":"green"),"dt-center")
        +cell("Hồ sơ",pill(p.doc+(p.docDue&&p.doc!=="Đủ hồ sơ"
          ?" · hạn "+dmy(p.docDue):""),
          p.doc==="Đủ hồ sơ"?"green":"amber"),"dt-center")
        +actsCell(acts)+"</tr>";
    }).join("");
    var cur=ctx.people.filter(function(p){
      return personKey(p)===ui.open;})[0];
    var detail="";
    if(cur){
      var dacts=[];
      if(canEdit()){
        dacts.push(btn("Sửa hợp đồng","contract-edit",personKey(cur),"tinted","edit"));
        dacts.push(btn("Gia hạn hợp đồng","contract-renew",personKey(cur),"primary","refresh"));
        dacts.push(btn("Cập nhật hồ sơ","doc-edit",personKey(cur),"tinted","check"));
      }
      detail=detailPanel("Hợp đồng của "+cur.name,
        cur.dept+" · "+cur.role,[
        ["Loại hợp đồng",cur.contractType],
        ["Hết hạn",cur.contractEnd?dmy(cur.contractEnd):"—"],
        ["Còn lại",remainTxt(cur)
          +(isSoon(cur)?" · nhắc gia hạn trước 45 ngày":"")],
        ["Hồ sơ",cur.doc],
        ["Giấy tờ còn thiếu",cur.docMissing.length
          ?cur.docMissing.join(" · "):"Đủ "+DOC_ITEMS.join(" · ")],
        ["Hạn bổ sung hồ sơ",cur.docDue?dmy(cur.docDue):"—"],
        ["Việc cần làm",cur.doc!=="Đủ hồ sơ"
          ?"Bổ sung "+cur.doc.replace(/^Thiếu /,"").toLowerCase()
            +(cur.docDue?" trước "+dmy(cur.docDue):"")
          :isSoon(cur)?"Chuẩn bị gia hạn hợp đồng":"Theo dõi định kỳ"],
        ["Người sửa gần nhất",cur.editedBy
          ?cur.editedBy+" · "+cur.editedAt:"Chưa sửa trong kỳ này"]
      ],dacts);
    }
    return chips([["all","Tất cả ("+counts.all+")"],
        ["sap-het","Sắp hết hạn ("+counts["sap-het"]+")"],
        ["thieu-ho-so","Thiếu hồ sơ ("+counts["thieu-ho-so"]+")"],
        ["on-dinh","Ổn định ("+counts["on-dinh"]+")"]],ui.filter,"filter")
      +panel("file","blue","Hợp đồng & hồ sơ",
        pill(counts["sap-het"]+" sắp hết hạn","amber")
        +pill(counts["thieu-ho-so"]+" thiếu hồ sơ",
          counts["thieu-ho-so"]?"amber":"green")
        +(canEdit()?btn("Nhập hợp đồng","contract-add","","primary","plus"):""),
        searchBox("Tìm theo tên tài khoản nhân sự…")
        +table("Bảng hợp đồng và hồ sơ nhân sự",CONTRACT_COLS,
          rows||blankRow(CONTRACT_COLS,"Chưa có hợp đồng nào"),
          totalRow(CONTRACT_COLS,"người",list.length,
            "Nhắc gia hạn trước 45 ngày · hồ sơ thiếu ghi rõ hạn bổ sung"))
        +(!ctx.people.length?emptyNote(
          "Chưa có nhân sự/hợp đồng thật. Thêm nhân sự kèm loại "
          +"hợp đồng, ngày hết hạn và giấy tờ hồ sơ.",
          canEdit()?"staff-add":"","Thêm nhân sự"):""))
      +detail;
  }

  /* ---------- Lương 13 cột tính tổng ---------- */
  var PAY_COLS=[["Nhân viên","dt-left"],["(1) Lương cơ bản"],
    ["(2) Ngày công"],["(3) Lương ngày công"],["(4) Giờ OT"],
    ["(5) Giờ trực trưa"],["(6) Tiền làm thêm"],["(7) KPI thưởng DT"],
    ["(8) Đánh giá QL"],["(9) Phụ cấp"],["(10) Tạm ứng"],
    ["(11) Phạt âm kho/quỹ"],["(12) BHXH"],["(13) TỔNG TIỀN"],["Thao tác"]];
  function htmlLuong(ctx){
    var all=payRows(ctx);
    var depts={};all.forEach(function(x){depts[x.dept||"—"]=1;});
    var list=all.filter(function(x){
      return (ui.dept==="all"||x.dept===ui.dept)
        &&matchQ(x.name+" "+x.dept);});
    var sums={base:0,days:0,dayPay:0,otH:0,lunchH:0,otPay:0,kpi:0,
      mgr:0,allow:0,advance:0,fine:0,bhxh:0,total:0};
    var rows=list.map(function(x){
      var c=payCalc(ctx,x);
      sums.base+=c.base;sums.days+=c.days;sums.dayPay+=c.dayPay;
      sums.otH+=c.otH;sums.lunchH+=x.lunchH;sums.otPay+=c.otPay;
      sums.kpi+=x.kpi;sums.mgr+=x.mgr;sums.allow+=x.allow;
      sums.advance+=x.advance;sums.fine+=x.fine;sums.bhxh+=x.bhxh;
      sums.total+=c.total;
      var id=x.id||x.name,open=ui.open===id;
      var st=ctx.locked?"Đã chốt":(x.fine>0?"Còn phạt chưa nộp":"Chưa chốt");
      var acts=[];
      if(canEdit()&&!ctx.locked)
        acts.push(btn("Sửa lương "+x.name,"pay-edit",id,"tinted","edit"));
      acts.push(btn(open?"Thu gọn":"Chi tiết","detail",id,
        open?"gray":"tinted",open?"chev-up":"eye"));
      function mc(label,v){
        return cell(label,v?money(v):"—","dt-num");}
      return '<tr data-vt-hr-row="'+e(id)+'">'
        +nameCell("Nhân viên",x.name,(x.dept||"—")
          +(c.partPay?" · Parttime "+money(c.partPay):"")+" · "+st
          +(x.editedBy?" · Sửa bởi "+x.editedBy:""))
        +mc("(1) Lương cơ bản",c.base)
        +cell("(2) Ngày công",dec(c.days),"dt-num")
        +mc("(3) Lương ngày công",c.dayPay)
        +cell("(4) Giờ OT",c.otH?dec(c.otH):"—","dt-num")
        +cell("(5) Giờ trực trưa",x.lunchH?dec(x.lunchH):"—","dt-num")
        +mc("(6) Tiền làm thêm",c.otPay)
        +mc("(7) KPI thưởng DT",x.kpi)
        +mc("(8) Đánh giá QL",x.mgr)
        +mc("(9) Phụ cấp",x.allow)
        +mc("(10) Tạm ứng",x.advance)
        +cell("(11) Phạt âm kho/quỹ",
          x.fine?'<span class="kt-num-neg">'+money(x.fine)+"</span>":"—",
          "dt-num")
        +mc("(12) BHXH",x.bhxh)
        +cell("(13) TỔNG TIỀN","<b>"+money(c.total)+"</b>","dt-num")
        +actsCell(acts)+"</tr>";
    }).join("");
    var cur=all.filter(function(x){
      return (x.id||x.name)===ui.open;})[0];
    var detail="";
    if(cur){
      var c2=payCalc(ctx,cur);
      detail=detailPanel("Lương kỳ "+ctx.period+" của "+cur.name,
        cur.dept||"—",[
        ["(1) Lương cơ bản · tự lấy ở Nhân sự",money(c2.base)],
        ["(2) Số ngày làm việc · tự lấy chấm công",dec(c2.days)+" ngày"],
        ["(3) Lương theo ngày công = (1) / "+ctx.cfg.stdDays
          +" ngày chuẩn × (2)",money(c2.dayPay)],
        ["(4) Số giờ làm thêm · OT đã duyệt",dec(c2.otH)+" giờ"],
        ["(5) Số giờ trực trưa · HCNS điền",dec(cur.lunchH)+" giờ"],
        ["(6) Tiền làm thêm = (4) × "+money(ctx.cfg.otRate)
          +"/giờ + (5) × "+money(ctx.cfg.lunchRate)+"/giờ",money(c2.otPay)],
        ["Lương Parttime",money(c2.partPay)],
        ["(7) KPI thưởng doanh thu · HCNS điền",money(cur.kpi)],
        ["(8) Đánh giá của quản lí · HCNS điền",money(cur.mgr)],
        ["(9) Phụ cấp · HCNS điền",money(cur.allow)],
        ["(10) Tạm ứng · HCNS điền",money(cur.advance)],
        ["(11) Phạt âm kho / âm quỹ",money(cur.fine)],
        ["(12) BHXH · HCNS điền",money(cur.bhxh)],
        ["(13) TỔNG TIỀN = (3)+(6)+Parttime+(7)+(8)+(9)−(10)−(11)−(12)",
          money(c2.total)],
        ["Người sửa lương gần nhất",cur.editedBy
          ?cur.editedBy+" · "+cur.editedAt:"Chưa sửa trong kỳ này"]
      ],canEdit()&&!ctx.locked
        ?[btn("Sửa lương "+cur.name,"pay-edit",cur.id||cur.name,
            "primary","edit")]:[]);
    }
    var filters=[["all","Tất cả"]].concat(Object.keys(depts).sort()
      .map(function(k){return[k,k];}));
    var lockNote=ctx.locked
      ?'<div class="salary-lock-note">'+pill("Đã chốt · khóa sửa","green")
        +"<span>Lương kỳ "+e(ctx.period)+" đã chốt"
        +(ctx.lockedBy?" bởi <b>"+e(ctx.lockedBy)+"</b>":"")
        +(ctx.lockedAt?" · "+e(dmy(ctx.lockedAt)):"")
        +".</span></div>":"";
    var formula='<p class="salary-formula"><b>(13) TỔNG TIỀN = (3) + (6) '
      +"+ lương Parttime + (7) + (8) + (9) − (10) − (11) − (12)</b>"
      +"<span>· (1) tự lấy Lương cơ bản ở Nhân sự, (2) tự lấy chấm công, "
      +"(4) OT đã duyệt, (11) phạt chưa nộp · bấm Sửa điền "
      +"(5)(7)(8)(9)(10)(12) rồi Lưu</span></p>"
      +'<p class="salary-formula"><span>Cấu hình: ngày công chuẩn <b>'
      +ctx.cfg.stdDays+" ngày</b> · đơn giá OT <b>"
      +money(ctx.cfg.otRate)+"/giờ</b> · trực trưa <b>"
      +money(ctx.cfg.lunchRate)+"/giờ</b> · Parttime <b>"
      +money(ctx.cfg.partRate)+"/giờ</b></span></p>";
    function tot(v,isDec){return isDec?dec(v):money(v);}
    return chips(filters,ui.dept,"pay-dept")
      +panel("money","green","Lương kỳ "+ctx.period,
        pill(all.length+" người","grey")
        +(ctx.locked?pill("Đã chốt · khóa sửa","green")
          :pill("Chưa chốt","amber"))
        +(sums.fine?pill("Còn phạt "+money(sums.fine),"amber"):"")
        +(canEdit()&&!ctx.locked
          ?btn("Nhập lương","pay-add","","tinted","plus")
            +btn("Chốt lương kỳ","pay-close","","primary","check"):""),
        searchBox("Tìm theo tên tài khoản nhân sự…")
        +formula+lockNote
        +'<div class="salary-table">'
        +table("Bảng lương kỳ "+ctx.period,PAY_COLS,
          rows||blankRow(PAY_COLS,"Chưa có bảng lương"),
          totalRow(PAY_COLS,"người",list.length,
            "(13) = (3)+(6)+Parttime+(7)+(8)+(9)−(10)−(11)−(12)",
            [tot(sums.base),tot(sums.days,1),tot(sums.dayPay),
             tot(sums.otH,1),tot(sums.lunchH,1),tot(sums.otPay),
             tot(sums.kpi),tot(sums.mgr),tot(sums.allow),
             tot(sums.advance),tot(sums.fine),tot(sums.bhxh),
             "<b>"+tot(sums.total)+"</b>",""]))
        +"</div>"
        +(!all.length?emptyNote(
          "Chưa có nhân sự/bảng lương thật. Thêm nhân sự kèm lương "
          +"cơ bản, bảng 13 cột tự tính theo chấm công.",
          canEdit()?"staff-add":"","Thêm nhân sự"):""))
      +detail;
  }

  /* ---------- Ca chuẩn: hình thức mặc định ---------- */
  var MODE_COLS=[["Sale","dt-left"],["Mặc định","dt-center"],
    ["Hôm nay","dt-center"],["Vào ca"],["Trạng thái","dt-center"],
    ["Thao tác"]];
  function htmlCaChuan(ctx){
    var sale=ctx.people.filter(function(p){
      return /sale/i.test(p.dept)&&p.status==="Đang làm";});
    var list=(sale.length?sale:ctx.people.filter(function(p){
      return p.status==="Đang làm";}))
      .filter(function(p){return matchQ(p.name+" "+p.workForm);});
    var rows=list.map(function(p){
      var a=attOf(ctx,p,todayKey()),st=todayStatus(ctx,p);
      var todayMode=a&&a.mode?a.mode
        :(st[2]==="nghi"?"Nghỉ":p.workForm);
      function tone(m){return m==="Online"?"blue"
        :m==="Offline"?"green":"grey";}
      return '<tr data-vt-hr-row="'+e(personKey(p))+'">'
        +nameCell("Sale",p.name,"Giờ làm "+(p.workTime||"chưa cài")
          +(sale.length?"":" · "+p.dept))
        +cell("Mặc định",pill(p.workForm,tone(p.workForm)),"dt-center")
        +cell("Hôm nay",pill(todayMode,tone(todayMode)),"dt-center")
        +cell("Vào ca",a&&a.checkIn?timeOf(a.checkIn):"Chưa vào ca",
          "dt-time"+(a&&a.checkIn?"":" muted"))
        +cell("Trạng thái",pill(st[0],st[1]),"dt-center")
        +actsCell(canEdit()
          ?[btn("Sửa hình thức mặc định của "+p.name,
              "mode-edit",personKey(p),"tinted","edit")]:[])
        +"</tr>";
    }).join("");
    var off=list.filter(function(p){
      return p.workForm==="Offline";}).length;
    return panel("cal","green","Hình thức mặc định",
      pill(list.length+(sale.length?" Sale":" nhân sự"),"grey"),
      searchBox("Tìm Sale…")
      +table("Bảng hình thức mặc định từng Sale",MODE_COLS,
        rows||blankRow(MODE_COLS,"Chưa có Sale nào"),
        totalRow(MODE_COLS,sale.length?"Sale":"người",list.length,
          "Mặc định: Offline "+off+" · còn lại "+(list.length-off)))
      +(!list.length?emptyNote(
        "Chưa có nhân sự Sale thật. Thêm nhân sự bộ phận Sale "
        +"kèm hình thức mặc định Offline/Online/Parttime.",
        canEdit()?"staff-add":"","Thêm nhân sự"):""));
  }

  var RENDER={"tong-quan":htmlTongQuan,"nhan-su":htmlNhanSu,
    "cham-cong":htmlChamCong,"lich":htmlLich,"nghi-phep":htmlNghiPhep,
    "hop-dong":htmlHopDong,"luong":htmlLuong,"ca-chuan":htmlCaChuan};

  function render(ctx){
    if(!kind())return;
    rendering=true;
    try{
      var hasData=ctx.people.length||ctx.att.length||ctx.leaves.length
        ||ctx.payroll.length||ctx.schedule.length;
      /* v21: HCNS rỗng/lỗi không xóa panel dữ liệu thật 0388 đã đổ. */
      if(hasData||!content.querySelector(".vt-detail-data,.vt-data-panel")){
        content.querySelectorAll(".vt-workflow-panel,.vt-detail-data,"
          +".vt-data-panel,.vt-ops-panel").forEach(function(el){el.remove();});
      }
      var host=content.querySelector(".vt-hr-host");
      if(!host){
        host=document.createElement("div");
        host.className="vt-hr-host";
        var head=content.querySelector(".page-head");
        if(hasData){
          Array.prototype.slice.call(content.children).forEach(function(ch){
            if(ch!==head&&!ch.classList.contains("vt-src-bar"))ch.remove();});
        }
        content.appendChild(host);
      }
      host.innerHTML=srcNote(ctx)+RENDER[kind()](ctx);
      bind(host,ctx);
      content.querySelectorAll(".page-head p,.page-head .sub,.src-tag")
        .forEach(function(el){
          if(/Chưa kết nối/.test(el.textContent))
            el.textContent=ctx.dataError
              ?"Dữ liệu thật chưa về được"
              :"Dữ liệu thật HCNS · cập nhật "+(ctx.updatedLabel||"");
        });
    }finally{
      setTimeout(function(){rendering=false;},60);
    }
  }
  var hrAuthRetry=function(){refresh(false);};
  function refresh(force){
    if(!document.body.classList.contains("authed")){
      if(window.vitotWhenAuthed)window.vitotWhenAuthed(hrAuthRetry);
      return;
    }
    if(!kind())return;
    var myKey=key(),mySeq=++seq;
    load(force).then(function(ctx){
      if(mySeq===seq&&key()===myKey)render(ctx);
    }).catch(function(err){
      if(key()!==myKey)return;
      var host=content.querySelector(".vt-hr-host");
      if(!host){host=document.createElement("div");
        host.className="vt-hr-host";content.appendChild(host);}
      host.innerHTML=emptyNote("HCNS chưa về được: "
        +(err.message||"lỗi kết nối"),"refresh","Thử lại");
      bind(host,cache||build({datasets:{}},{}));
    });
  }
  function reloadAfter(msg){
    cache=null;
    if(typeof toast==="function")toast("ok",msg);
    refresh(true);
    if(typeof window.vitotDataRefresh==="function")
      window.vitotDataRefresh();
  }
  function post(body,msg){
    return api("/api/workflow",body).then(function(){
      reloadAfter(msg);});
  }

  /* ---------- Form sửa lưu server ---------- */
  function fld(id,label,type,value,opts){
    var v=value==null?"":value;
    if(type==="select"){
      return '<div class="field"><label for="vt_hr_'+id+'">'+e(label)
        +'</label><select id="vt_hr_'+id+'">'
        +(opts||[]).map(function(o){
          return "<option"+(String(o)===String(v)?" selected":"")+">"
            +e(o)+"</option>";}).join("")+"</select></div>";
    }
    if(type==="textarea"){
      return '<div class="field"><label for="vt_hr_'+id+'">'+e(label)
        +'</label><textarea id="vt_hr_'+id+'" rows="3">'+e(v)
        +"</textarea></div>";
    }
    return '<div class="field"><label for="vt_hr_'+id+'">'+e(label)
      +'</label><input id="vt_hr_'+id+'" type="'+(type||"text")
      +'" value="'+e(v)+'"></div>';
  }
  function val(id){var el=document.getElementById("vt_hr_"+id);
    return el?String(el.value||"").trim():"";}
  function isoVal(s){var d=dparse(s);return d?iso(d):"";}
  function modal(title,sub,body,okLabel,onOk){
    if(typeof window.vitotRealModal!=="function"){
      if(typeof toast==="function")
        toast("err","Chưa mở được hộp thoại trên màn này.");return;}
    window.vitotRealModal(title,sub,
      '<div class="vt-hr-form">'+body+"</div>",okLabel,onOk);
  }
  function docChecks(missing){
    missing=missing||[];
    return '<div class="field vt-hr-doc"><label>Giấy tờ hồ sơ đã có</label>'
      +'<div class="vt-hr-checks">'
      +DOC_ITEMS.map(function(it,i){
        var has=!missing.some(function(m){
          return norm(m).indexOf(norm(it).replace(/^ban sao /,""))>=0
            ||norm(it).indexOf(norm(m))>=0;});
        return '<label><input type="checkbox" id="vt_hr_doc'+i+'"'
          +(has?" checked":"")+"> "+e(it)+"</label>";}).join("")
      +"</div></div>";
  }
  function docRead(){
    var missing=[];
    DOC_ITEMS.forEach(function(it,i){
      var el=document.getElementById("vt_hr_doc"+i);
      if(el&&!el.checked)missing.push(it);});
    return missing;
  }
  function deptOptions(ctx,cur){
    var set={};ctx.people.forEach(function(p){set[p.dept]=1;});
    ["Sale","Kho","Vận đơn","Ship","Thu ngân","Kế toán","HCNS","Admin"]
      .forEach(function(d){set[d]=1;});
    if(cur)set[cur]=1;
    return Object.keys(set).sort();
  }
  function staffForm(ctx,p){
    p=p||{name:"",dept:"Sale",role:"",phone:"",dob:"",address:"",
      gmail:"",joined:todayKey(),status:"Đang làm",workForm:"Offline",
      workTime:"08:30–18:00",contractType:"Xác định thời hạn",
      contractEnd:"",docMissing:DOC_ITEMS.slice(),docDue:"",base:""};
    modal(p.name?"Sửa nhân sự · "+p.name:"Thêm nhân sự",
      "Lưu hồ sơ lên máy chủ, Hợp đồng/Lương/Chấm công dùng chung",
      fld("name","Tên tài khoản nhân sự","text",p.name)
      +fld("dept","Bộ phận","select",p.dept,deptOptions(ctx,p.dept))
      +fld("role","Vai trò","text",p.role)
      +fld("phone","SĐT","tel",p.phone)
      +fld("dob","Ngày sinh","date",isoVal(p.dob))
      +fld("address","Địa chỉ","text",p.address)
      +fld("gmail","Gmail làm việc","email",p.gmail)
      +fld("joined","Ngày vào làm","date",isoVal(p.joined))
      +fld("status","Trạng thái","select",p.status,["Đang làm","Nghỉ việc"])
      +fld("workForm","Hình thức làm việc","select",p.workForm,MODES)
      +fld("workTime","Thời gian làm việc","text",p.workTime)
      +fld("contractType","Loại hợp đồng","select",p.contractType,CONTRACT_TYPES)
      +fld("contractEnd","Ngày hết hạn hợp đồng","date",isoVal(p.contractEnd))
      +docChecks(p.docMissing)
      +fld("docDue","Hạn bổ sung hồ sơ (nếu thiếu)","date",isoVal(p.docDue))
      +fld("base","Lương cơ bản (đ/tháng)","number",p.base||""),
      p.name?"Lưu nhân sự":"Thêm nhân sự",function(){
        var name=val("name"),role=val("role");
        if(!name||!role)throw new Error("Chưa đủ tên tài khoản và vai trò.");
        var missing=docRead();
        var staff={id:p.id||"",name:name,dept:val("dept"),role:role,
          phone:val("phone"),dob:val("dob"),address:val("address"),
          gmail:val("gmail").toLowerCase(),joined:val("joined"),
          employmentStatus:val("status"),status:val("status"),
          workForm:val("workForm"),defaultMode:val("workForm"),
          workTime:val("workTime"),contractType:val("contractType"),
          contractEnd:val("contractEnd"),
          doc:missing.length?"Thiếu "+missing.join(", "):"Đủ hồ sơ",
          docMissing:missing,docDue:missing.length?val("docDue"):"",
          baseSalary:num(val("base")),base:num(val("base"))};
        return post(Object.assign({action:"staff-upsert",staff:staff},staff),
          "Đã lưu nhân sự "+name+" trên máy chủ.");
      });
  }
  function contractForm(ctx,p,mode){
    var title=mode==="renew"?"Gia hạn hợp đồng · "+p.name
      :mode==="doc"?"Cập nhật hồ sơ · "+p.name
      :"Sửa hợp đồng · "+p.name;
    var body="";
    if(mode!=="doc"){
      body+=fld("contractType","Loại hợp đồng","select",
          p.contractType,CONTRACT_TYPES)
        +fld("contractEnd",mode==="renew"
          ?"Ngày hết hạn mới":"Ngày hết hạn hợp đồng",
          "date",isoVal(p.contractEnd));
    }
    if(mode!=="renew"){
      body+=docChecks(p.docMissing)
        +fld("docDue","Hạn bổ sung hồ sơ (nếu thiếu)","date",
          isoVal(p.docDue));
    }
    modal(title,"Lưu hợp đồng/hồ sơ lên máy chủ",body,"Lưu hợp đồng",
      function(){
        var missing=mode==="renew"?p.docMissing:docRead();
        var contract={staffId:p.id||"",id:p.id||"",name:p.name,
          dept:p.dept,role:p.role,
          contractType:mode==="doc"?p.contractType:val("contractType"),
          contractEnd:mode==="doc"?isoVal(p.contractEnd):val("contractEnd"),
          doc:missing.length?"Thiếu "+missing.join(", "):"Đủ hồ sơ",
          docMissing:missing,
          docDue:missing.length?(mode==="renew"?isoVal(p.docDue):val("docDue")):""};
        if(/Xác định|Thử việc|Cộng tác/.test(contract.contractType)
          &&!contract.contractEnd)
          throw new Error("Chưa chọn ngày hết hạn hợp đồng.");
        return post(Object.assign(
          {action:"contract-upsert",contract:contract},contract),
          "Đã lưu hợp đồng của "+p.name+".");
      });
  }
  function payForm(ctx,x){
    var isNew=!x;
    x=x||{id:"",name:"",dept:"",base:0,days:0,otH:0,lunchH:0,kpi:0,
      mgr:0,allow:0,advance:0,fine:0,bhxh:0,partH:0};
    var c=payCalc(ctx,x);
    var names=ctx.people.map(function(p){return p.name;});
    modal(isNew?"Nhập lương kỳ "+ctx.period:"Sửa lương · "+x.name,
      "Khóa tự lấy: (1) "+money(c.base)+" · (2) "+dec(c.days)
      +" ngày công · (4) "+dec(c.otH)+" giờ OT · (13) hiện tại "
      +money(c.total),
      (isNew?fld("name","Nhân viên","select",names[0]||"",names)
        :fld("name","Nhân viên","text",x.name))
      +fld("base","(1) Lương cơ bản (đ)","number",x.base||c.base||"")
      +fld("days","(2) Ngày công","number",x.days||c.days||"")
      +fld("otH","(4) Giờ OT đã duyệt","number",x.otH||c.otH||"")
      +fld("lunchH","(5) Số giờ trực trưa","number",x.lunchH||0)
      +fld("kpi","(7) KPI thưởng doanh thu (đ)","number",x.kpi||0)
      +fld("mgr","(8) Đánh giá của quản lí (đ)","number",x.mgr||0)
      +fld("allow","(9) Phụ cấp (đ)","number",x.allow||0)
      +fld("advance","(10) Tạm ứng (đ)","number",x.advance||0)
      +fld("fine","(11) Phạt âm kho/quỹ (đ)","number",x.fine||0)
      +fld("bhxh","(12) BHXH (đ)","number",x.bhxh||0)
      +fld("partH","Giờ Parttime tính lương","number",x.partH||0),
      "Lưu lương",function(){
        var name=val("name");
        if(!name)throw new Error("Chưa chọn nhân viên.");
        var person=ctx.people.filter(function(p){
          return p.name===name;})[0];
        var row={id:x.id||(person?person.id:""),staffId:person?person.id:"",
          name:name,dept:person?person.dept:x.dept,period:ctx.period,
          base:num(val("base")),days:num(val("days")),
          otH:num(val("otH")),lunchH:num(val("lunchH")),
          kpi:num(val("kpi")),mgr:num(val("mgr")),allow:num(val("allow")),
          advance:num(val("advance")),fine:num(val("fine")),
          bhxh:num(val("bhxh")),partH:num(val("partH"))};
        var calc=payCalc(ctx,Object.assign({},x,row));
        row.dayPay=calc.dayPay;row.otPay=calc.otPay;
        row.partPay=calc.partPay;row.total=calc.total;
        return post(Object.assign(
          {action:"payroll-upsert",period:ctx.period,payroll:row},row),
          "Đã lưu lương "+name+" · (13) TỔNG TIỀN "+money(calc.total)+".");
      });
  }
  function payClose(ctx){
    if(ctx.locked){
      if(typeof toast==="function")
        toast("err","Lương kỳ "+ctx.period+" đã chốt rồi.");return;}
    var rows=payRows(ctx).map(function(x){
      var c=payCalc(ctx,x);
      return Object.assign({},x,{base:c.base,days:c.days,
        dayPay:c.dayPay,otH:c.otH,otPay:c.otPay,partPay:c.partPay,
        total:c.total,period:ctx.period});});
    var total=rows.reduce(function(t,r){return t+r.total;},0);
    modal("Chốt lương kỳ "+ctx.period,
      "Bảng lương "+rows.length+" người · (13) TỔNG TIỀN "
      +money(total)+" · chốt xong khóa sửa lương",
      fld("note","Ghi chú chốt kỳ (nếu có)","textarea",""),
      "Chốt lương kỳ",function(){
        return post({action:"payroll-close",period:ctx.period,
          rows:rows,total:total,count:rows.length,note:val("note")},
          "Đã chốt lương kỳ "+ctx.period+" · "+money(total)+".");
      });
  }
  function modeForm(ctx,p){
    modal("Hình thức mặc định · "+p.name,
      "Đăng ký theo ngày thắng mặc định, lưu lên máy chủ",
      fld("mode","Hình thức mặc định","select",p.workForm,MODES)
      +fld("workTime","Giờ làm","text",p.workTime),
      "Lưu hình thức",function(){
        return post({action:"default-mode-set",staffId:p.id||"",
          name:p.name,dept:p.dept,mode:val("mode"),
          defaultMode:val("mode"),workTime:val("workTime")},
          "Đã lưu hình thức mặc định của "+p.name+".");
      });
  }
  function leaveForm(ctx){
    var names=ctx.people.map(function(p){return p.name;});
    modal("Tạo đơn nghỉ phép","HCNS/Admin duyệt, nghỉ từ 3 ngày Giám đốc duyệt",
      fld("name","Nhân viên","select",names[0]||"",names)
      +fld("from","Từ ngày","date",todayKey())
      +fld("to","Đến ngày","date",todayKey())
      +fld("reason","Lý do xin nghỉ","textarea",""),
      "Gửi đơn nghỉ",function(){
        var name=val("name"),from=val("from"),to=val("to")||from;
        if(!name||!from)throw new Error("Chưa đủ nhân viên/ngày nghỉ.");
        var person=ctx.people.filter(function(p){
          return p.name===name;})[0];
        var a=dparse(from),b=dparse(to);
        var days=a&&b?Math.max(1,Math.round((b-a)/86400000)+1):1;
        return post({action:"leave-create",name:name,
          dept:person?person.dept:"",from:from,to:to,days:days,
          reason:val("reason"),
          title:"Nghỉ phép "+name+" "+dmy(from)
            +(to!==from?" – "+dmy(to):""),
          detail:val("reason")},
          "Đã gửi đơn nghỉ của "+name+", chờ duyệt.");
      });
  }
  function leaveDecide(ctx,l,approve){
    modal(approve?"Duyệt đơn nghỉ":"Từ chối đơn nghỉ",
      l.name+" · "+dmy(l.from)
        +(l.to!==l.from?" – "+dmy(l.to):"")+" · "+dec(l.days)
        +" ngày · "+l.reason,
      approve?fld("reason","Ghi chú duyệt (nếu có)","textarea","")
        :fld("reason","Lý do từ chối (bắt buộc)","textarea",""),
      approve?"Duyệt đơn":"Từ chối đơn",function(){
        if(!approve&&!val("reason"))
          throw new Error("Từ chối bắt buộc ghi lý do.");
        return post({action:"leave-decide",id:l.id,approve:approve,
          reason:val("reason")},
          (approve?"Đã duyệt":"Đã từ chối")+" đơn nghỉ của "+l.name+".");
      });
  }

  function bind(host,ctx){
    var q=host.querySelector("[data-vt-hr-q]");
    if(q)q.addEventListener("input",function(){
      ui.q=q.value;
      var pos=q.selectionStart;
      render(ctx);
      var nq=content.querySelector("[data-vt-hr-q]");
      if(nq){nq.focus();try{nq.setSelectionRange(pos,pos);}catch(x){}}
    });
    host.querySelectorAll("[data-vt-hr-act]").forEach(function(b){
      b.addEventListener("click",function(){
        var act=b.getAttribute("data-vt-hr-act");
        var arg=b.getAttribute("data-vt-hr-arg")||"";
        var person=ctx.people.filter(function(p){
          return personKey(p)===arg;})[0];
        if(act==="refresh"){cache=null;refresh(true);}
        else if(act==="filter"){ui.filter=arg;render(ctx);}
        else if(act==="pay-dept"){ui.dept=arg;render(ctx);}
        else if(act==="week"){
          ui.weekOff=arg==="0"?0:ui.weekOff+Number(arg);render(ctx);}
        else if(act==="detail"){
          ui.open=ui.open===arg?"":arg;render(ctx);}
        else if(act==="go-dept"){
          ui.filter=arg;
          if(typeof go==="function")go("nhan-su");}
        else if(act==="staff-add")staffForm(ctx,null);
        else if(act==="staff-edit"&&person)staffForm(ctx,person);
        else if(act==="contract-add"){
          if(ctx.people.length)contractForm(ctx,ctx.people[0],"edit");
          else staffForm(ctx,null);}
        else if(act==="contract-edit"&&person)
          contractForm(ctx,person,"edit");
        else if(act==="contract-renew"&&person)
          contractForm(ctx,person,"renew");
        else if(act==="doc-edit"&&person)contractForm(ctx,person,"doc");
        else if(act==="pay-add")payForm(ctx,null);
        else if(act==="pay-edit"){
          var x=payRows(ctx).filter(function(r){
            return (r.id||r.name)===arg;})[0];
          if(x)payForm(ctx,x);}
        else if(act==="pay-close")payClose(ctx);
        else if(act==="mode-edit"&&person)modeForm(ctx,person);
        else if(act==="leave-add")leaveForm(ctx);
        else if(act==="leave-ok"||act==="leave-no"){
          var l=ctx.leaves.filter(function(v){return v.id===arg;})[0];
          if(l)leaveDecide(ctx,l,act==="leave-ok");}
      });
    });
  }

  /* Nút đầu trang demo Thêm nhân sự/Chốt lương kỳ đi đường thật */
  document.addEventListener("click",function(ev){
    if(!kind())return;
    var b=ev.target.closest?ev.target.closest("[data-act]"):null;
    if(!b)return;
    var act=b.getAttribute("data-act");
    if(act!=="kt-add-staff"&&act!=="kt-payroll"
      &&act!=="hr-remind-all-contract")return;
    ev.preventDefault();ev.stopPropagation();
    load(false).then(function(ctx){
      if(act==="kt-add-staff")staffForm(ctx,null);
      else if(act==="kt-payroll")payClose(ctx);
      else{ui.filter="sap-het";render(ctx);
        if(typeof toast==="function")toast("ok",
          "Đang lọc hợp đồng sắp hết hạn để xử lí.");}
    });
  },true);

  /* Lớp 0388/0389 chạy async có thể đổ panel thô/ghi đè bảng
     sau lớp này: gỡ panel thô, thân màn bị ghi đè thì vẽ lại
     từ cache (không gọi mạng thêm). */
  if(window.MutationObserver){
    var obs=new MutationObserver(function(muts){
      if(!kind()||rendering)return;
      var dirty=false;
      muts.forEach(function(m){
        var t=m.target;
        if(t&&t.closest&&t.closest(
          ".vt-workflow-panel,.vt-detail-data,.vt-data-panel,.vt-ops-panel"))
          dirty=true;
        else if(t&&t.closest&&t.closest(".vt-hr-host"))dirty=true;
        /* v21: panel chèn sau nằm ở addedNodes, không ở target. */
        (m.addedNodes||[]).forEach(function(n){
          if(n.nodeType!==1)return;
          if(n.matches&&n.matches(
            ".vt-workflow-panel,.vt-detail-data,.vt-data-panel,.vt-ops-panel"))
            dirty=true;
          if(n.querySelector&&n.querySelector(
            ".vt-workflow-panel,.vt-detail-data,.vt-data-panel,.vt-ops-panel"))
            dirty=true;
        });
      });
      if(!dirty)return;
      clearTimeout(mutTimer);
      mutTimer=setTimeout(function(){
        if(kind()&&cache&&!rendering
          &&(cache.people.length||cache.att.length||cache.leaves.length
            ||cache.payroll.length||cache.schedule.length))render(cache);
      },250);
    });
    obs.observe(content,{childList:true,subtree:true,characterData:true});
  }

  var prevRender=renderScreen;
  renderScreen=function(opts){
    var out=prevRender(opts);
    if(key()!==lastKey){
      lastKey=key();ui={q:"",filter:"all",open:"",weekOff:0,dept:"all"};
    }
    setTimeout(function(){refresh(false);},120);
    return out;
  };
  window.renderScreen=renderScreen;
  window.vitotHrRefresh=function(){cache=null;refresh(true);};
  /* Shape kỳ vọng từ server (báo đội server song song):
     GET /api/data?keys=hr.people,hr.attendance,hr.leave,
       hr.contracts,hr.payroll,hr.schedule
       -> {ok,sources:[{name,ok}],updatedLabel,datasets:{
         "hr.people":{rows:[{id,name,dept,role,phone,dob,
           address,gmail,joined,employmentStatus,workForm/
           defaultMode,workTime,baseSalary,contractType,
           contractEnd,doc,docMissing[],docDue,editedBy,
           editedAt}],total,active,byDept},
         "hr.attendance":{rows:[{staffId,name,dept,date,
           checkIn,checkOut,mode,status,otH,note}],today},
         "hr.leave":{rows:[{id,name,dept,from,to,days,reason,
           status:"Chờ duyệt|Đã duyệt|Từ chối",by}]},
         "hr.contracts":{rows:[{staffId,name,dept,contractType,
           contractEnd,doc,docMissing[],docDue}]},
         "hr.payroll":{period:"MM/YYYY",locked,lockedBy,
           lockedAt,config:{stdDays,otRate,lunchRate,partRate},
           rows:[{id,name,dept,base,days,dayPay,otH,lunchH,
           otPay,kpi,mgr,allow,advance,fine,bhxh,partH,partPay,
           total,editedBy,editedAt}]},
         "hr.schedule":{rows:[{name,dept,date,mode,shift}],
           defaults:{ "<tên>":{mode,workTime} }}}}
     GET /api/workflow -> thêm leaves[] (id,title,detail,state,
       createdBy,dept + name/from/to/days/reason nếu có),
       schedule[], attendance[], defaultModes{}, payrollHours
       giữ nguyên mảng payroll cũ vẫn đọc được.
     POST /api/workflow actions: staff-upsert{staff{...},...flat},
       contract-upsert{contract{...},...flat},
       payroll-upsert{period,payroll{...13 cột},...flat},
       payroll-close{period,rows[],total,count,note},
       default-mode-set{name,dept,mode,defaultMode,workTime},
       leave-decide{id,approve,reason} (kể cả đơn hr.leave),
       leave-create{name,dept,from,to,days,reason,title,detail}.
     Thiếu khóa nào client hiện bảng trống đúng cột + nút nhập,
     không bịa số. */
  window.VITOT_HR_SHAPE={
    dataKeys:KEYS.split(","),
    workflowActions:["staff-upsert","contract-upsert","payroll-upsert",
      "payroll-close","default-mode-set","leave-decide","leave-create"]};
})();
