// WF-U Lap_Ke_Hoach: chủ đầu tư nộp bản cập nhật (người dùng chốt 15/12/2026).
// Khối = tờ trình đề nghị quyết toán, từng Mẫu 01–07/QTDA (Mẫu 08 tính như Mẫu 01). Khối có trong file mới (thư mục Ho_So/Cap_Nhat)
// thay khối cùng loại ở file cũ: file cũ chỉ gồm các khối bị thay → thay cả file (xóa dữ liệu, chuyển file sang Ho_So/_Ban_Cu);
// file cũ còn khối khác (vd tờ trình kèm Mẫu 02, 03, 06 không nộp lại) → chỉ bỏ khối bị thay khỏi dữ liệu file đó, file giữ nguyên chỗ.
// Số chuyên viên nhập ở ô trắng bảng chi phí cũ (I giá trúng thầu, K thẩm tra, L đã thanh toán, M lý do, O TMĐT) chép sang dòng
// tương ứng của bảng mới khi ô mới còn trống; dòng cũ không có trong bảng mới, hoặc số CĐT đề nghị đã đổi, ghi Review_Flags CAP_NHAT.
// Đầu vào: Gop_Config (dossier_id), Chon_File_Moi (moi: file trong Cap_Nhat), Doc_Exact_Moi (Exact_Store sau khi đọc file mới), Doc_Raw (Raw_Chi_Phi_CDT).
const cfg = $('Gop_Config').first().json;
const did = String(cfg.dossier_id).trim();
const moi = ($('Chon_File_Moi').first().json.moi || []);
const s6 = function (id) { return String(id || '').slice(-6); };
const sufMoi = {}; moi.forEach(function (f) { sufMoi[s6(f.id)] = f; });
const laRefFile = function (ref) { return /^(PL|HD|CP|KB|KT|KH|KL)-.{6}$/.test(ref); };
const has = function (v) { return v !== undefined && v !== null && String(v).trim() !== ''; };
const num = function (v) { if (!has(v)) { return null; } const n = Number(String(v).split(',').join('')); return isNaN(n) ? null : Math.round(n); };
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
const chuanTen = function (s) { return String(s || '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim(); };
// Báo cáo kiểm toán độc lập cũng là một khối: báo cáo mới thay báo cáo cũ, bản cũ sang _Ban_Cu (quy tắc báo cáo kiểm toán 16/12/2026, mục 6 tài liệu thiết kế);
// kết luận thanh tra, Kiểm toán nhà nước không thay
const TEN_KHOI = { to_trinh: 'Tờ trình', m01: 'Mẫu 01', m02: 'Mẫu 02', m03: 'Mẫu 03', m04: 'Mẫu 04', m05: 'Mẫu 05', m06: 'Mẫu 06', m07: 'Mẫu 07', kiem_toan: 'Báo cáo kiểm toán' };
const THU_TU = Object.keys(TEN_KHOI);
const so2 = function (m) { const s = String(m === undefined || m === null ? '' : m).replace(/\D/g, '').replace(/^0+/, ''); if (!s) { return ''; } const k = ('0' + s).slice(-2); return k === '08' ? '01' : k; };

// <manh-sach>
// Mảnh Exact_Store của một file: lần ghi thử lại (WF-U Ghi_Exact_Store) có thể ghi một mảnh hai lần; chỉ giữ lượt ghi cuối (checksum của dòng cuối), mỗi chunk_no một dòng, xếp theo chunk_no (20/12/2026)
const manhSach = function (a) {
  const ck = String(a[a.length - 1].checksum === undefined ? '' : a[a.length - 1].checksum), giu = {};
  a.forEach(function (x) { if (String(x.checksum === undefined ? '' : x.checksum) === ck) giu[Number(x.chunk_no)] = x; });
  return Object.keys(giu).map(function (k) { return giu[k]; }).sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
};
// </manh-sach>
// Gom Exact_Store theo ref_id của hồ sơ (mảnh nối theo chunk_no)
const nhom = {}, thuTu = [];
$('Doc_Exact_Moi').all().forEach(function (i) {
  const r = i.json || {}; if (String(r.dossier_id === undefined ? '' : r.dossier_id).trim() !== did) { return; }
  const ref = String(r.ref_id || '').trim(); if (!laRefFile(ref)) { return; }
  if (!nhom[ref]) { nhom[ref] = []; thuTu.push(ref); } nhom[ref].push(r);
});
const docs = thuTu.map(function (ref) {
  const a = manhSach(nhom[ref]);
  let j = null; try { j = JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')); } catch (e) { }
  return { ref: ref, rows: a, j: j, ten: String(a[0].source_file || ref), goi: String(a[0].package_id || 'CHUNG'), moi: !!sufMoi[ref.slice(-6)] };
});

// Các khối một file mang. Khối mẫu chỉ tính khi có số liệu (Gemini đọc scan hay trả khung mẫu toàn số 0, bảng trống: như WF-0 Doc_Exact_Store bỏ khối rỗng);
// Mẫu 06 ghi "không có" vẫn là khối. Tờ trình chỉ tính khi là tờ trình đề nghị quyết toán (tờ trình xin duyệt KQLCNT, dự toán… không phải). danh_sach_mau
// (mẫu được nhắc trong file) không đủ để tính khối; file mới nhắc mẫu mà không đọc được số thì chỉ cảnh báo (15/12/2026, phát hiện khi chạy TEST-DS08).
const rong = function (b) {
  if (!b || typeof b !== 'object') { return true; }
  const s = JSON.stringify(b);
  return !/"[a-z0-9_]*_vnd":\s*-?[1-9]/.test(s) && !/"(nguon_von|chi_phi|theo_nam|dong|tai_san|phap_ly|hop_dong|vat_tu)":\s*\[\s*\{/.test(s);
};
const khongDau = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); };
const laToTrinhQT = function (j) {
  const co = j.loai_ho_so === 'to_trinh' || (j.to_trinh && typeof j.to_trinh === 'object' && (has(j.to_trinh.so) || has(j.to_trinh.gia_tri_de_nghi_vnd)));
  return !!co && /quyet toan/.test(khongDau(String(j.trich_yeu || '') + ' ' + JSON.stringify(j.to_trinh || {})));
};
const khoiCua = function (d) {
  const j = d.j, k = {}, nhac = {}; d.nhac = nhac; if (!j) { return k; }
  if (laToTrinhQT(j)) { k.to_trinh = true; }
  if (j.doc_group === 'KIEM_TOAN' && !j.nghiem_thu && j.loai_ho_so !== 'nghiem_thu' && !/nghiệm thu/i.test(String(j.trich_yeu || '')) && !/thanh tra|kiểm toán nhà nước|KTNN/i.test(String(j.trich_yeu || '') + ' ' + String(j.co_quan_ban_hanh || '') + ' ' + String((j.kiem_toan || {}).don_vi_kiem_toan || ''))) { k.kiem_toan = true; }
  const coSo = function (m, b) { if (m === '06' ? (b && typeof b === 'object') : !rong(b)) { k['m' + m] = true; } };
  const q = j.mau_qtda && typeof j.mau_qtda === 'object' ? j.mau_qtda : {};
  Object.keys(q).forEach(function (x) { const m = so2(x); if (m) { coSo(m, q[x]); } });
  ['01', '02', '03', '05', '06', '07', '08'].forEach(function (m) { if (j['mau_' + m] && typeof j['mau_' + m] === 'object') { coSo(so2(m), j['mau_' + m]); } });
  if (Array.isArray(j.rows) && j.rows.length && (j.doc_group === 'CHI_PHI' || j.bo_mau || /^CP-/.test(d.ref))) { k.m04 = true; }
  (Array.isArray(j.danh_sach_mau) ? j.danh_sach_mau : []).forEach(function (m) { const s = so2(m && typeof m === 'object' ? m.mau : m); if (s) { nhac['m' + s] = true; } });
  Object.keys(k).forEach(function (x) { if (!TEN_KHOI[x]) { delete k[x]; } });
  return k;
};
docs.forEach(function (d) { d.khoi = khoiCua(d); });
const docMoi = docs.filter(function (d) { return d.moi; });
const khoiMoi = {}; docMoi.forEach(function (d) { Object.keys(d.khoi).forEach(function (k) { (khoiMoi[k] = khoiMoi[k] || []).push(d.ten); }); });
const canhNhac = []; docMoi.forEach(function (d) { Object.keys(d.nhac || {}).forEach(function (k) { if (TEN_KHOI[k] && !d.khoi[k]) { canhNhac.push('File moi ' + d.ten + ' co ' + TEN_KHOI[k] + ' nhung khong doc duoc so lieu: khong thay ' + TEN_KHOI[k] + ' cu; kiem tra file hoac nhap tay'); } }); });

// Bỏ một khối khỏi dữ liệu file cũ (giữ phần còn lại)
const boKhoi = function (j, k) {
  if (k === 'to_trinh') { delete j.to_trinh; if (j.loai_ho_so === 'to_trinh') { j.loai_ho_so = 'khac'; } return; }
  if (k === 'kiem_toan') { delete j.kiem_toan; delete j.kiem_toan_ct; if (j.doc_group === 'KIEM_TOAN') { j.doc_group = 'KHAC'; } return; }
  const m = k.slice(1);
  if (j.mau_qtda && typeof j.mau_qtda === 'object') { Object.keys(j.mau_qtda).forEach(function (x) { if (so2(x) === m) { delete j.mau_qtda[x]; } }); if (!Object.keys(j.mau_qtda).length) { j.mau_qtda = null; } }
  delete j['mau_' + m]; if (m === '01') { delete j.mau_08; }
  if (so2((String(j.loai_ho_so || '').match(/^mau_0?(\d)_qtda$/) || [])[1]) === m) { j.loai_ho_so = 'khac'; }
  if (m === '04') { delete j.rows; delete j.tong_chi_tiet; delete j.dong_tong; }
  if (Array.isArray(j.danh_sach_mau)) { j.danh_sach_mau = j.danh_sach_mau.filter(function (x) { return so2(x && typeof x === 'object' ? x.mau : x) !== m; }); }
};
const chiaManh = function (d, j) {
  const payload = JSON.stringify(j), kich = 45000, soManh = Math.max(1, Math.ceil(payload.length / kich));
  let h = 0; for (let i = 0; i < payload.length; i++) { h = (h * 31 + payload.charCodeAt(i)) % 1000000007; }
  const r0 = d.rows[0], out = [];
  for (let m = 0; m < soManh; m++) {
    out.push({ dossier_id: did, package_id: r0.package_id, ref_id: d.ref, store_type: r0.store_type, chunk_no: m + 1, chunk_total: soManh, checksum: String(h), payload_json: payload.slice(m * kich, (m + 1) * kich), source_file: r0.source_file });
  }
  return out;
};

const thayHet = [], thayMotPhan = [], manhMoi = [], co = canhNhac.slice();
const luc = new Date().toISOString();
docs.filter(function (d) { return !d.moi; }).forEach(function (d) {
  const ks = Object.keys(d.khoi); if (!ks.length) { return; }
  const bi = ks.filter(function (k) { return khoiMoi[k]; }); if (!bi.length) { return; }
  const boi = []; bi.forEach(function (k) { khoiMoi[k].forEach(function (t) { if (boi.indexOf(t) < 0) { boi.push(t); } }); });
  const muc = { ref: d.ref, ten: d.ten, goi: d.goi, khoi_bi_thay: bi, khoi_con: ks.filter(function (k) { return !khoiMoi[k]; }), boi: boi };
  if (!muc.khoi_con.length) { thayHet.push(muc); return; }
  if (!d.j) { co.push('Khong doc duoc du lieu cu cua ' + d.ten + ' de bo khoi ' + bi.join(', ')); return; }
  const j = JSON.parse(JSON.stringify(d.j));
  bi.forEach(function (k) { boKhoi(j, k); });
  j._thay_the = (Array.isArray(j._thay_the) ? j._thay_the : []).concat([{ khoi: bi, boi: boi, luc: luc }]);
  chiaManh(d, j).forEach(function (r) { manhMoi.push(r); });
  thayMotPhan.push(muc);
});

// Xóa dòng theo tab: thay cả file → mọi tab dữ liệu của file; thay một phần → Exact_Store (ghi lại mảnh mới), Raw_Chi_Phi_CDT nếu bỏ Mẫu 04, Raw_Phap_Ly nếu bỏ tờ trình
const xoa = { Index_Manifest: [], Exact_Store: [], Raw_Phap_Ly: [], Raw_Hop_Dong: [], Raw_Chi_Phi_CDT: [], Review_Flags: [] };
thayHet.forEach(function (m) { Object.keys(xoa).forEach(function (t) { xoa[t].push(m.ref); }); });
thayMotPhan.forEach(function (m) {
  xoa.Exact_Store.push(m.ref);
  if (m.khoi_bi_thay.indexOf('m04') >= 0) { xoa.Raw_Chi_Phi_CDT.push(m.ref); }
  if (m.khoi_bi_thay.indexOf('to_trinh') >= 0) { xoa.Raw_Phap_Ly.push(m.ref); }
});

// Chép số chuyên viên nhập ở bảng chi phí cũ sang bảng mới
const O_TRANG = [['winning_bid_or_contract_vnd', 'giá trúng thầu'], ['verified_settlement_vnd', 'giá trị thẩm tra'], ['paid_amount_vnd', 'đã thanh toán'], ['variance_reason', 'lý do chênh lệch'], ['tmdt_vnd', 'TMĐT']];
const refCuRaw = {}; xoa.Raw_Chi_Phi_CDT.forEach(function (r) { refCuRaw[r] = true; });
const refMoiRaw = {}; docMoi.forEach(function (d) { if (d.khoi.m04) { refMoiRaw[d.ref] = true; } });
const raw = $('Doc_Raw').all().map(function (i) { return i.json || {}; }).filter(function (r) { return r.row_number && String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did; });
const cu = raw.filter(function (r) { return refCuRaw[String(r.ref_id || '').trim()]; });
const moiRaw = raw.filter(function (r) { return refMoiRaw[String(r.ref_id || '').trim()]; });
const capNhat = {}, ghiChu = [];
const theoKhoa = {}, theoTen = {};
moiRaw.forEach(function (r) { (theoKhoa[khoaDong(r)] = theoKhoa[khoaDong(r)] || []).push(r); (theoTen[chuanTen(r.name)] = theoTen[chuanTen(r.name)] || []).push(r); });
const demTenCu = {}; cu.forEach(function (r) { demTenCu[chuanTen(r.name)] = (demTenCu[chuanTen(r.name)] || 0) + 1; });
// Số "nhập tay" = ô Raw khác số SW-File bóc từ chính file cũ (dòng cùng khóa trong payload Exact_Store): SW-File cũng ghi các cột này khi Mẫu 04 của
// chủ đầu tư có (TMĐT, lý do, giá trúng thầu…), số đó là của chủ đầu tư, bảng mới thay; chỉ chép số chuyên viên (hoặc WF-B, WF-R áp theo quyết định) đã sửa.
const goc = {};
docs.forEach(function (d) { if (!refCuRaw[d.ref] || !d.j || !Array.isArray(d.j.rows)) { return; } d.j.rows.forEach(function (x) { const kk = d.ref + '#' + khoaDong(x); if (!goc[kk]) { goc[kk] = x; } }); });
const giongGoc = function (r, f) {
  const g = goc[String(r.ref_id || '').trim() + '#' + khoaDong(r)]; if (!g || !has(g[f])) { return false; }
  const a = num(r[f]), b = num(g[f]);
  return a !== null && b !== null ? a === b : String(r[f]).trim() === String(g[f]).trim();
};
let soChep = 0;
cu.forEach(function (r) {
  const coSo = O_TRANG.filter(function (f) { return has(r[f[0]]) && !giongGoc(r, f[0]); });
  if (!coSo.length) { return; }
  let n = (theoKhoa[khoaDong(r)] || []).length === 1 ? theoKhoa[khoaDong(r)][0] : null;
  if (!n && (theoTen[chuanTen(r.name)] || []).length === 1 && demTenCu[chuanTen(r.name)] === 1) { n = theoTen[chuanTen(r.name)][0]; }
  const ten = (has(r.code) ? r.code + ' ' : '') + String(r.name || '').slice(0, 60);
  if (!moiRaw.length) { ghiChu.push({ ref_id: String(r.ref_id), mo_ta: 'CAP NHAT: dong "' + ten + '" cua bang chi phi cu co so nhap tay (' + coSo.map(function (f) { return f[1]; }).join(', ') + ') nhung file moi khong co bang Mau 04; chuyen vien nhap lai khi co bang moi' }); return; }
  if (!n) { ghiChu.push({ ref_id: String(r.ref_id), mo_ta: 'CAP NHAT: dong "' + ten + '" cua bang chi phi cu co so nhap tay (' + coSo.map(function (f) { return f[1] + ' ' + r[f[0]]; }).join(', ') + ') khong co dong tuong ung trong bang moi; chuyen vien xem lai' }); return; }
  const u = capNhat[n.row_number] || { row_number: n.row_number };
  const chep = [];
  coSo.forEach(function (f) { if (!has(n[f[0]]) && !has(u[f[0]])) { u[f[0]] = r[f[0]]; chep.push(f[1]); } });
  if (chep.length) { capNhat[n.row_number] = u; soChep++; }
  const a = num(r.cdt_settlement_vnd), b = num(n.cdt_settlement_vnd);
  if (chep.length && a !== b && (has(u.verified_settlement_vnd) || has(u.paid_amount_vnd))) {
    ghiChu.push({ ref_id: String(n.ref_id), mo_ta: 'CAP NHAT: dong "' + ten + '": gia tri CDT de nghi doi tu ' + (a === null ? 'trong' : a) + ' thanh ' + (b === null ? 'trong' : b) + '; da chep ' + chep.join(', ') + ' tu bang cu, chuyen vien xem lai' });
  }
});

// Trang xác nhận
const esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
const tenK = function (a) { return a.slice().sort(function (x, y) { return THU_TU.indexOf(x) - THU_TU.indexOf(y); }).map(function (k) { return TEN_KHOI[k]; }).join(', '); };
let html = '<p><b>Hồ sơ ' + esc(did) + '</b>: ' + moi.length + ' file trong Ho_So/Cap_Nhat.</p><p>File mới mang: ' + (Object.keys(khoiMoi).length ? esc(tenK(Object.keys(khoiMoi))) : 'không có tờ trình hay mẫu QTDA nào') + '.</p>';
if (thayHet.length) { html += '<p><b>Thay cả file</b> (xóa dữ liệu cũ, chuyển file sang Ho_So/_Ban_Cu):</p><ul>' + thayHet.map(function (m) { return '<li>' + esc(m.ten) + ' (' + esc(tenK(m.khoi_bi_thay)) + ') → ' + esc(m.boi.join('; ')) + '</li>'; }).join('') + '</ul>'; }
if (thayMotPhan.length) { html += '<p><b>Thay một phần</b> (file cũ giữ nguyên chỗ, chỉ bỏ phần được nộp lại):</p><ul>' + thayMotPhan.map(function (m) { return '<li>' + esc(m.ten) + ': bỏ ' + esc(tenK(m.khoi_bi_thay)) + ', giữ ' + esc(tenK(m.khoi_con)) + '</li>'; }).join('') + '</ul>'; }
if (!thayHet.length && !thayMotPhan.length) { html += '<p>Không thấy file cũ nào cùng loại: file mới chỉ được thêm vào hồ sơ.</p>'; }
if (cu.length) { html += '<p>Bảng chi phí: chép số đã nhập tay sang ' + soChep + ' dòng của bảng mới; ' + ghiChu.length + ' dòng cần xem lại (ghi ở Review_Flags, loại CAP_NHAT).</p>'; }
co.forEach(function (c) { html += '<p>⚠ ' + esc(c) + '</p>'; });
html += '<p>Đồng ý thì hệ thống thay dữ liệu, chuyển file, rồi chạy lại WF-0 (WF-0 tự gọi WF-B).</p>';

return [{ json: {
  dossier_id: did, html: html, co_thay: thayHet.length + thayMotPhan.length > 0,
  thay_het: thayHet, thay_mot_phan: thayMotPhan, xoa: xoa, manh_moi: manhMoi,
  raw_cap_nhat: Object.keys(capNhat).map(function (k) { return capNhat[k]; }),
  ghi_chu: ghiChu.concat(co.map(function (c) { return { ref_id: '', mo_ta: 'CAP NHAT: ' + c }; })),
  khoi_moi: Object.keys(khoiMoi), file_moi: moi
} }];
