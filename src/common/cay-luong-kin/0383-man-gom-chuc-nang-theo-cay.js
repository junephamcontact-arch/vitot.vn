"use strict";
(function(){
"use strict";
var PALETTE=["#159947","#E8A317","#2E7FC2","#7A5FA6","#D96C06",
  "#0F766E","#C2453D","#57B06B"];
function esc2(s){ return (typeof esc==="function")?esc(s):
  String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;",
      "'":"&#39;"}[c]; }); }
function txt(el){ return el?el.textContent.trim()
  .replace(/\s+/g," "):""; }

/* ---------- Đọc số định dạng Việt Nam từ chữ đang hiển thị --- */
function parseNum(raw){
  if(raw==null) return null;
  var s=String(raw).trim().replace(/\s+/g," ");
  if(!s||/chưa|không có|—|^-$/.test(s.toLowerCase())) return null;
  var m=s.match(/(-|−)?\s*(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)\s*(đơn|đề xuất|mặt hàng|phiếu|việc|lead|người|hồ sơ|chiến dịch|kg|con|MB|GB|giờ|ngày|ca|mục|Sale|đ|%|\/\s*\d+)?/i);
  if(!m) return null;
  var v=parseFloat(m[2].replace(/\./g,"").replace(",","."));
  if(m[1]) v=-v;
  var unit=(m[3]||"").replace(/\s+/g,"");
  return {v:v,unit:unit,raw:s};
}
function unitClass(u){
  if(u==="đ") return "money";
  if(u==="%") return "pct";
  if(u&&u.charAt(0)==="/") return "ratio";
  return "count";
}
function fmtNum(v){
  var neg=v<0; v=Math.abs(v);
  var s=(Math.round(v*100)/100).toLocaleString("vi-VN",
    {maximumFractionDigits:2});
  return (neg?"−":"")+s;
}
function fmtVal(v,unit){
  if(unit==="đ"){
    if(typeof fmtMoney==="function") return fmtMoney(Math.round(v));
    return fmtNum(v)+"đ";
  }
  if(unit==="%") return fmtNum(v)+"%";
  return fmtNum(v)+(unit?" "+unit:"");
}
function fmtShort(v,unit){
  var a=Math.abs(v),sign=v<0?"−":"";
  if(unit==="đ"){
    if(a>=1e9) return sign+fmtNum(a/1e9)+" tỷ";
    if(a>=1e7) return sign+Math.round(a/1e6)+"tr";
    if(a>=1e6) return sign+fmtNum(a/1e6)+"tr";
    if(a>=1e3) return sign+fmtNum(a/1e3)+"k";
    return fmtVal(v,unit);
  }
  if(a>=1e6) return sign+fmtNum(a/1e6)+"tr";
  if(a>=1e4) return sign+fmtNum(a/1e3)+"k";
  return fmtVal(v,unit);
}

/* ---------- Nguồn dữ liệu từ màn đang hiển thị -------------- */
function kpiData(root){
  var out=[];
  root.querySelectorAll(".kpi-grid .kpi,.qt-dash-grid .kpi")
    .forEach(function(k){
      var lbl=txt(k.querySelector(".lbl"));
      var numEl=k.querySelector(".num");
      var p=parseNum(txt(numEl));
      if(!lbl||!p) return;
      out.push({label:lbl,v:p.v,unit:p.unit,raw:txt(numEl),
        cls:unitClass(p.unit)});
    });
  return out;
}
function cellNum(td){
  var t=txt(td);
  if(t.length>26) return null;
  if(!/^(-|−)?\s*\d/.test(t)) return null;
  var p=parseNum(t);
  if(!p) return null;
  /* Ô phải chủ yếu là số + đơn vị, không phải mã/ngày/giờ */
  var rest=t.replace(/(-|−)?\s*[\d.,]+/,"")
    .replace(/(đơn|đề xuất|mặt hàng|phiếu|việc|lead|người|hồ sơ|kg|con|MB|GB|giờ|ngày|ca|mục|Sale|đ|%|\/\s*\d+)/gi,"")
    .trim();
  if(rest.length>2) return null;
  if(/^\d{1,2}[:/]\d{2}/.test(t)) return null;
  return p;
}
function tableCandidates(root){
  var tables=[];
  root.querySelectorAll("table.dt-table,table.sm-table,"
    +"table.vt-audit-table,table.kpi-param-table")
    .forEach(function(t){
      if(t.closest(".vt-rchart")) return;
      var heads=[].map.call(t.querySelectorAll("thead th"),
        function(th){ return txt(th); });
      var rows=[].filter.call(t.querySelectorAll("tbody tr"),
        function(tr){ return tr.querySelectorAll("td").length>=2; });
      if(heads.length<2||rows.length<2) return;
      tables.push({el:t,heads:heads,rows:rows});
    });
  return tables;
}
function tableSeries(root,colRe){
  var best=null;
  tableCandidates(root).forEach(function(tb){
    tb.heads.forEach(function(h,ci){
      if(ci===0) return;
      if(/thao tác|trạng thái|hình thức|ghi chú|địa chỉ|sđt|gmail/i
        .test(h)) return;
      if(colRe&&!colRe.test(h)) return;
      var pts=[],numeric=0;
      tb.rows.forEach(function(tr){
        var tds=tr.querySelectorAll("td");
        var label=txt(tds[0].querySelector("b")||tds[0]);
        if(/^tổng/i.test(label)) return;
        var p=tds[ci]?cellNum(tds[ci]):null;
        if(p){ numeric++;
          pts.push({label:label.slice(0,44),v:p.v,unit:p.unit,
            raw:txt(tds[ci])}); }
      });
      if(numeric>=2){
        var timeN=pts.filter(function(p){
          return isTimeLabel(p.label); }).length;
        var score=numeric*2
          +(timeN>=Math.ceil(pts.length/2)?60:0)
          +(h.indexOf("/")>=0?-8:0)
          +(colRe&&h.length<=14?3:0);
        if(!best||score>best.score)
          best={col:h,pts:pts,totalRows:tb.rows.length,
            score:score};
      }
    });
  });
  return best;
}
function tableGroup(root,colRe){
  var found=null;
  tableCandidates(root).forEach(function(tb){
    if(found) return;
    tb.heads.forEach(function(h,ci){
      if(found||!colRe.test(h)) return;
      var counts={};
      tb.rows.forEach(function(tr){
        var td=tr.querySelectorAll("td")[ci];
        var v=td?txt(td.querySelector(".pill")
          ||td.querySelector("b")||td):"";
        if(v&&v.length<=40) counts[v]=(counts[v]||0)+1;
      });
      var pts=Object.keys(counts).map(function(k){
        return {label:k,v:counts[k],unit:"",raw:String(counts[k])};
      }).sort(function(a,b){return b.v-a.v;});
      if(pts.length>=2) found={col:h,pts:pts};
    });
  });
  return found;
}
function tableColSums(root,cols){
  var tb=tableCandidates(root)[0];
  if(!tb) return null;
  var pts=[];
  cols.forEach(function(name){
    var ci=tb.heads.findIndex(function(h){
      return h.toLowerCase()===name.toLowerCase(); });
    if(ci<0) return;
    var sum=0,any=false;
    tb.rows.forEach(function(tr){
      var p=cellNum(tr.querySelectorAll("td")[ci]);
      if(p){ sum+=p.v; any=true; }
    });
    if(any) pts.push({label:name,v:sum,unit:"đơn",
      raw:fmtVal(sum,"đơn")});
  });
  return pts.length>=2?{col:"Kết quả giao",pts:pts}:null;
}
/* v2.201226.73 (June 21/12/2026): biểu đồ Giám sát Ship chỉ
   đơn ĐÃ XÁC NHẬN kết quả trong kỳ ngày đang chọn
   (ĐÃ NHẬN/HỦY/HOÀN/HOÀN 1 PHẦN). Đơn chưa xác nhận
   (Đã gửi hàng/Hủy giữ/Đang giữ) không vào danh sách biểu đồ;
   bảng vận hành bên dưới vẫn giữ đủ để điều phối. */
