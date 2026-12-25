// So cả nhóm trước khi gửi Findings. Không tự chấp nhận dòng còn thiếu.
const tachPhienR09 = function (id) {
  const s = String(id || '');
  const i = s.indexOf('|R09|bang-chi-phi|');
  if (i < 0) return '';
  const duoi = s.slice(i + '|R09|bang-chi-phi|'.length);
  const m = duoi.match(/^(v1-[a-z0-9-]+)\|.+$/i);
  return m ? m[1] : '';
};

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
  const guiNguon = dong.filter(r => String(r.finding_id || '').includes('|R09|bang-chi-phi|'));
  if (guiNguon.length && !nhom.has('nguon')) {
    return 'Phiên bản nguồn bảng chi phí đã thay đổi. Tải lại trước khi ghi.';
  }
  for (const [key, ds] of nhom) {
    if (key === 'nguon') {
      if (!ds.some(f => moi.has(f.finding_id)) && !guiNguon.length) continue;
      const phienDS = [...new Set(ds.map(f => tachPhienR09(f.finding_id)).filter(Boolean))];
      if (phienDS.length > 1) {
        return 'Nguồn bảng chi phí có nhiều phiên bản, cần tải lại trước khi ghi.';
      }
      if (phienDS.length === 1) {
        const p = phienDS[0];
        if (ds.some(f => tachPhienR09(f.finding_id) !== p) || guiNguon.some(r => tachPhienR09(r.finding_id) !== p)) {
          return 'Phiên bản nguồn bảng chi phí đã thay đổi. Tải lại trước khi ghi.';
        }
      } else if (guiNguon.some(r => tachPhienR09(r.finding_id))) {
        return 'Phiên bản nguồn bảng chi phí đã thay đổi. Tải lại trước khi ghi.';
      }
      const status = ds.map(f => moi.get(f.finding_id) || f.status);
      const n = status.filter(s => s === 'Chấp nhận').length;
      if (n !== 1 || status.some(s => !['Chấp nhận', 'Bỏ qua'].includes(s))) {
        return 'Chọn đúng một nguồn chi phí và bỏ qua các nguồn đối chiếu trước khi ghi.';
      }
    } else {
      const ids = new Set(ds.map(f => f.finding_id));
      const gui = dong.filter(r => ids.has(r.finding_id));
      if (!gui.length) continue;
      if (gui.length !== ds.length || new Set(gui.map(r => r.finding_id)).size !== ds.length || new Set(gui.map(r => r.status)).size !== 1) {
        return 'R12: cần gửi đủ các khoản mục trong gói với cùng trạng thái xử lý. Chưa ghi thay đổi nào.';
      }
    }
  }
  return '';
};
