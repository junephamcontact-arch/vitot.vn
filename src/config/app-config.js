"use strict";
/* Cấu hình công khai phía trình duyệt. Không đặt khóa POS, Neon, API secret tại đây.
   Đăng nhập thật qua /api/auth/* của chính server này. */
window.VITOT_APP_VERSION = "v2.221226.115";
window.VITOT_CONFIG = Object.freeze({
  appVersion: window.VITOT_APP_VERSION,
  demoMode: false,
  apiBaseUrl: "",
  dataSource: "chua-ket-noi"
});