function confirmedShipSeries(root){
  var tb=tableCandidates(root).filter(function(x){
    return x.heads.some(function(h){
      return h.toLowerCase()==="đã nhận"; });
  })[0];
  if(!tb) return null;
  var cols=["ĐÃ NHẬN","HỦY","HOÀN","HOÀN 1 PHẦN"].map(function(name){
    return tb.heads.findIndex(function(h){
      return h.toLowerCase()===name.toLowerCase(); });
  }).filter(function(ci){ return ci>=0; });
  if(cols.length<2) return null;
  var pts=[];
  tb.rows.forEach(function(tr){
    var tds=tr.querySelectorAll("td");
    var label=txt(tds[0].querySelector("b")||tds[0]);
    if(!label||/^tổng/i.test(label)) return;
    var v=0;
    cols.forEach(function(ci){
      var p=tds[ci]?cellNum(tds[ci]):null;
      if(p) v+=p.v;
    });
    if(v>0) pts.push({label:label.slice(0,44),v:v,unit:"đơn",
      raw:fmtVal(v,"đơn")});
  });
  pts.sort(function(a,b){ return b.v-a.v; });
  return {col:"Đơn đã xác nhận",pts:pts};
}
function saleShareSeries(root){
  var rows=[].slice.call(root.querySelectorAll("[data-report-table] tbody tr[data-rev],table.dt-table tbody tr[data-rev]"));
  var pts=[],seen={};
  rows.forEach(function(tr){
    var label=txt(tr.querySelector("td b")||tr.querySelector("td"));
    var rev=Number(tr.getAttribute("data-rev")||0);
    if(!label||seen[label]||!(rev>0)) return;
    seen[label]=1; pts.push({label:label,v:rev,unit:"đ",raw:fmtVal(rev,"đ")});
  });
  if(pts.length<2&&typeof state!=="undefined"&&Array.isArray(state.salePeople)){
    pts=state.salePeople.filter(function(p){return p.today&&p.today.reported&&Number(p.today.rev)>0;})
      .map(function(p){return {label:p.name,v:Number(p.today.rev),unit:"đ",raw:fmtVal(Number(p.today.rev),"đ")};});
  }
  var total=pts.reduce(function(t,p){return t+p.v;},0);
  if(!total||pts.length<2) return null;
  pts.sort(function(a,b){return b.v-a.v;});
  pts.forEach(function(p){ p.raw=fmtVal(p.v,"đ")+" · "+fmtNum(p.v/total*100)+"% tổng"; });
  return {pts:pts,total:total};
}
function statusData(root){
  var counts={},total=0;
  root.querySelectorAll(".pill").forEach(function(p){
    if(p.closest(".page-head,.vt-rchart,.filter-row")) return;
    var t=txt(p);
    if(!t||t.length>34||/^\d/.test(t)
      ||/\d{2}\/\d{2}|đ$/.test(t)) return;
    if(/^còn \d+ ngày$/i.test(t)) t="Còn hạn hợp đồng";
    else if(/^thiếu\b/i.test(t)) t="Thiếu hồ sơ";
    else if(/^sắp hết hạn/i.test(t)) t="Sắp hết hạn";
    counts[t]=(counts[t]||0)+1; total++;
  });
  var pts=Object.keys(counts).map(function(k){
    return {label:k,v:counts[k],unit:"",raw:String(counts[k])};
  }).sort(function(a,b){return b.v-a.v;});
  if(total<2||pts.length<2) return null;
  if(pts.length>8){
    var rest=pts.slice(7).reduce(function(t,p){return t+p.v;},0);
    pts=pts.slice(0,7);
    pts.push({label:"Khác",v:rest,unit:"",raw:String(rest)});
  }
  return {col:"Trạng thái",pts:pts,total:total};
}
function rowsData(root){
  var pts=[];
  root.querySelectorAll(".snap-line>span").forEach(function(sp){
    var t=txt(sp),m=t.match(/^(.*?)\s+((-|−)?[\d.,]+\s*(?:đơn|phiếu|việc|lead|kg|đ|%)?)$/);
    if(!m) return;
    var p=parseNum(m[2]);
    if(p) pts.push({label:m[1].slice(0,44),v:p.v,unit:p.unit,
      raw:m[2]});
  });
  if(pts.length>=2){
    var g0={};
    pts.forEach(function(p){
      var c=unitClass(p.unit); (g0[c]=g0[c]||[]).push(p); });
    var b0=Object.keys(g0).sort(function(a,b){
      return g0[b].length-g0[a].length; })[0];
    if(g0[b0].length>=2) return g0[b0];
  }
  pts=[];
  root.querySelectorAll(".panel .row,.d-row").forEach(function(r){
    var amt=r.querySelector(".r-amt")||r.querySelector("b");
    var main=r.querySelector(".r-main b,.r-main span,span");
    if(!amt||!main||amt===main) return;
    var p=cellNum(amt)||parseNum(txt(amt));
    if(!p||txt(amt).length>26) return;
    var lbl=txt(main);
    if(lbl&&lbl!==txt(amt))
      pts.push({label:lbl.slice(0,44),v:p.v,unit:p.unit,
        raw:txt(amt)});
  });
  /* Chỉ giữ nhóm cùng loại đơn vị lớn nhất để không so lệch */
  if(pts.length>=2){
    var groups={};
    pts.forEach(function(p){
      var c=unitClass(p.unit);
      (groups[c]=groups[c]||[]).push(p);
    });
    var best=Object.keys(groups).sort(function(a,b){
      return groups[b].length-groups[a].length; })[0];
    if(groups[best].length>=2) return groups[best].slice(0,8);
  }
  return null;
}
function heroData(root){
  var sub=root.querySelector(".hero .h-sub");
  if(!sub) return null;
  var pts=[];
  var parts=[].map.call(sub.querySelectorAll("span"),
    function(sp){ return txt(sp); });
  if(!parts.length) parts=txt(sub).split("·");
  parts.forEach(function(part){
    var p=parseNum(part);
    if(!p) return;
    var lbl=part.replace(/(-|−)?\s*[\d.,]+\s*(đơn|phiếu|việc|lead|kg|đ|%)?/i,"")
      .trim();
    if(lbl) pts.push({label:lbl.charAt(0).toUpperCase()
      +lbl.slice(1),v:p.v,unit:p.unit,raw:part.trim()});
  });
  var counts=pts.filter(function(p){
    return unitClass(p.unit)==="count"; });
  return counts.length>=2?counts:null;
}
function cardsData(root,unit){
  var pts=[];
  root.querySelectorAll(".cards .stock-card,.cards .item-card,"
    +".cards>*").forEach(function(c){
    var nameEl=c.querySelector("b,h3,h4");
    var name=txt(nameEl);
    var pillEl=c.querySelector(".pill");
    if(pillEl&&name) name=name.replace(txt(pillEl),"").trim();
    var m=txt(c).match(/(-|−)?\s*([\d.,]+)\s*(kg|con)\b/);
    if(!name||!m) return;
    if(unit&&m[3]!==unit) return;
    var p=parseNum(m[0]);
    if(p) pts.push({label:name.slice(0,40),v:p.v,unit:p.unit,
      raw:m[0].trim()});
  });
  return pts.length>=2?pts:null;
}

