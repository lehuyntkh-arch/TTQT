// Gộp kết quả liệt kê một cấp thư mục: file đưa vào danh sách, thư mục con đưa vào hàng đợi vòng sau.
// Bỏ qua thư mục Ket_Qua (nơi WF-C xuất báo cáo) và _Ban_Goc_Cu (nơi cất file .xls/.doc gốc sau khi tự chuyển định dạng) ngay dưới Ho_So.
// Bỏ qua thêm _Ban_Cu (WF-U cất file cũ bị chủ đầu tư nộp lại thay thế) và Cap_Nhat (file nộp lại chờ WF-U xác nhận), 15/12/2026.
const q = $('Hang_Doi_Thu_Muc').all(0, $runIndex);
const st = q[0].json._st;
const files = st.files.slice(), canh = st.canh.slice(), next = [];
let banGoc = st.ban_goc_id || '';
const FOLDER = 'application/vnd.google-apps.folder';
$input.all().forEach(function (it, k) {
  const pi = it.pairedItem && typeof it.pairedItem.item === 'number' ? it.pairedItem.item : k;
  const p = (q[pi] || q[k]).json; const r = it.json || {};
  const ten = p.path || 'Ho_So';
  if (r.error) { canh.push('Khong liet ke duoc thu muc ' + ten + ': ' + String(r.error.message || r.error)); return; }
  if (r.nextPageToken) { canh.push('Thu muc ' + ten + ' co hon 1000 muc, moi lay 1000 muc dau'); }
  (r.files || []).forEach(function (f) {
    const duong = p.path ? p.path + '/' + f.name : f.name;
    if (f.mimeType === FOLDER) {
      if (!p.path && /^ket[_ ]?qua$/i.test(String(f.name || '').trim())) { return; }
      if (!p.path && /^_ban_goc_cu$/i.test(String(f.name || '').trim())) { banGoc = f.id; return; }
      if (!p.path && /^(_ban_cu|cap[_ ]?nhat)$/i.test(String(f.name || '').trim())) { return; }
      next.push({ id: f.id, path: duong, ten: f.name });
      return;
    }
    files.push({ id: f.id, name: f.name, mimeType: f.mimeType, size: Number(f.size) || 0, md5: f.md5Checksum || '', thu_muc: p.path || '', goi: p.path ? p.ten : 'CHUNG', parent: p.id });
  });
});
const depth = st.depth + 1;
if (next.length && depth >= 20) { canh.push('Dung quet o cap ' + depth + ' (qua sau): ' + next.map(function (n) { return n.path; }).join('; ')); next.length = 0; }
return [{ json: { files: files, next: next, depth: depth, canh: canh, so_thu_muc_tiep: next.length, ban_goc_id: banGoc } }];
