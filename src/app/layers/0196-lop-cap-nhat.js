"use strict";
(function(){
  var real={
    "neon-sale":[1.97,4.52,33.05],"neon-kho":[243.17,4.45,36.68],
    "neon-ship":[153.28,4.90,34.71],"neon-nhanvien":[81.05,4.22,34.87]
  };
  state.connections.forEach(function(c){
    if(real[c.id]){
      c.status="run"; c.last="08:14 18/12/2026"; c.lastKind="đo Usage";
      c.quota=[{label:"Truyền dữ liệu",used:real[c.id][0],limit:5000,unit:"MB"},
               {label:"Compute",used:real[c.id][1],limit:100,unit:"CU-hrs"},
               {label:"Lưu trữ",used:real[c.id][2],limit:1024,unit:"MB"}];
    }
  });
})();