/* ---------- Vẽ biểu đồ -------------------------------------- */
function dateKey(s){
  var m=String(s).match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/);
  if(!m) return 0;
  return (m[3]?+m[3]:2026)*10000+(+m[2])*100+(+m[1]);
}
function isTimeLabel(s){
  return /^\d{1,2}\/\d{1,2}|thứ|tuần|tháng|^\d{4}-\d{2}|hôm nay|hôm qua/i
    .test(s);
}
function trendNote(pts,unit){
  if(pts.length<2) return "";
  var a=pts[0],b=pts[pts.length-1];
  if(!a.v) return "";
  var d=(b.v-a.v)/Math.abs(a.v)*100;
  return "So với "+esc2(a.label)+": <b>"
    +(d>=0?"tăng ":"giảm ")+fmtNum(Math.abs(d))+"%</b> ("
    +esc2(fmtVal(a.v,unit))+" → "+esc2(fmtVal(b.v,unit))+").";
}
function maxNote(pts,unit){
  var m=pts.slice().sort(function(x,y){
    return Math.abs(y.v)-Math.abs(x.v); })[0];
  return m?"Cao nhất: <b>"+esc2(m.label)+"</b> · "
    +esc2(fmtVal(m.v,m.unit||unit))+".":"";
}
function hbarHTML(pts,unit){
  var max=Math.max.apply(null,pts.map(function(p){
    return Math.abs(p.v); }).concat([1]));
  return '<div class="vt-hbars">'+pts.map(function(p,i){
    var pct=Math.max(2,Math.abs(p.v)/max*100);
    var cls=p.v<0?" neg":(i===0&&pts.length>2?"":"");
    return '<div class="vt-hbar'+cls+'">'
      +'<span class="vt-hbar-lbl">'+esc2(p.label)+'</span>'
      +'<span class="vt-hbar-val">'+esc2(p.raw||fmtVal(p.v,p.unit||unit))
      +'</span><span class="vt-hbar-track" role="img" '
      +'aria-label="'+esc2(p.label+": "+fmtVal(p.v,p.unit||unit))
      +'" data-tip="'+esc2(p.label+": "+fmtVal(p.v,p.unit||unit))
      +'"><i class="vt-hbar-fill" style="width:'
      +pct.toFixed(1)+'%"></i></span></div>';
  }).join("")+"</div>";
}
function shortDate(s){
  var m=String(s).match(/(\d{1,2})\/(\d{1,2})/);
  return m?m[1]+"/"+m[2]:s;
}
function colHTML(pts,unit){
  var max=Math.max.apply(null,pts.map(function(p){
    return Math.abs(p.v); }).concat([1]));
  var peak=pts.reduce(function(mi,p,i){
    return Math.abs(p.v)>Math.abs(pts[mi].v)?i:mi; },0);
  var desc=pts.map(function(p){
    return p.label+" "+fmtVal(p.v,p.unit||unit); }).join("; ");
  return '<div class="vt-cols" role="img" aria-label="'
    +esc2(desc)+'">'+pts.map(function(p,i){
      var h=Math.max(3,Math.abs(p.v)/max*150);
      return '<div class="vt-col'+(p.v<0?" neg":"")
        +(i===peak?" peak":"")+'" aria-hidden="true" data-tip="'
        +esc2(p.label+": "+fmtVal(p.v,p.unit||unit))+'">'
        +'<span class="vt-col-val">'+esc2(fmtShort(p.v,p.unit||unit))
        +'</span><span class="vt-col-bar" style="height:'
        +h.toFixed(0)+'px"></span><span class="vt-col-lbl">'
        +esc2(shortDate(p.label))+"</span></div>";
    }).join("")+'</div><div class="vt-cols-axis"></div>';
}
function statusColor(label,i){
  var s=label.toLowerCase();
  if(/đã|xong|còn hàng|khớp|đúng|thành công|đang làm|hoạt động tốt/.test(s))
    return "#159947";
  if(/chờ|sắp|cần|chưa|đang|mới|theo dõi/.test(s)) return "#E8A317";
  if(/hủy|hết|lỗi|thiếu|quá|hoàn|nghỉ|chênh|không/.test(s))
    return "#C2453D";
  return PALETTE[i%PALETTE.length];
}
function donutHTML(pts,unit,centerLbl){
  if(pts.length>7){
    var rest=pts.slice(6).reduce(function(t,p){
      return t+Math.max(0,p.v); },0);
    pts=pts.slice(0,6).concat([{label:"Khác",v:rest,
      unit:pts[0].unit,raw:String(rest)}]);
  }
  var total=pts.reduce(function(t,p){return t+Math.max(0,p.v);},0);
  if(!total) return "";
  var circ=2*Math.PI*54,off=0;
  var segs=pts.map(function(p,i){
    var len=Math.max(0,p.v)/total*circ;
    var seg='<circle class="vt-donut-seg" cx="80" cy="80" r="54" '
      +'stroke="'+statusColor(p.label,i)+'" stroke-dasharray="'
      +len.toFixed(1)+" "+(circ-len).toFixed(1)
      +'" stroke-dashoffset="'+(-off).toFixed(1)+'"><title>'
      +esc2(p.label+" "+fmtVal(p.v,p.unit||unit)+" · "
        +fmtNum(p.v/total*100)+"%")+"</title></circle>";
    off+=len; return seg;
  }).join("");
  var top=pts.slice().sort(function(a,b){return b.v-a.v;})[0];
  var desc=pts.map(function(p){
    return p.label+" "+fmtNum(p.v/total*100)+"%"; }).join(", ");
  return '<div class="vt-donut-wrap"><div class="vt-donut-box">'
    +'<svg class="vt-donut" viewBox="0 0 160 160" role="img" '
    +'aria-label="'+esc2(desc)+'">'
    +'<circle class="vt-donut-bg" cx="80" cy="80" r="54"/>'
    +segs+"</svg>"
    +'<div class="vt-donut-center"><b>'
    +esc2(fmtNum(top.v/total*100)+"%")+"</b><span>"
    +esc2(centerLbl||top.label)+"</span></div></div>"
    +'<ul class="vt-donut-legend">'+pts.map(function(p,i){
      return '<li><span class="vt-donut-dot" style="background:'
        +statusColor(p.label,i)+'" aria-hidden="true"></span>'
        +"<span>"+esc2(p.label)+"</span><b>"
        +esc2(fmtVal(p.v,p.unit||unit)+" · "
          +fmtNum(p.v/total*100)+"%")+"</b></li>";
    }).join("")+"</ul></div>";
}
function progHTML(pts){
  return '<div class="vt-prows">'+pts.map(function(p){
    var pct=p.unit==="%"?p.v:
      (p.unit&&p.unit.charAt(0)==="/"
        ?p.v/parseFloat(p.unit.slice(1))*100:p.v);
    pct=Math.max(0,Math.min(100,pct));
    return '<div class="vt-prow"><span class="vt-hbar-lbl">'
      +esc2(p.label)+'</span><span class="vt-hbar-val">'
      +esc2(p.raw||fmtVal(p.v,p.unit))+"</span>"
      +'<span class="vt-hbar-track" role="img" aria-label="'
      +esc2(p.label+" "+(p.raw||fmtVal(p.v,p.unit)))
      +'"><i class="vt-hbar-fill" style="width:'
      +pct.toFixed(1)+'%"></i></span></div>';
  }).join("")+"</div>";
}

/* ---------- Cấu hình từng màn báo cáo / tổng quan ----------- */
/* [tiêu đề, mô tả, nguồn, kiểu, cột] nguồn: table|status|kpi|
   kpi-count|kpi-money|kpi-pct|rows|hero|cards|group|sums      */
