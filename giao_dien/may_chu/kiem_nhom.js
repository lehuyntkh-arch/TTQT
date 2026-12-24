// So cả nhóm trước khi gửi Findings. Không tự chấp nhận dòng còn thiếu.
module.exports = function kiemNhom(findings, dong) {
  const moi = new Map(dong.map(r => [r.finding_id, r.status]));
  const nhom = new Map();
  for (const f of findings) {
    const id = f.finding_id || '';
    let key;
    if (id.includes('|R09|bang-chi-phi|')) key = 'nguon';
    else if (id.includes('|R12|')) {
      // Bản cũ ghi CHUNG. Chỉ nhận diện gói qua tiền tố đủ cả tên và hợp đồng.
      const goi = f.package_id && f.package_id !== 'CHUNG' ? f.package_id :
        (String(f.message || '').match(/^Gói .*? \(hợp đồng .*?\) gộp xây dựng/) || [])[0];
      if (!goi) {
        if (moi.get(id) === 'Chấp nhận') return 'R12 chưa rõ gói. Cần tính lại trước khi ghi.';
        continue;
      }
      key = 'R12:' + goi;
    } else continue;
    if (!nhom.has(key)) nhom.set(key, []);
    nhom.get(key).push(f);
  }
  for (const [key, ds] of nhom) {
    if (!ds.some(f => moi.has(f.finding_id))) continue;
    const status = ds.map(f => moi.get(f.finding_id) || f.status);
    const n = status.filter(s => s === 'Chấp nhận').length;
    if (key === 'nguon') {
      if (n !== 1 || status.some(s => !['Chấp nhận', 'Bỏ qua'].includes(s)))
        return 'Chọn đúng một nguồn chi phí và bỏ qua các nguồn đối chiếu trước khi ghi.';
    } else if (n && (n !== ds.length || ds.length < 2)) {
      return 'R12 cần chấp nhận đủ các khoản mục cùng gói. Chưa ghi thay đổi nào.';
    }
  }
  return '';
};
