"use strict";
/* v5.281226.50 June 28/12/2026: khối Chỉ số chế biến trên
   Trang chủ Kho. Nguồn duy nhất: phiếu chế biến thật 7 ngày gần
   nhất, tối đa 100 phiếu/lượt, đệm client 60 giây, không polling.
   Tỉ lệ chỉ tính dòng cùng ĐVT vào/ra hoặc đã khai lượng vào quy
   đổi (inQtyConv); dòng đổi ĐVT chưa quy đổi không trộn vào %.
   Tổng kg chỉ cộng dòng ĐVT Kg. Thiếu dữ liệu hiện —, không bịa.
   Hao hụt = nguyên liệu quy đổi − thành phẩm − dư − hủy.
   Cảnh báo đỏ chỉ khi dòng vượt định mức hao hụt đã cấu hình
   (lossFlag); chưa chốt ngưỡng hủy riêng nên không tự đặt ngưỡng. */
(function(){
  if(window.__vtProcMetrics)return;
  window.__vtProcMetrics=true;

  var cache={slips:null,total:0,at:0,loading:null,error:""};
  var range="today"; /* today | 7d */

  var css=[
    ".vt478-panel{margin-top:16px;padding:16px}",
    ".vt478-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}",
    ".vt478-head h3{margin:0;font-size:17px;line-height:1.3}",
    ".vt478-head p{margin:4px 0 0;color:var(--muted);font-size:12.5px;line-height:1.45}",
    ".vt478-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
    ".vt478-seg{display:inline-flex;background:var(--surface-2,#eef4ee);border:1px solid var(--border);border-radius:999px;padding:3px}",
    ".vt478-seg button{border:0;background:transparent;padding:6px 14px;border-radius:999px;font:inherit;font-weight:650;color:var(--muted);cursor:pointer}",
    ".vt478-seg button:not(.on){background:transparent;color:var(--muted)}",
    ".vt478-seg button.on{background:#1F6B2E;color:#fff}",
    ".vt478-detail-btn{border:1px solid #9fd3ae;background:#e6f4ea;color:#14532d;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer}",
    ".vt478-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:14px}",
    ".vt478-kpi{border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--surface,#fff);min-width:0}",
    ".vt478-kpi small{display:block;color:var(--muted);font-size:12px;font-weight:650;line-height:1.35}",
    ".vt478-kpi b{display:block;margin-top:5px;font-size:22px;line-height:1.2;color:#1F6B2E;overflow-wrap:anywhere}",
    ".vt478-kpi span{display:block;margin-top:3px;color:var(--muted);font-size:12px;line-height:1.4}",
    ".vt478-ratios{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:12px}",
    ".vt478-ratio{border-radius:14px;padding:12px;background:#f2f7f2;border:1px solid #d7e8d7;min-width:0}",
    ".vt478-ratio small{display:block;color:var(--muted);font-size:12px;font-weight:650}",
    ".vt478-ratio b{display:block;margin-top:4px;font-size:24px;line-height:1.2;color:#1F6B2E}",
    ".vt478-ratio span{display:block;margin-top:3px;color:var(--muted);font-size:12px;line-height:1.4}",
    ".vt478-ratio.warn{background:#fff7e6;border-color:#f2cf8f}.vt478-ratio.warn b{color:#9a5b00}",
    ".vt478-ratio.bad{background:#fef2f2;border-color:#fecaca}.vt478-ratio.bad b{color:#b91c1c}",
    ".vt478-bar{display:flex;height:10px;border-radius:999px;overflow:hidden;background:#e5e7eb;margin-top:14px}",
    ".vt478-bar i{display:block;height:100%}.vt478-bar .fin{background:#1F6B2E}.vt478-bar .left{background:#7fb069}",
    ".vt478-bar .dis{background:#d97706}.vt478-bar .loss{background:#dc2626}",
    ".vt478-legend{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:8px;color:var(--muted);font-size:12px}",
    ".vt478-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}",
    ".vt478-note{margin-top:12px;color:var(--muted);font-size:12.5px;line-height:1.55}",
    ".vt478-note.bad{color:#b91c1c;font-weight:650}",
    ".vt478-empty{margin-top:14px;border:1px dashed var(--border);border-radius:14px;padding:18px;text-align:center;color:var(--muted);line-height:1.55}",
    ".vt478-prod{display:grid;gap:10px;margin-top:12px}",
    ".vt478-prod-card{border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--surface,#fff)}",
    ".vt478-prod-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}",
    ".vt478-prod-head b{line-height:1.4;overflow-wrap:anywhere}",
    ".vt478-prod-head span{flex:none;color:#1F6B2E;font-weight:800;white-space:nowrap}",
    ".vt478-prod-meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}",
    ".vt478-prod-meta div{background:var(--surface-2,#f4f8f4);border-radius:10px;padding:8px;min-width:0}",
    ".vt478-prod-meta small{display:block;color:var(--muted);font-size:11px}",
    ".vt478-prod-meta b{display:block;margin-top:2px;font-size:13px;overflow-wrap:anywhere}",
    ".vt478-slip{width:100%;text-align:left;border:1px solid var(--border);background:var(--surface,#fff);border-radius:14px;padding:12px;font:inherit;cursor:pointer}",
    ".vt478-slip:hover{border-color:#9fd3ae}",
    ".vt478-slip b{display:block;line-height:1.4}.vt478-slip span{display:block;margin-top:4px;color:var(--muted);font-size:12.5px;line-height:1.5}",
    ".vt478-search{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:10px;padding:10px 12px;font:inherit;background:var(--surface,#fff);color:inherit}",
    "@media(max-width:900px){.vt478-kpis,.vt478-ratios{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    "@media(max-width:767px){.vt478-panel{padding:12px;margin-top:12px}.vt478-kpi b{font-size:19px}",
    ".vt478-ratio b{font-size:21px}.vt478-prod-meta{grid-template-columns:repeat(2,minmax(0,1fr))}",
    ".vt478-tools{width:100%}.vt478-detail-btn{flex:1}}"
  ].join("");
  var style=document.createElement("style");
  style.id="vt478-css";style.textContent=css;
  document.head.appendChild(style);

  function esc(v){
    return String(v==null?"":v).replace(/[&<>\"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function num(v){
    if(typeof v==="number")return isFinite(v)?v:0;
    var n=Number(String(v==null?"":v).replace(/\./g,"").replace(",","."));
    return isFinite(n)?n:0;
  }
  function fmt(v){
    return num(v).toLocaleString("vi-VN",{maximumFractionDigits:2});
  }
  function pct(part,base){
    return base>0?Math.round(part/base*1000)/10:null;
  }
  function pctText(v){return v==null?"—":fmt(v)+"%";}
  function normUnit(v){
    return String(v||"").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/đ/g,"d");
  }
  function isKg(v){return normUnit(v)==="kg";}
  function dateKeyOf(s){
    var raw=String((s&&(s.dateKey||s.createdAt||s.time||s.date))||"");
    var m=raw.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m)return m[1]+"-"+m[2]+"-"+m[3];
    m=raw.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
    if(m)return m[3]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[1]).padStart(2,"0");
    return "";
  }
  function todayKey(){
    var parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    return parts;
  }
  function shiftKey(key,days){
    var d=new Date(key+"T12:00:00+07:00");
    d.setDate(d.getDate()+days);
    return d.toISOString().slice(0,10);
  }

  /* Gom chỉ số từ phiếu chế biến thật. Hàm thuần để kiểm chứng
     công thức bằng dữ liệu mẫu. */
  function compute(slips,from,to){
    var out={slips:0,lines:0,comparableLines:0,excludedLines:0,
      inputKg:0,finishedKg:0,discardKg:0,leftoverKg:0,kgLines:0,
      base:0,finished:0,discard:0,leftover:0,loss:0,
      lossFlags:0,hasStandard:false,negativeLoss:false,
      products:{},rows:[]};
    (slips||[]).forEach(function(s){
      if(!s||s.cancelled||s.voidAll)return;
      var key=dateKeyOf(s);
      if(key&&(key<from||key>to))return;
      var counted=false;
      (s.lines||[]).forEach(function(l){
        if(!l||l.voided)return;
        counted=true;out.lines++;
        var input=num(l.inputQty!=null?l.inputQty:l.qty);
        var fin=num(l.finishedQty!=null?l.finishedQty:l.usable);
        var dis=num(l.discard),left=num(l.leftover);
        var inUnit=l.inputUnit||l.unit||"";
        var finUnit=l.finishedUnit||inUnit;
        var same=l.sameUnit!=null?!!l.sameUnit
          :(!finUnit||normUnit(inUnit)===normUnit(finUnit));
        var base=same?input:(num(l.inQtyConv)>0?num(l.inQtyConv):0);
        if(isKg(inUnit)&&isKg(finUnit)){
          out.kgLines++;out.inputKg+=input;out.finishedKg+=fin;
          out.discardKg+=dis;out.leftoverKg+=left;
        }
        if(l.lossStdPct!=null)out.hasStandard=true;
        if(l.lossFlag)out.lossFlags++;
        var name=l.finishedName||l.name||l.prod||"Sản phẩm";
        var pkey=(l.sampleCode||l.code||"")+"|"+name;
        var p=out.products[pkey]||(out.products[pkey]={
          name:name,sampleCode:l.sampleCode||l.code||"",
          slips:{},lines:0,base:0,finished:0,discard:0,leftover:0,
          loss:0,inputKg:0,finishedKg:0,lossFlags:0});
        p.lines++;p.slips[s.code||s.id||""]=1;
        if(isKg(inUnit)&&isKg(finUnit)){
          p.inputKg+=input;p.finishedKg+=fin;
        }
        if(base>0){
          out.comparableLines++;
          var loss=base-fin-dis-left;
          if(loss<-0.001)out.negativeLoss=true;
          loss=Math.max(0,loss);
          out.base+=base;out.finished+=fin;out.discard+=dis;
          out.leftover+=left;out.loss+=loss;
          p.base+=base;p.finished+=fin;p.discard+=dis;
          p.leftover+=left;p.loss+=loss;
          if(l.lossFlag)p.lossFlags++;
        }else out.excludedLines++;
      });
      if(counted){out.slips++;out.rows.push(s);}
    });
    out.finishedPct=pct(out.finished,out.base);
    out.discardPct=pct(out.discard,out.base);
    out.leftoverPct=pct(out.leftover,out.base);
    out.lossPct=out.negativeLoss?null:pct(out.loss,out.base);
    out.productRows=Object.keys(out.products).map(function(k){
      var p=out.products[k];
      p.slipCount=Object.keys(p.slips).length;
      p.finishedPct=pct(p.finished,p.base);
      p.discardPct=pct(p.discard,p.base);
      p.lossPct=pct(p.loss,p.base);
      return p;
    }).sort(function(a,b){return b.base-a.base||b.inputKg-a.inputKg;});
    return out;
  }
  window.__vt478Compute=compute;

  function load(force){
    if(cache.loading)return cache.loading;
    if(!force&&cache.slips&&Date.now()-cache.at<60000)
      return Promise.resolve(cache.slips);
    var to=todayKey(),from=shiftKey(to,-6);
    cache.loading=window.vitotApiFetch(
      "/api/legacy/kho/slips?type=che-bien&from="+from+"&to="+to
      +"&page=1&size=100")
      .then(function(j){
        cache.slips=(j&&j.slips)||[];
        cache.total=num(j&&j.total)||cache.slips.length;
        cache.at=Date.now();cache.error="";
        return cache.slips;
      }).catch(function(e){
        cache.error="Chưa tải được chỉ số chế biến.";
        if(!cache.slips)cache.slips=[];
        return cache.slips;
      }).then(function(r){
        cache.loading=null;
        if(typeof state!=="undefined"&&state.dept==="kho"
            &&state.screen==="trang-chu"
            &&!document.querySelector("#scrim.on")
            &&typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        return r;
      });
    return cache.loading;
  }

  function metrics(){
    var to=todayKey();
    var from=range==="today"?to:shiftKey(to,-6);
    return {from:from,to:to,m:compute(cache.slips||[],from,to)};
  }
  function kpi(label,value,sub){
    return '<div class="vt478-kpi"><small>'+esc(label)+'</small><b>'
      +esc(value)+'</b><span>'+esc(sub)+'</span></div>';
  }
  function ratio(label,value,sub,cls){
    return '<div class="vt478-ratio '+(cls||"")+'"><small>'
      +esc(label)+'</small><b>'+esc(pctText(value))+'</b><span>'
      +esc(sub)+'</span></div>';
  }
  function panelHTML(){
    if(!cache.slips)load(false);
    else if(Date.now()-cache.at>=60000)load(false);
    var x=metrics(),m=x.m;
    var period=range==="today"?"Hôm nay":"7 ngày gần nhất";
    var head='<div class="vt478-head"><div><h3>Chỉ số chế biến</h3>'
      +'<p>'+esc(period)+' · thành phẩm, hủy, dư và hao hụt từ phiếu chế biến thật</p></div>'
      +'<div class="vt478-tools"><div class="vt478-seg" role="tablist">'
      +'<button type="button" data-vt478-range="today" class="'
      +(range==="today"?"on":"")+'" aria-pressed="'
      +(range==="today"?"true":"false")+'">Hôm nay</button>'
      +'<button type="button" data-vt478-range="7d" class="'
      +(range==="7d"?"on":"")+'" aria-pressed="'
      +(range==="7d"?"true":"false")+'">7 ngày</button></div>'
      +'<button type="button" class="vt478-detail-btn" data-vt478-detail="1">Xem chi tiết</button>'
      +'</div></div>';
    if(!cache.slips)
      return '<section class="panel vt478-panel">'+head
        +'<div class="vt478-empty">Đang tải chỉ số chế biến…</div></section>';
    if(cache.error&&!cache.slips.length)
      return '<section class="panel vt478-panel">'+head
        +'<div class="vt478-empty">'+esc(cache.error)
        +' Bấm Xem chi tiết để thử lại.</div></section>';
    if(!m.slips)
      return '<section class="panel vt478-panel">'+head
        +'<div class="vt478-empty">Chưa có phiếu chế biến trong kỳ này.<br>'
        +'Tỉ lệ thành phẩm, hủy và hao hụt sẽ hiện khi Kho tạo phiếu chế biến.</div></section>';

    var kgSub=m.kgLines?"chỉ cộng dòng ĐVT Kg":"chưa có dòng ĐVT Kg";
    var kpis='<div class="vt478-kpis">'
      +kpi("Phiếu chế biến",fmt(m.slips),fmt(m.lines)+" dòng nguyên liệu")
      +kpi("Nguyên liệu vào",m.kgLines?fmt(m.inputKg)+" Kg":"—",kgSub)
      +kpi("Thành phẩm",m.kgLines?fmt(m.finishedKg)+" Kg":"—",kgSub)
      +kpi("Dư còn dùng được",m.kgLines?fmt(m.leftoverKg)+" Kg":"—",
        "ghi riêng, không gộp hao hụt")
      +'</div>';
    var lossCls=m.lossFlags?"bad":"";
    var discardCls=m.discard>0?"warn":"";
    var ratios='<div class="vt478-ratios">'
      +ratio("Tỉ lệ thành phẩm",m.finishedPct,
        "thành phẩm ÷ nguyên liệu quy đổi","")
      +ratio("Tỉ lệ hủy",m.discardPct,
        (m.kgLines?fmt(m.discardKg)+" Kg hủy · ":"")
        +"hủy ÷ nguyên liệu quy đổi",discardCls)
      +ratio("Hao hụt",m.lossPct,
        m.lossFlags?fmt(m.lossFlags)+" dòng vượt định mức đã cấu hình"
          :"nguyên liệu − thành phẩm − dư − hủy",lossCls)
      +ratio("Tỉ lệ dư dùng được",m.leftoverPct,
        "dư ÷ nguyên liệu quy đổi","")
      +'</div>';
    var bar="";
    if(m.base>0){
      function w(v){return Math.max(0,Math.min(100,v/m.base*100));}
      bar='<div class="vt478-bar" aria-label="Cơ cấu đầu ra chế biến">'
        +'<i class="fin" style="width:'+w(m.finished)+'%"></i>'
        +'<i class="left" style="width:'+w(m.leftover)+'%"></i>'
        +'<i class="dis" style="width:'+w(m.discard)+'%"></i>'
        +'<i class="loss" style="width:'+w(m.loss)+'%"></i></div>'
        +'<div class="vt478-legend">'
        +'<span><i style="background:#1F6B2E"></i>Thành phẩm '+pctText(m.finishedPct)+'</span>'
        +'<span><i style="background:#7fb069"></i>Dư '+pctText(m.leftoverPct)+'</span>'
        +'<span><i style="background:#d97706"></i>Hủy '+pctText(m.discardPct)+'</span>'
        +'<span><i style="background:#dc2626"></i>Hao hụt '+pctText(m.lossPct)+'</span></div>';
    }
    var notes=[];
    if(m.excludedLines)notes.push(fmt(m.excludedLines)
      +" dòng đổi ĐVT chưa khai quy đổi không đưa vào tỉ lệ %.");
    if(!m.hasStandard)notes.push(
      "Chưa có định mức hao hụt theo sản phẩm/công đoạn nên chưa gắn cảnh báo vượt định mức; ngưỡng hủy riêng cũng chưa chốt.");
    if(cache.total>100)notes.push(
      "Kỳ 7 ngày có "+fmt(cache.total)+" phiếu, khối này tính 100 phiếu mới nhất.");
    if(m.negativeLoss)notes.push(
      "Có dòng đầu ra vượt nguyên liệu quy đổi, hao hụt kỳ này để — để Kho kiểm tra lại số cân.");
    var note=notes.length?'<div class="vt478-note'
      +(m.lossFlags||m.negativeLoss?" bad":"")+'">'
      +esc(notes.join(" "))+'</div>':"";
    return '<section class="panel vt478-panel">'+head+kpis+ratios+bar+note+'</section>';
  }

  function productHTML(p){
    return '<article class="vt478-prod-card"><div class="vt478-prod-head">'
      +'<b>'+esc(p.name)
      +(p.sampleCode?' <span style="color:#c2185b">· Mã mẫu '
        +esc(p.sampleCode)+'</span>':"")+'</b>'
      +'<span>'+esc(pctText(p.finishedPct))+' thành phẩm</span></div>'
      +'<div class="vt478-prod-meta">'
      +'<div><small>Nguyên liệu Kg</small><b>'
      +(p.inputKg?fmt(p.inputKg)+" Kg":"—")+'</b></div>'
      +'<div><small>Thành phẩm Kg</small><b>'
      +(p.finishedKg?fmt(p.finishedKg)+" Kg":"—")+'</b></div>'
      +'<div><small>Tỉ lệ hủy</small><b>'+pctText(p.discardPct)+'</b></div>'
      +'<div><small>Hao hụt</small><b>'+pctText(p.lossPct)
      +(p.lossFlags?" · vượt định mức":"")+'</b></div>'
      +'</div><div class="vt478-note">'+fmt(p.slipCount)+' phiếu · '
      +fmt(p.lines)+' dòng</div></article>';
  }
  function slipSummary(s){
    var one=compute([s],dateKeyOf(s)||"0000-00-00",
      dateKeyOf(s)||"9999-99-99");
    var first=(s.lines||[])[0]||{};
    return {m:one,name:first.finishedName||first.name||"Sản phẩm"};
  }
  function detailBody(query){
    var x=metrics(),m=x.m;
    var q=String(query||"").trim().toLowerCase();
    var products=m.productRows.filter(function(p){
      return !q||(p.name+" "+p.sampleCode).toLowerCase().indexOf(q)>=0;
    });
    var slips=m.rows.filter(function(s){
      if(!q)return true;
      var text=[s.code,s.creatorName||s.by]
        .concat((s.lines||[]).map(function(l){
          return (l.name||"")+" "+(l.finishedName||"")+" "
            +(l.sampleCode||"");
        })).join(" ").toLowerCase();
      return text.indexOf(q)>=0;
    });
    var h='<input class="vt478-search" data-vt478-search="1" '
      +'placeholder="Tìm sản phẩm, mã mẫu hoặc mã phiếu" value="'
      +esc(query||"")+'">'
      +'<div class="vt478-note">Công thức: tỉ lệ thành phẩm = thành phẩm ÷ nguyên liệu quy đổi; '
      +'tỉ lệ hủy = hủy ÷ nguyên liệu quy đổi; hao hụt = nguyên liệu quy đổi − thành phẩm − dư − hủy. '
      +'Chỉ tính dòng cùng ĐVT hoặc đã khai quy đổi.</div>';
    h+='<h4 style="margin:16px 0 0">Theo sản phẩm</h4>';
    h+=products.length?'<div class="vt478-prod">'
      +products.map(productHTML).join("")+'</div>'
      :'<div class="vt478-empty">Không có sản phẩm khớp tìm kiếm.</div>';
    h+='<h4 style="margin:18px 0 0">Theo phiếu</h4>';
    h+=slips.length?'<div class="vt478-prod">'
      +slips.map(function(s){
        var z=slipSummary(s);
        return '<button type="button" class="vt478-slip" data-vt478-slip="'
          +esc(s.code||s.id||"")+'"><b>'+esc(s.code||s.id||"Phiếu chế biến")
          +' · '+esc(z.name)+'</b><span>'
          +esc([s.creatorName||s.by,dateKeyOf(s),s.stage]
            .filter(Boolean).join(" · "))
          +'<br>Thành phẩm '+pctText(z.m.finishedPct)
          +' · Hủy '+pctText(z.m.discardPct)
          +' · Hao hụt '+pctText(z.m.lossPct)
          +(z.m.kgLines?' · Nguyên liệu '+fmt(z.m.inputKg)
            +' Kg → Thành phẩm '+fmt(z.m.finishedKg)+' Kg':"")
          +'</span></button>';
      }).join("")+'</div>'
      :'<div class="vt478-empty">Không có phiếu khớp tìm kiếm.</div>';
    return h;
  }
  function openDetail(){
    load(false).then(function(){
      var x=metrics();
      openModal("Chỉ số chế biến",
        (range==="today"?"Hôm nay":"7 ngày gần nhất")
        +" · "+fmt(x.m.slips)+" phiếu",
        detailBody(""),"Đóng",function(){closeModal();});
      var modal=document.querySelector(".modal");
      if(modal)modal.classList.add("wide","vt-slip-detail-modal");
    });
  }
  function openSlip(code){
    var s=(cache.slips||[]).filter(function(x){
      return String(x.code||x.id||"")===String(code);
    })[0];
    if(!s)return;
    var z=slipSummary(s),m=z.m;
    var lines=(s.lines||[]).map(function(l){
      var input=num(l.inputQty!=null?l.inputQty:l.qty);
      var fin=num(l.finishedQty!=null?l.finishedQty:l.usable);
      return '<article class="vt478-prod-card"><div class="vt478-prod-head">'
        +'<b>'+esc(l.name||"Nguyên liệu")
        +(l.finishedName?" → "+esc(l.finishedName):"")+'</b>'
        +'<span>'+fmt(fin)+" "+esc(l.finishedUnit||l.inputUnit||l.unit||"")
        +'</span></div><div class="vt478-prod-meta">'
        +'<div><small>Nguyên liệu</small><b>'+fmt(input)+" "
        +esc(l.inputUnit||l.unit||"")+'</b></div>'
        +'<div><small>Hủy</small><b>'+fmt(l.discard)+'</b></div>'
        +'<div><small>Dư dùng được</small><b>'+fmt(l.leftover)+'</b></div>'
        +'<div><small>Công đoạn</small><b>'+esc(l.stage||s.stage||"—")
        +'</b></div></div>'
        +(l.discardReason?'<div class="vt478-note">Lý do hủy: '
          +esc(l.discardReason)+'</div>':"")
        +'</article>';
    }).join("");
    var body='<div class="vt478-ratios" style="margin-top:0">'
      +ratio("Thành phẩm",m.finishedPct,"","")
      +ratio("Hủy",m.discardPct,"",m.discard>0?"warn":"")
      +ratio("Hao hụt",m.lossPct,
        m.lossFlags?"vượt định mức đã cấu hình":"",
        m.lossFlags?"bad":"")
      +ratio("Dư dùng được",m.leftoverPct,"","")
      +'</div><div class="vt478-prod">'+lines+'</div>';
    openModal("Phiếu chế biến "+(s.code||code),
      [s.creatorName||s.by,dateKeyOf(s),s.warehouse]
        .filter(Boolean).join(" · "),
      body,"Đóng",function(){closeModal();});
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("wide","vt-slip-detail-modal");
  }

  document.addEventListener("click",function(e){
    var r=e.target.closest&&e.target.closest("[data-vt478-range]");
    if(r){
      range=r.getAttribute("data-vt478-range")==="7d"?"7d":"today";
      /* Single-select ngay trên DOM trước lượt vẽ: chỉ nút vừa
         bấm sáng, nút còn lại tắt cả class lẫn aria-pressed. */
      document.querySelectorAll("[data-vt478-range]")
        .forEach(function(btn){
          var on=btn.getAttribute("data-vt478-range")===range;
          btn.classList.toggle("on",on);
          btn.setAttribute("aria-pressed",on?"true":"false");
        });
      if(typeof renderScreen==="function")
        renderScreen({preserve:true,user:true});
      else if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
      return;
    }
    if(e.target.closest&&e.target.closest("[data-vt478-detail]")){
      openDetail();return;
    }
    var slip=e.target.closest&&e.target.closest("[data-vt478-slip]");
    if(slip)openSlip(slip.getAttribute("data-vt478-slip"));
  });
  document.addEventListener("input",function(e){
    if(!e.target.matches||!e.target.matches("[data-vt478-search]"))
      return;
    var body=document.getElementById("modalBody");
    if(!body)return;
    var value=e.target.value,pos=e.target.selectionStart;
    body.innerHTML=detailBody(value);
    var next=body.querySelector("[data-vt478-search]");
    if(next){next.focus();try{next.setSelectionRange(pos,pos);}catch(_){}}
  });

  if(typeof CUSTOM!=="undefined"){
    var orig=CUSTOM.deptHomeStd;
    CUSTOM.deptHomeStd=function(sc){
      var html=orig?orig.apply(this,arguments):"";
      if(typeof state!=="undefined"&&state.dept==="kho"
          &&state.screen==="trang-chu")
        return html+panelHTML();
      return html;
    };
  }
})();