var CFG={
 "admin:doanh-thu-3-luong":["Doanh thu theo ngày","Cột theo ngày trong kỳ đang chọn · tiền đầy đủ ở bảng chi tiết","table","col",/doanh thu$/i],
 "admin:kiem-soat-ngoai-le":["Ngoại lệ theo hạng mục","Số việc ngoại lệ đang mở","table","hbar",null],
 "admin:phe-duyet":["Phê duyệt theo trạng thái","Tỉ trọng việc chờ và đã xử lí","status","donut",null],
 "admin:kd-sale":["Doanh thu Sale theo % tổng","Tỉ trọng doanh thu từng Sale trong tổng đội · mẫu số: tổng doanh thu các Sale đã nộp","sale-share","hbar",null],
 "admin:bao-cao-sale":["Doanh thu Sale theo % tổng","Tỉ trọng doanh thu từng Sale trong tổng đội · mẫu số: tổng doanh thu các Sale đã nộp","sale-share","hbar",null],
 "admin:vh-kho":["Khối lượng việc Kho","Phiếu, mặt hàng và đơn đang chờ","kpi-count","hbar",null],
 "admin:vh-ship":["Khối lượng giao hàng","Đơn và COD theo trạng thái","kpi","hbar",null],
 "admin:tong-quan-he-thong":["Chỉ số hệ thống","Việc cần xử lí theo nhóm","kpi-count","hbar",null],
 "admin:luong-kin-diem-nghen":["Điểm nghẽn theo khâu","Số việc tồn ở từng điểm nghẽn","table","hbar",null],
 "admin:van-de-he-thong":["Vấn đề theo trạng thái","Tỉ trọng vấn đề hệ thống","status","donut",null],
 "admin:cai-tien":["Tiến độ cải tiến","Phần trăm hoàn thành từng cải tiến","table","hbar",/tiến độ|%/i],
 "admin:bao-cao-nghiem-thu":["Kết quả nghiệm thu giao diện","Tỉ trọng trạng thái kiểm tra","status","donut",null],
 "sale:trang-chu":["Đơn, lead và báo cáo","Khối lượng hôm nay của tôi","kpi-count","hbar",null],
 "sale:bao-cao-ngay":["Báo cáo ngày của tôi","Đơn, lead và lead mới hôm nay","rows","hbar",null],
 "sale:kpi-cua-toi":["Chỉ tiêu KPI của tôi","Tiến độ theo từng chỉ tiêu","table","hbar",null],
 "sale:chuong-trinh":["Chương trình đang chạy","Mức giảm của từng chương trình","table","hbar",/giảm/i],
 "sale:loi-cua-toi":["Lỗi và phạt của tôi","Số lỗi theo nhóm","status","donut",null],
 "kho:trang-chu":["Khối lượng việc Kho","Phiếu, mặt hàng và đơn đang chờ","kpi-count","hbar",null],
 "kho:tra-cuu-ton":["Tồn kho theo mặt hàng (kg)","Mặt hàng cân theo kg đang hiển thị","cards","hbar","kg"],
 "kho:doi-soat":["Đối soát trừ kho","Trạng thái phiếu đối soát","status","donut",null],
 "kho:lich-su":["Phiếu theo trạng thái","Tỉ trọng phiếu trong lịch sử","status","donut",null],
 "kho:kiem-kho":["Kiểm kho","Kết quả kiểm theo trạng thái","status","donut",null],
 "kho:che-bien":["Chế biến","Phiếu chế biến theo trạng thái","status","donut",null],
 "vandon:giam-sat-ship":["Đơn đã xác nhận theo ship","Chỉ đơn đã xác nhận kết quả trong kỳ ngày đang chọn","confirmed-ship","hbar",null],
 "admin:van-don-giam-sat":["Đơn đã xác nhận theo ship","Chỉ đơn đã xác nhận kết quả trong kỳ ngày đang chọn","confirmed-ship","hbar",null],
 "vandon:doi-soat-cod":["COD đối soát","Tiền COD cần thu và đã thu","kpi-money","hbar",null],
 "ship:tien-cua-toi":["Ví tiền của tôi","COD đã thu, chưa thu và phí","rows","hbar",null],
 "ketoan:tong-quan-kiem-soat":["Kiểm soát nội bộ","Số tiền và chênh lệch cần xử lí","kpi","hbar",null],
 "ketoan:doi-soat-thu-ngan":["Đối soát thu ngân","Chênh lệch theo khoản","table","hbar",/chênh|thiếu|còn/i],
 "ketoan:tra-phi-ship-nha":["Phí ship nhà theo ship","Phí cần trả từng ship","table","hbar",/phí cần trả|còn cần/i],
 "ketoan:doi-soat-tien-hang-ngay":["Số tiền đối soát theo khoản","Tiền đối soát trong ngày","table","hbar",null],
 "ketoan:kiem-soat-nhap-xuat-kho":["Tồn kho theo mặt hàng","Tồn sổ sách, chênh lệch xem ở bảng chi tiết","table","hbar",/tồn sổ/i],
 "hcns:tong-quan-nhan-su":["Nhân sự và việc cần xử lí","Chỉ số nhân sự hiện tại","kpi-count","hbar",null],
 "hcns:nhan-su":["Nhân sự theo bộ phận","Số người từng bộ phận","group","donut",/bộ phận/i],
 "hcns:cham-cong":["Giờ công theo nhân viên","Tổng giờ chấm công từng người","table","hbar",/tổng giờ|giờ công/i],
 "hcns:nghi-phep":["Nghỉ phép theo trạng thái","Đơn nghỉ phép đang xử lí","status","donut",null],
 "hcns:hop-dong":["Hồ sơ theo trạng thái","Tỉ trọng hồ sơ nhân sự","status","donut",null],
 "hcns:luong":["Lương theo nhân viên","Tổng tiền lương từng người","table","hbar",/tổng tiền/i],
 "thungan:tong-quan-thu-tien":["Thu tiền hôm nay","COD và tiền thực thu","kpi-money","hbar",null],
 "thungan:cod-ship-nop":["COD ship cần nộp","Theo từng ship","table","hbar",/cod cần|phải nộp|cần nộp/i],
 "thungan:tien-mat-chuyen-khoan":["Thu theo hình thức","Tiền mặt và chuyển khoản","table","hbar",/số tiền|tổng thu/i],
 "thungan:doi-soat-cuoi-ngay":["Chênh lệch cuối ngày","Hệ thống so với thực tế","table","hbar",/chênh/i],
 "thungan:phi-ship-quay":["Phí ship tại quầy","Theo đơn vị giao hàng","table","hbar",/phí/i],
 "thungan:bao-cao-ca":["Thu theo ca","Tổng thu từng ca","table","hbar",/tổng thu/i],
 "quantri:tong-quan-he-thong":["Chỉ số hệ thống","Việc cần xử lí theo nhóm","kpi-count","hbar",null],
 "quantri:luong-kin-diem-nghen":["Điểm nghẽn theo khâu","Số việc tồn ở từng điểm nghẽn","table","hbar",null],
 "quantri:van-de-he-thong":["Vấn đề theo trạng thái","Tỉ trọng vấn đề hệ thống","status","donut",null],
 "quantri:cai-tien":["Tiến độ cải tiến","Phần trăm hoàn thành từng cải tiến","table","hbar",/tiến độ|%/i],
 "quantri:bao-cao-giam-doc":["Chỉ số báo cáo Giám đốc","Số chính trong kỳ báo cáo","kpi","hbar",null],
 "quantri:app-du-lieu-ket-noi":["Truyền dữ liệu theo database","Mức truyền trong kỳ","table","hbar",/truyền/i],
 "mkt:tong-quan-ads":["Lead và đơn chốt","Hiệu quả quảng cáo hôm nay","kpi-count","hbar",null],
 "mkt:chien-dich":["Chi phí theo chiến dịch","Ngân sách đã chi","table","hbar",/chi phí|đã chi/i],
 "mkt:lead-ban-giao":["Lead bàn giao theo Sale","Lead từng Sale nhận","table","hbar",/lead nhận|lead/i],
 "mkt:chi-phi-quang-cao":["Chi phí quảng cáo","Đã chi theo kênh/chiến dịch","table","hbar",/đã chi|chi phí/i],
 "mkt:bao-cao-ads":["Doanh thu từ lead theo ngày","Hiệu quả quảng cáo 7 ngày","table","col",/doanh thu/i],
 "shopee:tong-quan-shopee":["Đơn Shopee hôm nay","Chỉ số sàn hiện tại","kpi-count","hbar",null],
 "shopee:don-shopee":["Đơn sàn theo trạng thái","Tỉ trọng trạng thái đơn","status","donut",null],
 "shopee:hoan-huy-san":["Hoàn / hủy đơn sàn","Theo trạng thái xử lí","status","donut",null],
 "shopee:doi-soat-san":["Đối soát tiền sàn","Doanh thu từng đợt đối soát","table","hbar",/doanh thu/i],
 "ketoan-th:tong-quan-tong-hop":["Tổng hợp tài chính","Số tiền chính trong kỳ","kpi-money","hbar",null],
 "ketoan-th:doi-soat-tien-hang-ngay":["Số tiền đối soát theo khoản","Tiền đối soát trong ngày","table","hbar",null],
 "ketoan-th:doi-soat-thu-ngan":["Đối soát thu ngân","Chênh lệch theo khoản","table","hbar",/chênh|thiếu|còn/i],
 "admin:marketing":["Lead và đơn chốt Marketing","Số chính MKT Ads hôm nay","hub","hbar","mkt"],
 "admin:san-tmdt":["Đơn Shopee hôm nay","Số chính Shopee hôm nay","hub","hbar","shopee"],
 "admin:hcns-nhan-su":["Nhân sự và việc cần xử lí","Số chính HCNS hiện tại","hub","hbar","hcns"],
 "admin:luong-thuong-phat":["Nhân sự, hợp đồng và việc chờ","Số chính HCNS · chi tiết lương ở chức năng bên dưới","hub","hbar","hcns"],
 "admin:ke-toan":["Kiểm soát nội bộ","Số chính Kế toán nội bộ","hub","hbar","ketoan"],
 "admin:thu-ngan":["Thu tiền và COD còn thiếu","Số chính Thu ngân hôm nay","hub","hbar","thungan"],
 "kho:loi-cua-toi":["Lỗi và phạt của tôi","Số lỗi theo nhóm","status","donut",null],
 "vandon:loi-cua-toi":["Lỗi và phạt của tôi","Số lỗi theo nhóm","status","donut",null],
 "ship:loi-cua-toi":["Lỗi và phạt của tôi","Số lỗi theo nhóm","status","donut",null],
 "ketoan-th:kiem-soat-nhap-xuat-kho":["Tồn kho theo mặt hàng","Tồn sổ sách, chênh lệch xem ở bảng chi tiết","table","hbar",/tồn sổ/i],
 "ketoan-th:tong-quan-kiem-soat":["Kiểm soát nội bộ","Số tiền và chênh lệch cần xử lí","kpi","hbar",null],
 "ketoan-th:tra-phi-ship-nha":["Phí ship nhà theo ship","Phí cần trả từng ship","table","hbar",/phí cần trả|còn cần/i]
};
/* Màn vận hành/thao tác thuần: không chèn biểu đồ làm loãng việc */
var SKIP={ "cai-dat":1,"quy-trinh-quy-dinh":1,"thong-bao":1,
  "lich-lam-viec":1,"cham-cong-ca-nhan":1,"de-xuat":1,"don-tu":1,
  "nhac-viec":1,"cay-luong-kin":1,"chuc-nang":1,"tai-khoan":1,
  "don-cua-toi":1,"anh-bill":1,"phieu-can":1,"dieu-phoi":1,
  "nhap-hang":1,"xuat-hang":1,"de-xuat-nhap":1,
  "ban-giao-kho-san":1,
  "tong-quan":1,"doanh-thu-3-luong-tong":1 };
