"use strict";
/* ============================================================
   TRẠNG THÁI TRỐNG — CHƯA KẾT NỐI DỮ LIỆU (app mới v1)
   Bỏ toàn bộ số liệu/tên/đơn/biểu đồ snapshot demo khỏi mọi màn.
   Giữ nguyên shell, sidebar/tab, tiêu đề, thẻ KPI (chỉ nhãn),
   panel (chỉ tiêu đề), đăng nhập thật, phân quyền và route.
   Màn nào June chốt kết nối sau này thì nối dữ liệu thật vào
   đúng màn đó và gỡ màn khỏi lớp trống này.
   ============================================================ */
(function(){
  var EMPTY_TITLE="Chưa có dữ liệu";
  var EMPTY_TEXT="Chưa kết nối dữ liệu cho màn này.";
  var KNOWN_NAMES=[
    "Vũ Thùy Linh","Giang Ngọc Bích","Nguyễn Thị Thanh Trúc","Hoàng Thị Quỳnh",
    "Lê Thị Tâm","Hà Thị Kim","Nguyễn Thị Mai Phương","Bùi Ngọc Trúc Linh",
    "Mai Thị Viện","Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng","Đoàn Thị Phương Mai",
    "Bùi Thúy Hằng","Đoàn Thị Lành","June (Admin)","June"
  ];

  function emptyHTML(){
    return '<div class="empty vt-empty-state" data-vt-empty="1">'
      +'<span class="chip grey">'+ic("list")+'</span>'
      +'<b>'+EMPTY_TITLE+'</b><p>'+EMPTY_TEXT+'</p></div>';
  }
  function scrubText(s){
    s=String(s==null?"":s);
    KNOWN_NAMES.forEach(function(n){ s=s.split(n).join("—"); });
    s=s.replace(/#?\b2[45]\d{4}\b/g,"—")                 /* mã đơn snapshot */
       .replace(/\b0\d{9,10}\b/g,"—")                    /* SĐT */
       .replace(/\b\d{1,3}(?:\.\d{3})+(?:đ|₫)?\b/g,"—")  /* tiền */
       .replace(/\b\d+(?:[.,]\d+)?\s*%/g,"—")            /* % */
       .replace(/\b\d{1,2}:\d{2}\b/g,"—")                /* giờ snapshot */
       .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g,"—")
       .replace(/snapshot[^·]*/gi,"chưa kết nối")
       .replace(/dữ liệu demo/gi,"chưa kết nối dữ liệu")
       .replace(/dữ liệu thật/gi,"chưa kết nối dữ liệu")
       .replace(/\s*·[^·]*\bdemo\b[^·]*/gi,"")
       .replace(/\bdemo\b/gi,"");
    return s;
  }

  /* ---------- Làm trống dữ liệu trong bộ nhớ trước khi vẽ ---------- */
  function scrubScreenDef(sc){
    if(!sc||typeof sc!=="object")return sc;
    sc.src="none";
    sc.sub="Chưa kết nối dữ liệu";
    if(sc.hero)sc.hero=[sc.hero[0],"—","Chưa kết nối dữ liệu"];
    if(sc.kpis)sc.kpis=sc.kpis.map(function(k){
      var c=k.slice(); c[2]="—"; c[3]="Chưa kết nối"; c[6]=""; return c;
    });
    sc.attention=[]; sc.insight=[]; sc.items=[];
    if(sc.panels)sc.panels=sc.panels.map(function(p){
      var c=p.slice(); c[3]=[]; return c;
    });
    if(sc.filters)sc.filters=sc.filters.map(function(f){
      var c=f.slice(); c[1]=String(c[1]).replace(/\s*\(\d+\)\s*$/,""); return c;
    });
    return sc;
  }
  function scrubState(){
    try{
      Object.keys(DEPTS).forEach(function(k){
        var d=DEPTS[k];
        /* Danh tính thật do auth ghi đè bộ phận đang đăng nhập;
           bộ phận khác không giữ tên người demo. */
        if(!document.body.classList.contains("authed")||state.dept!==k){
          d.user=d.name; d.role=d.name;
          d.initial=(d.name||"V").charAt(0).toUpperCase();
        }
        (d.groups||[]).forEach(function(g){
          (g[1]||[]).forEach(function(it){ if(it.length>3)it[3]=0; });
        });
        (d.tabs||[]).forEach(function(t){ if(t.length>3)t[3]=0; });
      });
    }catch(e){}
    try{ Object.keys(S).forEach(function(k){ scrubScreenDef(S[k]); }); }catch(e){}
    try{
      Object.keys(state).forEach(function(k){
        if(["dept","screen","mobile","navOpen","shipTab","rulesDept"].indexOf(k)>=0)return;
        var v=state[k];
        if(Array.isArray(v))state[k]=[];
        else if(v&&typeof v==="object"){
          Object.keys(v).forEach(function(kk){
            if(Array.isArray(v[kk]))v[kk]=[];
            else if(typeof v[kk]==="number")v[kk]=0;
          });
        }else if(typeof v==="number")state[k]=0;
      });
      state.navLabels={}; state.notifUnread=0; state.settingsDraft=null;
      var now=new Date();
      state.calYear=now.getFullYear(); state.calMonth=now.getMonth();
      state.wsCalYear=now.getFullYear(); state.wsCalMonth=now.getMonth();
      var iso=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")
        +"-"+String(now.getDate()).padStart(2,"0");
      state.partnerFrom=iso; state.partnerTo=iso;
    }catch(e){}
    try{ if(typeof SNAP!=="undefined")Object.keys(SNAP).forEach(function(k){
      SNAP[k]=(k==="label")?"Chưa kết nối dữ liệu":0;
    }); }catch(e){}
    try{ cfgOn=false; var bar=$("cfgBar"); if(bar)bar.hidden=true;
      document.body.classList.remove("cfg-on"); }catch(e){}
  }

  /* ---------- Làm trống DOM đã vẽ, giữ bố cục ---------- */
  function sanitizeRoot(root){
    if(!root||!root.querySelectorAll)return root;
    root.querySelectorAll(".bdg").forEach(function(el){ el.remove(); });
    root.querySelectorAll("[data-bell-bdg]").forEach(function(el){
      el.textContent=""; el.style.display="none";
    });
    root.querySelectorAll('[data-act="demo-cfg-toggle"],[data-act="demo-reset"]')
      .forEach(function(el){ el.remove(); });
    /* Nhãn nguồn + phụ đề đầu màn */
    root.querySelectorAll(".src-tag,[class*='src-']").forEach(function(el){
      if(el.children.length===0||/src/.test(el.className)){
        el.textContent="Chưa kết nối dữ liệu";
        el.className=String(el.className).replace(/src-(real|demo|wait|err|none)/g,"src-none");
      }
    });
    root.querySelectorAll(".page-head p").forEach(function(el){
      el.textContent="Chưa kết nối dữ liệu";
    });
    /* Hero + KPI + thẻ số: giữ nhãn, bỏ giá trị */
    root.querySelectorAll(".h-num").forEach(function(el){ el.textContent="—"; });
    root.querySelectorAll(".h-sub").forEach(function(el){
      el.innerHTML="<span>Chưa kết nối dữ liệu</span>";
    });
    root.querySelectorAll(".kpi .num,.admin-kpis .num").forEach(function(el){
      el.textContent="—";
    });
    root.querySelectorAll(".kpi .sub,.kpi .delta").forEach(function(el){
      el.textContent=el.classList.contains("delta")?"":"Chưa kết nối";
    });
    root.querySelectorAll(".ps > b").forEach(function(el){ el.textContent="—"; });
    root.querySelectorAll(".ps-sub").forEach(function(el){
      el.textContent="Chưa kết nối";
    });
    /* Cần chú ý / nhận định snapshot */
    root.querySelectorAll(".attention .rows,.insight ul").forEach(function(el){
      el.innerHTML=emptyHTML();
    });
    /* Panel: giữ đầu panel (icon + tiêu đề + link Xem), thân trống.
       Panel chức năng (điều hướng) giữ nguyên. */
    root.querySelectorAll(".panel").forEach(function(panel){
      if(panel.classList.contains("func-panel"))return;
      var head=null;
      for(var i=0;i<panel.children.length;i++){
        if(panel.children[i].classList.contains("panel-head")){head=panel.children[i];break;}
      }
      var title=head?head.querySelector("h3"):null;
      if(title)title.textContent=scrubText(title.textContent);
      if(head)head.querySelectorAll("small,p,.panel-sub,.vt-rchart-note,.vt-donut-lbl")
        .forEach(function(el){ el.textContent="Chưa kết nối dữ liệu"; });
      if(head)head.querySelectorAll(".bdg,.pill").forEach(function(el){el.remove();});
      Array.prototype.slice.call(panel.children).forEach(function(ch){
        if(ch!==head)ch.remove();
      });
      var body=document.createElement("div");
      body.className="acc-body";
      body.innerHTML=emptyHTML();
      panel.appendChild(body);
    });
    /* Thẻ/danh sách/bảng ngoài panel */
    root.querySelectorAll(".cards,.rows").forEach(function(el){
      if(el.closest(".func-panel")||el.querySelector("[data-vt-empty]"))return;
      el.innerHTML=emptyHTML();
    });
    root.querySelectorAll("table").forEach(function(tb){
      var cols=tb.querySelectorAll("thead th").length||1;
      var body=tb.querySelector("tbody");
      if(body)body.innerHTML='<tr><td colspan="'+cols+'">'+emptyHTML()+'</td></tr>';
      tb.querySelectorAll("tfoot td,tfoot th").forEach(function(td){
        if(!/tổng/i.test(td.textContent))td.textContent="—";
      });
    });
    /* Biểu đồ còn sót ngoài panel */
    root.querySelectorAll("canvas,.vt-donut,.vt-home-chart,.vt-chart-bar,.vt-chart-line,.vt-hbars,.prog")
      .forEach(function(el){
        var box=document.createElement("div");
        box.innerHTML=emptyHTML();
        el.replaceWith(box.firstChild);
      });
    /* Form còn sót: xóa giá trị demo, gợi ý trung tính */
    root.querySelectorAll("input,textarea").forEach(function(el){
      if(el.type!=="checkbox"&&el.type!=="radio")el.value="";
      el.checked=false;
      if(el.placeholder)el.placeholder="Chưa kết nối dữ liệu";
      el.removeAttribute("data-search");
    });
    root.querySelectorAll("select").forEach(function(el){
      el.selectedIndex=0;
    });
    root.querySelectorAll("a[href^='tel:'],a[href^='mailto:']").forEach(function(el){
      el.removeAttribute("href"); el.textContent="—";
    });
    root.querySelectorAll("img").forEach(function(el){
      var src=el.getAttribute("src")||"";
      if(src.indexOf("/assets/brand/")<0&&src.indexOf("/assets/images/")<0){
        el.removeAttribute("src"); el.alt="";
      }
    });
    /* Chữ còn sót trong tiêu đề/nhãn/nút: gỡ tên, mã đơn, tiền, ngày giờ */
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    var nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(function(n){
      var t=n.nodeValue;
      if(/Xin chào/.test(t)){ n.nodeValue=t.replace(/Xin chào[^!]*!/,"Xin chào!"); return; }
      var clean=scrubText(t);
      if(clean!==t)n.nodeValue=clean;
    });
    /* Số đếm demo trên nút/tab/nhãn lọc */
    root.querySelectorAll("button,.fchip,.nav-item,.tabbar button").forEach(function(el){
      el.childNodes.forEach(function(n){
        if(n.nodeType===3)n.nodeValue=n.nodeValue
          .replace(/\s*\(\d+\)\s*$/,"")
          .replace(/^(\s*(?:Ngoại lệ|Phê duyệt|Thông báo|Đơn của tôi|Đang đóng hàng|Chờ chuyển hàng))\s+\d+\s*$/,"$1");
      });
      var lbl=el.querySelector&&el.querySelector(".btn-label,.func-label");
      if(lbl)lbl.textContent=lbl.textContent.replace(/\s+\d+\s*$/,"");
    });
    root.querySelectorAll("[data-search]").forEach(function(el){
      el.removeAttribute("data-search");
    });
    root.querySelectorAll("*").forEach(function(el){
      Array.prototype.slice.call(el.attributes||[]).forEach(function(a){
        if(a.name.indexOf("data-cfg-")===0)el.removeAttribute(a.name);
      });
    });
    return root;
  }
  function sanitizeHTML(html){
    var tpl=document.createElement("template");
    tpl.innerHTML=String(html==null?"":html);
    sanitizeRoot(tpl.content);
    return tpl.innerHTML;
  }

  /* CUSTOM/DYNAMIC: vẽ như cũ rồi làm trống, giữ bố cục từng màn */
  try{
    Object.keys(CUSTOM).forEach(function(k){
      var orig=CUSTOM[k];
      if(typeof orig!=="function"||orig.__vtEmpty)return;
      var wrapped=function(sc){ return sanitizeHTML(orig(sc)); };
      wrapped.__vtEmpty=true;
      CUSTOM[k]=wrapped;
    });
  }catch(e){}
  try{
    Object.keys(DYNAMIC).forEach(function(k){
      var orig=DYNAMIC[k];
      if(typeof orig!=="function"||orig.__vtEmpty)return;
      var wrapped=function(sc){ return scrubScreenDef(orig(sc)); };
      wrapped.__vtEmpty=true;
      DYNAMIC[k]=wrapped;
    });
  }catch(e){}

  scrubState();
  /* Màn vẽ sẵn trước khi auth xong (stage ẩn sau login) cũng trống */
  try{
    var bar=$("cfgBar"); if(bar)bar.remove();
    sanitizeRoot(content);
    sanitizeRoot(document.querySelector(".sidebar"));
    sanitizeRoot(document.querySelector(".tabbar"));
  }catch(e){}

  /* ---------- Chặn thao tác nghiệp vụ demo ---------- */
  var UI_ACTS={
    "go":1,"form:pin":1,"ws-cal-nav":1,"ws-week-step":1,
    "kpi-period-step":1,"rev3-step":1,"rev3-mode":1,
    "report-date-step":1,"report-date-today":1,
    "partner-date-today":1,"partner-date-open":1,"att-date":1,
    "hr-contract-filter":1,"kt-week-dept":1,"pay-dept":1,
    "data-period":1,"lk-toggle":1,"ops-toggle":1,"kpi-cal-year":1
  };
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="confirm"&&/đã đăng xuất/.test(String(arg||"")))
      return origHandleAct(kind,arg,label,el);
    if(UI_ACTS[kind])return origHandleAct(kind,arg,label,el);
    if(typeof toast==="function")
      toast("info","Chưa kết nối dữ liệu — màn hình đang trống.");
  };
  window.handleAct=handleAct;

  /* Modal nghiệp vụ demo không mở; chỉ modal auth/cài đặt chưa lưu */
  var origOpenModal=openModal;
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    var t=String(title||"");
    if(/Đăng xuất|Đổi PIN|Cài đặt chưa lưu/.test(t))
      return origOpenModal(title,sub,bodyHTML,okLabel,onOk);
    if(typeof toast==="function")
      toast("info","Chưa kết nối dữ liệu — màn hình đang trống.");
  };
  window.openModal=openModal;

  /* Gợi ý sản phẩm/người từ dữ liệu demo không hiện */
  document.addEventListener("input",function(e){
    var el=e.target;
    if(el&&el.hasAttribute&&el.hasAttribute("data-prod-input")){
      e.stopImmediatePropagation();
      var combo=el.closest?el.closest(".prod-combo,.combo"):null;
      if(combo)combo.querySelectorAll(".prod-suggest,.suggest,.combo-list")
        .forEach(function(x){x.remove();});
    }
  },true);

  /* ---------- Vẽ màn/nav xong thì làm trống ---------- */
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    scrubState();
    var out;
    try{ out=origRenderScreen(opts); }
    catch(e){
      /* Màn phụ thuộc dòng dữ liệu demo đầu tiên: khung trống, không sập */
      var d=DEPTS[state.dept]||{}, title="Chưa có dữ liệu";
      try{
        var def=S[(state.dept==="giamdoc"?"admin":state.dept)+":"+state.screen];
        if(def&&def.title)title=def.title;
      }catch(_){}
      content.innerHTML='<div class="page-head"><div><div class="crumb"><b>'+esc(d.label||state.dept)+'</b> › '+esc(title)+'</div>'
        +'<h1>'+esc(title)+'</h1><div class="sub">Chưa kết nối dữ liệu</div></div></div>'
        +emptyHTML();
    }
    sanitizeRoot(content);
    sanitizeRoot(document.querySelector(".sidebar"));
    sanitizeRoot(document.querySelector(".tabbar"));
    if(!opts||opts.preserve!==true){
      try{content.style.minHeight="";window.scrollTo(0,0);}catch(e){}
    }
    document.querySelectorAll("[data-bell-bdg]").forEach(function(el){
      el.textContent=""; el.style.display="none";
    });
    return out;
  };
  window.renderScreen=renderScreen;

  var origRenderNav=renderNav;
  renderNav=function(){
    scrubState();
    var out=origRenderNav();
    document.querySelectorAll(".bdg,[data-bell-bdg]").forEach(function(el){
      if(el.hasAttribute("data-bell-bdg")){
        el.textContent=""; el.style.display="none";
      }else el.remove();
    });
    return out;
  };
  window.renderNav=renderNav;

  window.VITOT_DATA_CONNECTED=false;
  window.vitotSanitizeEmpty=sanitizeRoot;
})();
