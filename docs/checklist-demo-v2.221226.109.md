# Checklist v2.221226.109 — Hồ Ship/Vận đơn không trống, claim mồ côi quay danh sách gán

- [ ] Key Vận đơn mù/lỗi/rỗng: hồ Ship + Vận đơn vẫn hiện đơn 8/9 nhờ fallback hợp key Ship, không phụ thuộc duy nhất Key Vận đơn.
- [ ] Snapshot hợp key quá 8 giây sau deploy/đệm nguội: hồ giữ snapshot tốt gần nhất, không trống đơn.
- [ ] Đơn 252770 (claim reserve Vận đơn gán, POS không có dòng Ship): tự hoàn claim, quay danh sách gán Vận đơn/hồ chung, không kẹt Đơn của tôi.
- [ ] Claim Vận đơn gán đã verified (POS có dòng `Ship: tên - SĐT`): không bị dọn, Ship vẫn Đơn của tôi.
- [ ] Ship tự giữ đơn (không assignedBy), claim đã picked/proof, lượt gán đang ghi POS dưới 30 giây: không bị dọn.
- [ ] Ship giữ/quét/Đã nhận/Hủy/Hoàn bằng Key Ship riêng và Vận đơn gán trực tiếp v108 không đổi.