/* v2.201226.73 (June 21/12/2026): bỏ hẳn biểu đồ Tổng quan
   Vận đơn (cả màn Vận đơn và Admin/Giám đốc Vận đơn), không
   để đường dự phòng tự vẽ lại từ KPI/bảng. */
var SKIP_KEYS={ "vandon:tong-quan-dvvc":1,
  "admin:vh-van-don":1 };
/* v2.221226.53 (June 23/12/2026): Admin/HCNS/Kho/Ship/Sale/Cài đặt
   chỉ giữ biểu đồ chỉ số kinh doanh (doanh thu/xu hướng/tỉ trọng
   tương tự). Bỏ biểu đồ nhân sự/trạng thái/khối lượng việc/đo kỹ
   thuật và mọi biểu đồ dự phòng ngoài danh sách trắng này; số
   chính/bảng/list giữ nguyên. Tổng quan Admin/Giám đốc giữ biểu
   đồ doanh thu + tỉ trọng 4 luồng vẽ riêng (vt-home-viz). */
var BUSINESS_CHART_KEYS={
  "admin:doanh-thu-3-luong":1,
  "admin:kd-sale":1,
  "admin:bao-cao-sale":1
};
var BUSINESS_CHART_SCOPED_DEPTS={
  admin:1,giamdoc:1,hcns:1,kho:1,ship:1,sale:1
};
function businessChartAllowed(key){
  var dept=String(key||"").split(":")[0];
  var screen=String(key||"").split(":")[1]||"";
  if(/^cai-dat($|-)/.test(screen)) return false;
  if(BUSINESS_CHART_SCOPED_DEPTS[dept])
    return !!BUSINESS_CHART_KEYS[key];
  return true;
}

