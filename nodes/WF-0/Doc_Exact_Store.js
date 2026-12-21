// Bỏ khối mẫu biểu QTDA rỗng (Gemini đọc scan trả toàn số 0, bảng trống) để Tong_Hop_Thong_Tin không lấy khối rỗng đè số đúng của file khác (TEST-DS05, 30/11/2026).
// Giữ tên Doc_Exact_Store vì Tong_Hop_Thong_Tin, Loc_Thong_Tin, Phan_Nhom_Ho_So đọc $('Doc_Exact_Store'); node Sheets tên Doc_Exact_Store_Tho.
// Dự toán (người dùng chốt 05/12/2026): có QĐ phê duyệt dự toán riêng thì bỏ bảng dự toán bóc từ QĐ dự án; không có thì QĐ phê duyệt/điều chỉnh dự án là QĐ phê duyệt dự toán
// (bản bóc cũ chưa có bảng dự toán trong QĐ dự án: dựng 7 khoản từ cơ cấu tổng mức đầu tư của QĐ mới nhất), đánh dấu _du_toan_theo_qd_du_an.
// Thay quy tắc ngày 05/12/2026 (người dùng chốt 21/12/2026): có QĐ dự toán riêng thì bảng dự toán của QĐ dự án KHÔNG bị bỏ mà đánh dấu _du_toan_du_phong:
// Tong_Hop_Thong_Tin chỉ dùng nó khi mọi QĐ dự toán riêng chỉ có một phần khoản mục (ví dụ dự toán chi phí chuẩn bị đầu tư chỉ có tư vấn, chi phí khác).
const rong = function (b) {
  if (!b || typeof b !== 'object') { return true; }
  const s = JSON.stringify(b);
  return !/"[a-z0-9_]*_vnd":\s*-?[1-9]/.test(s) && !/"(nguon_von|chi_phi|theo_nam|dong|tai_san|phap_ly|hop_dong)":\s*\[\s*\{/.test(s);
};
// <manh-sach>
// Mảnh Exact_Store của một file: lần ghi thử lại (WF-U Ghi_Exact_Store) có thể ghi một mảnh hai lần; chỉ giữ lượt ghi cuối (checksum của dòng cuối), mỗi chunk_no một dòng, xếp theo chunk_no (20/12/2026)
const manhSach = function (a) {
  const ck = String(a[a.length - 1].checksum === undefined ? '' : a[a.length - 1].checksum), giu = {};
  a.forEach(function (x) { if (String(x.checksum === undefined ? '' : x.checksum) === ck) giu[Number(x.chunk_no)] = x; });
  return Object.keys(giu).map(function (k) { return giu[k]; }).sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
};
// </manh-sach>
const nhom = {}, thuTu = [];
$('Doc_Exact_Store_Tho').all().forEach(function (i) {
  const r = Object.assign({}, i.json); const k = String(r.dossier_id) + '|' + String(r.ref_id);
  if (!nhom[k]) { nhom[k] = []; thuTu.push(k); } nhom[k].push(r);
});
const docs = thuTu.map(function (k) {
  const a = manhSach(nhom[k]);
  let j = null; try { j = JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')); } catch (e) { }
  return { rows: a, j: j, doi: false };
});
docs.forEach(function (d) {
  const j = d.j; if (!j || JSON.stringify(j).indexOf('mau_') < 0) return;
  const q = j.mau_qtda;
  // Mẫu 06/QTDA ghi "không có" (không số) vẫn là thông tin: chủ đầu tư kê khai không có vật tư tồn đọng, không bỏ (người dùng chốt 14/12/2026)
  if (q && typeof q === 'object') { Object.keys(q).forEach(function (k) { if (k !== 'm06' && rong(q[k])) { delete q[k]; d.doi = true; } }); }
  ['mau_01', 'mau_03', 'mau_05', 'mau_07'].forEach(function (k) { if (j[k] && rong(j[k])) { delete j[k]; d.doi = true; } });
});
// Mẫu 07/QTDA có dòng nhóm (không số thứ tự, vd Xây dựng, Tư vấn, Chi phí khác) đứng trước các dòng chi tiết đánh số: bỏ dòng nhóm khi tổng dòng con khớp (±1.000 đồng)
// để Tong_Hop_Thong_Tin không cộng cả nhóm lẫn dòng con vào số đã thanh toán từng dòng; dòng con nhận tên nhóm ở cột nhom (TEST-DS07: Quản lý dự án 1,55 tỷ thành 3,1 tỷ; người dùng chốt 06/12/2026)
const boNhomM07 = function (b) {
  if (!b || !Array.isArray(b.dong)) return false;
  const so = function (v) { const n = Number(v); return isNaN(n) ? 0 : n; };
  const coMa = function (c) { return String(c.ma === undefined || c.ma === null ? '' : c.ma).trim() !== ''; };
  const bo = [];
  b.dong.forEach(function (c, i) {
    if (coMa(c) || c.da_giai_ngan_vnd === null || c.da_giai_ngan_vnd === undefined) return;
    let s = 0, n = 0;
    for (let k = i + 1; k < b.dong.length && coMa(b.dong[k]); k++) { s += so(b.dong[k].da_giai_ngan_vnd); n++; }
    if (n && Math.abs(s - so(c.da_giai_ngan_vnd)) <= 1000) {
      bo.push(i);
      // dòng con chưa ghi nhóm thì nhận tên dòng nhóm (Tư vấn, Chi phí khác…) để ghép đúng khoản mục
      for (let k = i + 1; k <= i + n; k++) { if (!String(b.dong[k].nhom || '').trim()) b.dong[k].nhom = c.noi_dung; }
    }
  });
  if (!bo.length) return false;
  b.dong = b.dong.filter(function (c, i) { return bo.indexOf(i) < 0; });
  return true;
};
docs.forEach(function (d) {
  const j = d.j; if (!j) return;
  const q = j.mau_qtda && typeof j.mau_qtda === 'object' ? j.mau_qtda : {};
  if (boNhomM07(q.m07)) d.doi = true;
  if (boNhomM07(j.mau_07)) d.doi = true;
  // Bảng chi phí: dòng gốc (không parent_code) có dòng con trỏ tới là dòng nhóm dù lúc đọc chưa gắn is_summary_group (giống WF-B chonBangCP), để phân bổ thanh toán không chia cho cả nhóm và dòng con
  if (Array.isArray(j.rows)) {
    const laCha = {};
    j.rows.forEach(function (r) { const p = String((r && r.parent_code) || '').trim(); if (p) laCha[p] = true; });
    j.rows.forEach(function (r) { if (r && !String(r.parent_code || '').trim() && laCha[String(r.code || '').trim()] && String(r.is_summary_group).toLowerCase() !== 'true') { r.is_summary_group = true; d.doi = true; } });
  }
});
const coDT = function (j) { return j && j.du_toan && Array.isArray(j.du_toan.hang_muc) && j.du_toan.hang_muc.length; };
const laQDDA = function (j) { return j && j.loai_ho_so === 'quyet_dinh_du_an' && !/nhiệm vụ|khảo sát|đề cương|chuẩn bị đầu tư|báo cáo (kết quả|thẩm định)/i.test(String(j.trich_yeu || '')); };
const theoHS = {};
docs.forEach(function (d) { const did = String(d.rows[0].dossier_id); (theoHS[did] = theoHS[did] || []).push(d); });
Object.keys(theoHS).forEach(function (did) {
  const ds = theoHS[did];
  const rieng = ds.some(function (d) { return coDT(d.j) && d.j.loai_ho_so !== 'quyet_dinh_du_an'; });
  const qd = ds.filter(function (d) { return laQDDA(d.j); });
  const danh = function (d) { if (rieng) { d.j._du_toan_du_phong = true; } else { d.j._du_toan_theo_qd_du_an = true; } d.doi = true; };
  const coBang = qd.filter(function (d) { return coDT(d.j); });
  if (coBang.length) { coBang.forEach(danh); return; }
  const TEN_CC = [['boi_thuong_vnd', 'Chi phí bồi thường, hỗ trợ, tái định cư'], ['xay_dung_vnd', 'Chi phí xây dựng'], ['thiet_bi_vnd', 'Chi phí thiết bị'], ['quan_ly_du_an_vnd', 'Chi phí quản lý dự án'], ['tu_van_vnd', 'Chi phí tư vấn đầu tư xây dựng'], ['khac_vnd', 'Chi phí khác'], ['du_phong_vnd', 'Chi phí dự phòng']];
  const q = qd.filter(function (d) { const c = (d.j.thong_tin_du_an || {}).co_cau; return c && TEN_CC.some(function (k) { return Number(c[k[0]]) > 0; }); })
    .sort(function (a, b) { return String(a.j.ngay_van_ban || '').localeCompare(String(b.j.ngay_van_ban || '')); }).slice(-1)[0];
  if (!q) return;
  const c = q.j.thong_tin_du_an.co_cau;
  q.j.du_toan = { tong_du_toan_vnd: q.j.thong_tin_du_an.tong_muc_dau_tu_vnd || null, hang_muc: TEN_CC.filter(function (k) { return Number(c[k[0]]) > 0; }).map(function (k, i) { return { ma: String(i + 1), ten: k[1], cha: null, gia_tri_vnd: Math.round(Number(c[k[0]])) }; }) };
  danh(q);
});
const out = [];
docs.forEach(function (d) {
  if (!d.doi || !d.j) { d.rows.forEach(function (r) { out.push({ json: r }); }); return; }
  // một dòng chứa toàn bộ payload (chỉ dùng trong lần chạy, không ghi lại Sheets)
  out.push({ json: Object.assign({}, d.rows[0], { chunk_no: 1, chunk_total: 1, payload_json: JSON.stringify(d.j) }) });
});
return out;