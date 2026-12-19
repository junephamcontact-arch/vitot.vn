"use strict";
/* Cấu hình công khai phía trình duyệt. Không đặt khóa POS, Neon, API secret tại đây.
   Đăng nhập thật qua /api/auth/* của chính server này. */
window.VITOT_CONFIG = Object.freeze({
  demoMode: false,
  apiBaseUrl: "",
  dataSource: "snapshot-demo"
});