function pickKpi(root,mode){
  var all=kpiData(root);
  if(!all.length) return null;
  var groups={money:[],count:[],pct:[],ratio:[]};
  all.forEach(function(p){ groups[p.cls].push(p); });
  if(mode==="kpi-money"&&groups.money.length>=2)
    return {pts:groups.money,unit:"đ"};
  if(mode==="kpi-count"&&groups.count.length>=2)
    return {pts:groups.count,unit:""};
  if(mode==="kpi-pct"&&(groups.pct.length+groups.ratio.length)>=1)
    return {pts:groups.pct.concat(groups.ratio),unit:"%",
      type:"prog"};
  var order=["count","money","pct"];
  for(var i=0;i<order.length;i++){
    if(groups[order[i]].length>=3)
      return {pts:groups[order[i]],
        unit:order[i]==="money"?"đ":order[i]==="pct"?"%":""};
  }
  if(groups.money.length>=2) return {pts:groups.money,unit:"đ"};
  if(groups.count.length>=2) return {pts:groups.count,unit:""};
  if(groups.pct.length||groups.ratio.length)
    return {pts:groups.pct.concat(groups.ratio),unit:"%",
      type:"prog"};
  return null;
}
function buildChart(root,key){
  if(!businessChartAllowed(key)) return null;
  if(SKIP_KEYS[key]) return null;
  if(/^cai-dat($|-)/.test(key.split(":")[1]||"")) return null; /* v46: Cài đặt/Bảo mật không biểu đồ đo */
  var cfg=CFG[key];
  var dept=key.split(":")[0],screen=key.split(":")[1];
  if(!cfg&&SKIP[screen]) return null;
  if(root.querySelector(".vt-home-viz,.vt-rchart")) return null;
  var title=cfg?cfg[0]:"Biểu đồ tổng quan";
  var sub=cfg?cfg[1]:"Từ số liệu đang hiển thị trên màn";
  var src=cfg?cfg[2]:null,type=cfg?cfg[3]:null,col=cfg?cfg[4]:null;
  var data=null,unit="",note="";
  function fromTable(colRe,forceType){
    var s=tableSeries(root,colRe);
    if(!s) return null;
    var pts=s.pts;
    var time=pts.filter(function(p){
      return isTimeLabel(p.label); }).length>=Math.ceil(pts.length/2);
    unit=pts[0].unit||"";
    if(time||forceType==="col"){
      pts=pts.slice().sort(function(a,b){
        return dateKey(a.label)-dateKey(b.label); });
      if(pts.length>14){ pts=pts.slice(-14);
        note="Hiện 14 kỳ gần nhất trong bảng chi tiết. "; }
      note+=trendNote(pts,unit);
      return {pts:pts,type:"col",col:s.col};
    }
    var units={};
    pts.forEach(function(p){ if(p.unit)
      (units[p.unit]=units[p.unit]||[]).push(p); });
    var unitKeys=Object.keys(units);
    if(unitKeys.length>1){
      var mainUnit=unitKeys.sort(function(a,b){
        return units[b].length-units[a].length; })[0];
      if(units[mainUnit].length>=2){
        note="Chỉ hiện nhóm cân/đếm theo "+mainUnit
          +"; nhóm đơn vị khác xem ở bảng chi tiết. ";
        pts=units[mainUnit]; unit=mainUnit;
      }
    }
    var sorted=pts.slice().sort(function(a,b){
      return Math.abs(b.v)-Math.abs(a.v); });
    if(sorted.length>8){ note="Hiện 8 mục cao nhất trong "
      +pts.length+" mục của bảng chi tiết. "; sorted=sorted.slice(0,8); }
    note+=maxNote(sorted,unit);
    return {pts:sorted,type:"hbar",col:s.col};
  }
  function fromStatus(){
    var s=statusData(root);
    if(!s) return null;
    unit="";
    note="Tổng "+s.total+" mục đang hiển thị. "+maxNote(s.pts,"");
    return {pts:s.pts,type:"donut",col:s.col};
  }
  function fromKpi(mode){
    var k=pickKpi(root,mode);
    if(!k) return null;
    unit=k.unit; note=maxNote(k.pts,unit);
    return {pts:k.pts,type:k.type||"hbar",col:"Chỉ số chính"};
  }
  if(src==="sale-share"){
    var ss=saleShareSeries(root);
    if(ss){ unit="đ"; note="Mẫu số: tổng doanh thu đã nộp "+esc2(fmtVal(ss.total,"đ"))+". Không hiện tỉ lệ chưa nộp trong biểu đồ."; data={pts:ss.pts,type:"hbar",col:"% tổng doanh thu"}; }
  }
  else if(src==="confirmed-ship"){
    var cs=confirmedShipSeries(root);
    if(cs){
      unit="đơn";
      note=cs.pts.length?maxNote(cs.pts,unit):"";
      data={pts:cs.pts,type:"hbar",col:cs.col};
    }
  }
  else if(src==="hub"){
    var cfg2=(typeof DEPT_HOME!=="undefined")?DEPT_HOME[col]:null;
    var mets=cfg2&&cfg2.metrics?cfg2.metrics():[];
    var pts2=[];
    mets.forEach(function(m){
      var raw=String(m[2]||"").replace(/<[^>]+>/g,"");
      var p=parseNum(raw);
      if(p) pts2.push({label:m[1],v:p.v,unit:p.unit,raw:raw,
        cls:unitClass(p.unit)});
    });
    var groups2={money:[],count:[],pct:[],ratio:[]};
    pts2.forEach(function(p){ groups2[p.cls].push(p); });
    var pick=groups2.count.length>=2?groups2.count
      :groups2.money.length>=2?groups2.money:pts2;
    if(pick.length>=2){
      unit=pick[0].cls==="money"?"đ":"";
      note=maxNote(pick,unit);
      data={pts:pick,type:"hbar",col:"Chỉ số chính"};
    }
  }
  else if(src==="table") data=fromTable(col,type);
  else if(src==="status") data=fromStatus();
  else if(src&&src.indexOf("kpi")===0) data=fromKpi(src);
  else if(src==="rows"){
    var r=rowsData(root);
    if(r){ unit=r[0].unit||""; note=maxNote(r,unit);
      data={pts:r,type:"hbar",col:"Số tổng hợp"}; }
  }
  else if(src==="hero"){
    var h=heroData(root);
    if(h){ unit=""; note=maxNote(h,"");
      data={pts:h,type:"hbar",col:"Hôm nay"}; }
  }
  else if(src==="cards"){
    var c=cardsData(root,col);
    if(c){ c=c.sort(function(a,b){return b.v-a.v;}).slice(0,8);
      unit=col||c[0].unit; note=maxNote(c,unit);
      data={pts:c,type:"hbar",col:"Tồn kho"}; }
  }
  else if(src==="group"){
    var g=tableGroup(root,col);
    if(g){ unit="người";
      note="Tổng "+g.pts.reduce(function(t,p){return t+p.v;},0)
        +" người trong bảng chi tiết.";
      data={pts:g.pts,type:"donut",col:g.col}; }
  }
  /* Dự phòng theo bản chất dữ liệu có trên màn. Riêng Giám sát
     Ship không dự phòng: thiếu bảng đã xác nhận thì để trống,
     không lấy Tổng đơn/Đang giữ chưa xác nhận vào biểu đồ. */
  if(!data&&src!=="confirmed-ship"&&src!=="sale-share"){
    data=fromTable(null,null);
    if(!data) data=fromKpi("kpi");
    if(!data) data=fromStatus();
    if(!data){
      var r2=rowsData(root);
      if(r2){ unit=r2[0].unit||""; note=maxNote(r2,unit);
        data={pts:r2,type:"hbar",col:"Số tổng hợp"}; }
    }
  }
  if(!cfg&&!data) return null;
  var srcTag=txt(root.querySelector(".src-tag"));
  var headSub=sub+(srcTag?" · "+srcTag:"");
  var body="",unitLbl="";
  if(!data||!data.pts.length){
    body='<div class="vt-rchart-empty" role="status">'
      +(src==="confirmed-ship"
        ?"<b>Chưa có đơn đã xác nhận trong kỳ</b></div>"
        :"<b>Chưa có dữ liệu để vẽ biểu đồ</b>"
          +"<span>Khi màn có số liệu, biểu đồ sẽ hiện tại đây; "
          +"bảng chi tiết bên dưới vẫn giữ nguyên.</span></div>");
  }else{
    var t=type&&data.type===type?type:data.type;
    if(t==="donut") body=donutHTML(data.pts,unit);
    else if(t==="col") body=colHTML(data.pts,unit);
    else if(t==="prog") body=progHTML(data.pts);
    else body=hbarHTML(data.pts,unit);
    unitLbl=data.col+(unit?" · đơn vị: "+unit:"");
  }
  var html='<section class="panel vt-rchart" '
    +'aria-label="'+esc2(title)+'">'
    +'<div class="panel-head"><span class="chip green">'
    +(typeof ic==="function"?ic("chart"):"")+"</span>"
    +'<div class="vt-rchart-head-txt"><h3>'+esc2(title)+"</h3>"
    +"<p>"+esc2(headSub)+"</p></div>"
    +(unitLbl?'<span class="vt-rchart-unit">'+esc2(unitLbl)
      +"</span>":"")
    +'</div><div class="vt-rchart-body">'+body+"</div>"
    +(note?'<p class="vt-rchart-note">'+note+"</p>":"")
    +"</section>";
  /* Biểu đồ chi tiết thứ hai khi màn có thêm lát cắt rõ ràng:
     doanh thu 4 luồng (donut tỉ trọng) và giám sát ship
     (kết quả giao) — vẫn từ số đang hiển thị. */
  var second="";
  if(key==="admin:doanh-thu-3-luong"){
    var flows=kpiData(root).filter(function(p){
      return p.cls==="money"
        &&/shopee|online|cửa hàng|sỉ/i.test(p.label); });
    if(flows.length>=3){
      second='<section class="panel vt-rchart" '
        +'aria-label="Tỉ trọng doanh thu 4 luồng">'
        +'<div class="panel-head"><span class="chip green">'
        +(typeof ic==="function"?ic("target"):"")+"</span>"
        +'<div class="vt-rchart-head-txt"><h3>Tỉ trọng 4 luồng</h3>'
        +"<p>Shopee · Online · Cửa hàng · Sỉ trong kỳ"
        +(srcTag?" · "+esc2(srcTag):"")+"</p></div></div>"
        +'<div class="vt-rchart-body">'
        +donutHTML(flows,"đ","luồng lớn nhất")+"</div></section>";
    }
  }
  if(second)
    return '<div class="vt-rchart-grid two">'+html+second+"</div>";
  return html;
}
function injectChart(){
  var content=document.getElementById("content");
  if(!content||typeof state==="undefined") return;
  var scr=content.querySelector(".screen");
  if(!scr) return;
  var dept0=state.dept==="giamdoc"?"admin":state.dept;
  var key0=dept0+":"+state.screen;
  if(!businessChartAllowed(key0)){
    scr.querySelectorAll(".vt-rchart,.vt-rchart-grid,.vt-order-chart")
      .forEach(function(el){ el.remove(); });
    return;
  }
  /* v31: biểu đồ khối lượng việc không giữ số cũ — vân tay số
     KPI đổi (delta phiếu cân/tồn) thì dựng lại biểu đồ. */
  var sig="";
  try{ sig=kpiData(scr).map(function(p){
    return p.label+"="+p.value;}).join("|"); }catch(e){}
  var oldChart=scr.querySelector(".vt-rchart");
  if(oldChart&&oldChart.getAttribute("data-vt-sig")!==sig)
    oldChart.remove();
  if(scr.querySelector(".vt-rchart,.vt-home-viz")) return;
  var dept=state.dept==="giamdoc"?"admin":state.dept;
  var key=dept+":"+state.screen;
  var html;
  try{ html=buildChart(scr,key); }
  catch(e){
    html='<section class="panel vt-rchart" aria-label="Biểu đồ">'
      +'<div class="vt-rchart-error" role="alert">'
      +"<b>Chưa vẽ được biểu đồ</b>"
      +"<span>Số liệu chi tiết bên dưới vẫn dùng bình thường.</span>"
      +'<button type="button" class="btn tinted sm" '
      +'data-vt-chart-retry>Thử vẽ lại</button></div></section>';
  }
  if(!html) return;
  var anchor=scr.querySelector(".kpi-grid,.qt-dash-grid")
    ||scr.querySelector(".snap-line,.seg.tab-seg,.filter-row")
    ||scr.querySelector(".page-head");
  var wrap=document.createElement("div");
  wrap.innerHTML=html;
  var node=wrap.firstChild;
  if(node&&node.setAttribute)node.setAttribute("data-vt-sig",sig);
  if(anchor&&anchor.parentNode===scr)
    scr.insertBefore(node,anchor.nextSibling);
  else if(anchor) anchor.parentNode.insertBefore(node,
    anchor.nextSibling);
  else scr.insertBefore(node,scr.firstChild);
}
document.addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest(
    "[data-vt-chart-retry]"):null;
  if(!btn) return;
  var panel=btn.closest(".vt-rchart");
  if(panel){
    panel.innerHTML='<div class="vt-rchart-skel" role="status" '
      +'aria-label="Đang vẽ biểu đồ"><i></i><i></i><i></i></div>';
    setTimeout(function(){
      panel.remove(); injectChart(); adaptTables();
    },350);
  }
});

