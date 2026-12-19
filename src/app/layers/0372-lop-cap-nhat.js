"use strict";
(function(){
  var g=DEPTS.quantri.groups[0];
  if(g&&!g[1].some(function(it){return it[0]==="bao-cao-giam-doc";})){
    var idx=g[1].findIndex(function(it){
      return it[0]==="van-de-he-thong"; });
    g[1].splice(idx<0?g[1].length:idx+1,0,
      ["bao-cao-giam-doc","Báo cáo Giám đốc","chart"]);
  }
  TITLES["quantri:bao-cao-giam-doc"]="Báo cáo Giám đốc";
  if(typeof DEPT_HOME!=="undefined"&&DEPT_HOME.quantri){
    if(DEPT_HOME.quantri.gui&&DEPT_HOME.quantri.gui[0])
      DEPT_HOME.quantri.gui[0][2]="bao-cao-giam-doc";
    if(DEPT_HOME.quantri.bao&&!DEPT_HOME.quantri.bao.some(
        function(b){return b[1]==="bao-cao-giam-doc";}))
      DEPT_HOME.quantri.bao.unshift(
        ["Báo cáo Giám đốc","bao-cao-giam-doc"]);
  }
})();
