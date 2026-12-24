'use strict';
/* Module MKT Ads — domain thuần đợt 05 (Backend Roadmap).
   Chỉ đo/đọc: không tự bật/tắt/tạo/nhân bản/đổi ngân sách Ads.
   Logic thư mục frontend thứ 14 ngoài phạm vi, không động vào. */
const MKT_SHARED_KEY_WRITE = Object.freeze({
  mktCampaigns:['mkt','quantri'], mktChannels:['mkt','quantri'],
  mktDaily:['mkt','quantri'], mktLeads:['mkt','quantri','sale']
});
const MKT_SHARED_KEY_READ = Object.freeze({
  mktCampaigns:['mkt','quantri','admin','giamdoc'],
  mktChannels:['mkt','quantri','admin','giamdoc'],
  mktDaily:['mkt','quantri','admin','giamdoc'],
  mktLeads:['mkt','quantri','sale','admin','giamdoc']
});
function inboxPageId(c) {
  const m = String(c.address || '').match(/\/pages\/([^/?#]+)/);
  if (!m) throw new Error('Pancake Inbox cần Page ID của trang.');
  return decodeURIComponent(m[1]);
}
module.exports = { MKT_SHARED_KEY_WRITE, MKT_SHARED_KEY_READ, inboxPageId };