/* ---------- Donut sẵn có: % giữa gọn trong vòng ------------- */
function fixDonuts(root){
  root.querySelectorAll("svg.vt-donut").forEach(function(svg){
    if(svg.parentNode.classList.contains("vt-donut-box")) return;
    var num=svg.querySelector(".vt-donut-num");
    var lbl=svg.querySelector(".vt-donut-lbl");
    var box=document.createElement("div");
    box.className="vt-donut-box";
    svg.parentNode.insertBefore(box,svg);
    box.appendChild(svg);
    if(num) num.style.display="none";
    if(lbl) lbl.style.display="none";
    var center=document.createElement("div");
    center.className="vt-donut-center";
    center.innerHTML="<b>"+esc2(txt(num))+"</b><span>"
      +esc2(txt(lbl))+"</span>";
    box.appendChild(center);
  });
}

/* ---------- Bảng tự thích nghi container -------------------- */
function adaptTables(){
  var content=document.getElementById("content");
  if(!content) return;
  content.querySelectorAll("table.dt-table,table.sm-table,"
    +"table.vt-audit-table,table.kpi-param-table,"
    +"table.salary-table,table.week-table")
    .forEach(function(t){
      var isWeek=t.classList.contains("week-table");
      if(isWeek){
        if(!t.parentNode.classList.contains("vt-table-scroll")){
          var w=document.createElement("div");
          w.className="vt-table-scroll";
          t.parentNode.insertBefore(w,t); w.appendChild(t);
        }
        return;
      }
      t.classList.remove("vt-cards");
      var parent=t.parentNode;
      if(parent.classList.contains("vt-table-scroll"))
        parent=parent.parentNode;
      if(!parent||!parent.clientWidth) return;
      var cs=getComputedStyle(parent);
      var avail=parent.clientWidth
        -parseFloat(cs.paddingLeft||0)
        -parseFloat(cs.paddingRight||0);
      if(avail<=0) return;
      var need=Math.max(t.scrollWidth,
        t.getBoundingClientRect().width);
      if(need<=avail+2) return;
      var tds=t.querySelectorAll("tbody td");
      var labeled=0;
      tds.forEach(function(td){
        if(td.getAttribute("data-label")) labeled++; });
      if(tds.length&&labeled/tds.length>=0.6){
        t.classList.add("vt-cards");
      }else if(!t.parentNode.classList
          .contains("vt-table-scroll")){
        var w2=document.createElement("div");
        w2.className="vt-table-scroll";
        t.parentNode.insertBefore(w2,t); w2.appendChild(t);
      }
    });
}
var resizeTimer=null;
window.addEventListener("resize",function(){
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(adaptTables,150);
});
window.addEventListener("orientationchange",function(){
  setTimeout(adaptTables,250);
});

function vtAfterRender(){
  var content=document.getElementById("content");
  if(!content) return;
  injectChart();
  fixDonuts(content);
  adaptTables();
}
if(typeof renderScreen==="function"){
  var vtOrigRender=renderScreen;
  renderScreen=function(opts){
    var out=vtOrigRender(opts);
    vtAfterRender();
    return out;
  };
  vtAfterRender();
}
})();


/* ============================================================
   TRANG CHỦ LÀ TAB MẸ (19/12/2026, CHỈ DEMO/PREVIEW)
   June chốt: bỏ tab con "Doanh thu 4 luồng" ở Admin/Giám đốc
   vì trùng nội dung Trang chủ (khối Doanh thu 4 luồng vẫn
   nằm ngay trên Trang chủ, Báo cáo doanh thu giữ nguyên);
   tất cả trang chủ của 13 phân hệ đưa ra làm tab mẹ đầu
   tiên trong Sidebar/Drawer Mobile — bấm tab mẹ "Trang chủ"
   là về trang chủ của bộ phận, các chức năng của nhóm cũ
   thành tab con dưới Trang chủ, không còn tab con "Trang
   chủ" trùng lặp bên trong. Bộ phận không có tab con dưới
   Trang chủ (Kho, Vận đơn) thì tab mẹ bấm thẳng về trang
   chủ, không hiện mũi tên mở nhóm. Tab dưới Mobile: mục
   trang chủ ghi "Trang chủ" đồng nhất (Ship giữ "Đơn của
   tôi" vì đó là màn làm việc chính của Ship). Không đổi
   chức năng, dữ liệu, quyền hay đường dẫn màn hình.
   ============================================================ */
(function(){
  var seenGroups=[],seenTabs=[];
  Object.keys(DEPTS).forEach(function(dk){
    var d=DEPTS[dk];
    if(!d||!d.groups||!d.home) return;
    if(seenGroups.indexOf(d.groups)<0){
      seenGroups.push(d.groups);
      /* Bỏ tab Doanh thu 4 luồng trùng Trang chủ khỏi menu */
      d.groups.forEach(function(g){
        g[1]=g[1].filter(function(it){
          return it[0]!=="doanh-thu-3-luong-tong";
        });
      });
      /* Nhóm chứa trang chủ thành tab mẹ Trang chủ, đứng đầu */
      var gi=-1;
      d.groups.forEach(function(g,i){
        if(g[1].some(function(it){ return it[0]===d.home; }))
          gi=i;
      });
      if(gi>=0){
        var g=d.groups[gi];
        if(gi>0){ d.groups.splice(gi,1); d.groups.unshift(g); }
        g[0]="Trang chủ";
        g[2]="grid";
        /* Trang chủ đứng đầu danh sách dữ liệu của nhóm để
           lưới Chức năng hiện thẻ Tổng quan đầu tiên; nhãn
           thẻ không lặp tên tab mẹ. Sidebar/Drawer ẩn thẻ
           con này vì tab mẹ đã là trang chủ. */
        g[1].sort(function(a,b){
          return (a[0]===d.home?0:1)-(b[0]===d.home?0:1);
        });
        g[1].forEach(function(it){
          if(it[0]===d.home&&it[1]==="Trang chủ")
            it[1]="Tổng quan";
        });
      }
    }
    if(d.tabs&&seenTabs.indexOf(d.tabs)<0){
      seenTabs.push(d.tabs);
      d.tabs.forEach(function(t){
        if(t[0]===d.home&&dk!=="ship") t[1]="Trang chủ";
      });
    }
    /* Trang chủ không bị ẩn bởi cấu hình tùy chỉnh cũ */
    if(typeof UI_CFG!=="undefined"&&UI_CFG.menu
        &&UI_CFG.menu[dk]&&UI_CFG.menu[dk].hidden){
      UI_CFG.menu[dk].hidden=UI_CFG.menu[dk].hidden
        .filter(function(s){
          return s!==d.home
            &&s!=="doanh-thu-3-luong-tong";
        });
    }
  });

  /* Tab mẹ không có tab con (Kho, Vận đơn) không hiện mũi
     tên mở nhóm; quy tắc cũ bị lớp CSS sau ghi đè nên kẹp
     lại ở đây, đồng thời đúng cho mục Cài đặt một chạm. */
  var vtHomeStyle=document.createElement("style");
  vtHomeStyle.textContent=
    ".vt-nav-single .nav-chev{display:none!important}";
  document.head.appendChild(vtHomeStyle);

  /* Sidebar: tab mẹ Trang chủ là nút về trang chủ, bỏ tab
     con trang chủ trùng lặp; đang ở trang chủ thì tab mẹ
     sáng như mục đang chọn. Drawer Mobile sao chép Sidebar
     nên tự theo đúng cấu trúc này. */
  var lastHomeDecorKey="";
  function decorateHomeParent(nav){
    if(!nav) return;
    var decorKey=state.dept+":"+state.screen;
    if(decorKey===lastHomeDecorKey
       &&nav.querySelector(".vt-home-parent"))return;
    lastHomeDecorKey=decorKey;
    var d=DEPTS[state.dept];
    if(!d||!d.groups||!d.groups[0]
        ||d.groups[0][0]!=="Trang chủ") return;
    var btn=nav.querySelector('[data-nav-toggle="0"]');
    if(!btn) return;
    btn.classList.add("vt-home-parent");
    if(btn.getAttribute("data-home-go")!==d.home)
      btn.setAttribute("data-home-go",d.home);
    if(btn.getAttribute("title")!=="Trang chủ · "+d.name)
      btn.setAttribute("title","Trang chủ · "+d.name);
    var kids=d.groups[0][1].filter(function(it){
      return it[0]!==d.home;
    });
    if(!kids.length){
      btn.classList.add("vt-nav-single");
      if(btn.getAttribute("aria-expanded")!=="false")
        btn.setAttribute("aria-expanded","false");
    }
    if(state.screen===d.home){
      btn.classList.add("current");
      if(btn.getAttribute("aria-current")!=="page")
        btn.setAttribute("aria-current","page");
    }else{
      btn.classList.remove("current");
      if(btn.hasAttribute("aria-current"))
        btn.removeAttribute("aria-current");
    }
    nav.querySelectorAll(
      '.nav-item.in-group[data-go="'+d.home+'"]')
      .forEach(function(el){ el.remove(); });
  }
  var vtHomeOrigRenderNav=renderNav;
  renderNav=function(){
    vtHomeOrigRenderNav();
    decorateHomeParent(document.getElementById("sideNav"));
  };

  /* Bấm tab mẹ Trang chủ: chưa ở trang chủ thì về trang
     chủ và mở tab con; đang ở trang chủ thì đóng/mở tab
     con như tab mẹ thường. Lớp accordion chạy trước đã
     đổi trạng thái mở/đóng, lớp này chỉ điều hướng và
     vẽ lại đúng trạng thái đó. Trong Drawer Mobile bấm
     tab mẹ là về trang chủ và đóng Drawer. */
  document.addEventListener("click",function(e){
    if(!e.target.closest) return;
    if(e.target.closest("[data-cfg-act],.cfg-ctl")) return;
    var btn=e.target.closest(".vt-home-parent");
    if(!btn||!btn.closest("#sideNav,.ds-nav-drawer")) return;
    e.preventDefault();
    e.stopPropagation();
    var d=DEPTS[state.dept];
    if(!d) return;
    var inDrawer=!!btn.closest(".ds-nav-drawer");
    if(state.screen!==d.home){
      go(d.home);
    }else if(!inDrawer){
      renderNav();
      var again=document.querySelector(
        "#sideNav .vt-home-parent");
      if(again) again.focus({preventScroll:true});
    }
    if(inDrawer){
      var bd=document.querySelector(
        ".ds-nav-backdrop:not(.vt-nc-backdrop)");
      if(bd&&!bd.hidden) bd.click();
    }
  },true);

  /* Breadcrumb trang chủ không lặp cấp Trang chủ:
     Admin › Tổng quan thay vì Admin › Trang chủ › Tổng quan.
     Màn con giữ đủ cấp: Admin › Trang chủ › Báo cáo doanh thu. */
  if(typeof dsBreadcrumb==="function"){
    var vtHomeOrigBreadcrumb=dsBreadcrumb;
    dsBreadcrumb=function(){
      vtHomeOrigBreadcrumb();
      var d=DEPTS[state.dept];
      if(!d||state.screen!==d.home) return;
      var bc=document.querySelector(
        "#content .breadcrumb");
      if(!bc) return;
      Array.prototype.forEach.call(
        bc.querySelectorAll("span"),function(sp){
          if(sp.textContent.trim()==="Trang chủ"
              &&!sp.classList.contains("bc-dept")
              &&!sp.classList.contains("bc-cur")){
            var sep=sp.previousElementSibling;
            if(sep&&sep.classList.contains("bc-sep"))
              sep.remove();
            sp.remove();
          }
        });
    };
  }

  /* Quy trình ghi rõ cấu trúc tab mẹ Trang chủ */
  if(typeof RULES!=="undefined"){
    Object.keys(RULES).forEach(function(dk){
      var r=RULES[dk];
      if(r&&r.rules&&!r.rules.some(function(x){
        return x.indexOf("tab mẹ đầu tiên")>=0;
      })) r.rules.push("Trang chủ là tab mẹ đầu tiên của "
        +"bộ phận: bấm tab mẹ để về trang chủ, các chức "
        +"năng chính nằm ở tab con dưới Trang chủ; không "
        +"có tab con Trang chủ trùng lặp bên trong.");
    });
    if(RULES.admin&&RULES.admin.rules){
      RULES.admin.rules=RULES.admin.rules.map(function(r){
        if(r.indexOf("Sidebar theo thứ tự:")===0)
          return "Sidebar theo thứ tự: Trang chủ là tab mẹ "
            +"đầu tiên (bấm vào về trang chủ; tab con: Báo "
            +"cáo doanh thu, Kiểm soát ngoại lệ, Phê duyệt; "
            +"không còn tab Doanh thu 4 luồng vì số 4 luồng "
            +"đã nằm ngay trên Trang chủ), Kinh doanh "
            +"(Sale, Marketing, Shopee), Vận hành (Kho, "
            +"Vận đơn, Ship), HCNS, Tài chính, Giám sát "
            +"vận hành (Tổng quan hệ thống, Luồng kín, "
            +"Điểm nghẽn, Vấn đề hệ thống, Cải tiến), Cài "
            +"đặt mở thẳng trang tổng quan 8 nhóm, Tiện "
            +"ích chung (Lịch làm việc, Chấm công, Thông "
            +"báo, Quy trình & Quy định, Đề xuất, Đơn từ). "
            +"Chỉ mở một nhóm tại một thời điểm; Cài đặt "
            +"cá nhân nằm ở menu tài khoản cuối Sidebar.";
        return r;
      });
    }
  }

  /* Báo cáo nghiệm thu ghi nhận đợt bỏ tab trùng này */
  if(typeof CUSTOM!=="undefined"&&CUSTOM.vtAuditReport){
    var vtHomeOrigAudit=CUSTOM.vtAuditReport;
    CUSTOM.vtAuditReport=function(){
      return vtHomeOrigAudit()
        .replace("13 phân hệ, 200 lượt màn menu",
          "13 phân hệ, toàn bộ lượt màn menu")
        .replace('<ul class="vt-audit-list">',
          '<ul class="vt-audit-list"><li>'
          +pill("P2","amber")
          +"<span><b>Tab Doanh thu 4 luồng trùng Trang "
          +"chủ:</b> đã bỏ tab con Doanh thu 4 luồng khỏi "
          +"menu Admin/Giám đốc, số 4 luồng vẫn nằm ngay "
          +"trên Trang chủ. Trang chủ của cả 13 phân hệ "
          +"đưa ra làm tab mẹ đầu tiên, bấm tab mẹ về "
          +"trang chủ, chức năng của nhóm cũ thành tab "
          +"con dưới Trang chủ, không còn tab con Trang "
          +"chủ trùng lặp.</span></li>");
    };
  }

  /* Đang đứng ở màn tab đã bỏ thì về Trang chủ */
  if(state.screen==="doanh-thu-3-luong-tong")
    state.screen=DEPTS[state.dept].home;
  if(typeof renderNav==="function") renderNav();
  if(typeof renderScreen==="function")
    renderScreen({preserve:true});
})();
