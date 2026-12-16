// Chọn bảng trong file Excel theo phân loại TỪNG SHEET của Gemini_Nhan_Dien_Cot (đọc nội dung, người dùng chốt 05/12/2026):
// - Mẫu 04 chung của dự án -> bảng chi phí (Ap_Ban_Do_Cot -> Raw_Chi_Phi_CDT); Mẫu 04 riêng một gói -> chỉ lưu Exact_Store + cờ (tránh cộng trùng); mẫu trống bỏ.
// - Bảng giá HĐ, phụ lục, nghiệm thu, quyết toán HĐ -> data.kl_ds (dựng bằng code theo cột Gemini chỉ ra), WF-0 Dung_Khoi_Luong đưa vào Khoi_Luong/Nghiem_Thu.
// - Sheet ẩn chỉ dùng khi không có sheet hiện cùng loại; sheet của dự án khác, rác, văn bản: chỉ ghi vào danh sách phân loại.
const mb = $('Mau_Bang').first().json;
const ctx = mb.ctx;
const j = $input.first().json || {};
const c0 = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') text = j.text;
else if (c0.content && Array.isArray(c0.content.parts)) text = c0.content.parts.map(function (p) { return p.text || ''; }).join('');
const goc = { ctx: ctx, danh_sach_mau: mb.danh_sach_mau || [], mau_qtda: mb.mau_qtda || null, usageMetadata: j.usageMetadata || null, _nhanh: j._nhanh || null };
if (mb.loi) return [{ json: Object.assign(goc, { loi: mb.loi, ma_tran: [], kl_ds: [], phan_loai_sheet: [], canh_bao: [] }) }];
let pl = null, loiAI = null;
if (j.error) loiAI = 'Gemini phan loai sheet loi: ' + String(j.error.message || j.error).slice(0, 200);
else if (!text) loiAI = 'Gemini khong tra ve phan loai sheet' + (c0.finishReason ? ' (' + c0.finishReason + ')' : '');
else { try { pl = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { loiAI = 'Khong parse duoc phan loai sheet cua Gemini'; } }
const dsAI = (pl && Array.isArray(pl.sheets)) ? pl.sheets : [];
const chuan = function (s) { return String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase(); };
const aiCua = function (ten, k) { const t = chuan(ten); return dsAI.filter(function (a) { return chuan(a.ten) === t; })[0] || null; };
const txt = function (v) { return (v === null || v === undefined || String(v).trim() === '' || String(v).trim().toLowerCase() === 'null') ? null : String(v).replace(/\s+/g, ' ').trim(); };
const tien = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s) || !/\d/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[,.]\d{1,2}\)?$/, '').replace(/[^0-9]/g, ''); if (!d) return null;
  return am ? -Number(d) : Number(d);
};
const kl = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
  let s = String(v).trim(); if (!s || /^[-–—]+$/.test(s) || !/\d/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[^0-9.,]/g, '');
  if (/,/.test(s) && /\./.test(s)) { s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); }
  else if (/,/.test(s)) { s = s.replace(',', '.'); }
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) { s = s.replace(/\./g, ''); }
  const n = Number(s); if (!isFinite(n)) return null;
  return am ? -n : n;
};
const LOAI_HOP_LE = ['mau04_chung', 'mau04_goi', 'mau_trong', 'mau_qtda_khac', 'bang_gia_hd', 'phu_luc_hd', 'nghiem_thu', 'quyet_toan_goi', 'thanh_toan_dot', 'phat_sinh', 'van_ban', 'khac_du_an', 'rac'];
const LOAI_KL = ['bang_gia_hd', 'phu_luc_hd', 'nghiem_thu', 'quyet_toan_goi', 'thanh_toan_dot', 'phat_sinh'];
const canh = [];
// ---- Phân loại từng sheet: theo Gemini; Gemini lỗi thì chỉ nhận Mẫu QTDA theo tiêu đề (code) ----
const ds = (mb.sheets || []).map(function (sh) {
  const a = aiCua(sh.ten) || {};
  let loai = LOAI_HOP_LE.indexOf(String(a.loai || '')) >= 0 ? String(a.loai) : null;
  if (!loai) loai = sh.mau === '04' ? 'mau04_chung' : (sh.mau ? (mb.danh_sach_mau.indexOf(sh.mau) >= 0 ? 'mau_qtda_khac' : 'mau_trong') : 'chua_ro');
  if (sh.bo_qua) loai = 'chua_ro';
  if (a.dung_du_an === false && loai !== 'rac') loai = 'khac_du_an';
  return { sh: sh, ten: sh.ten, an: !!sh.an, mau: sh.mau || null, loai: loai, theo_ai: !!a.loai, goi_thau: txt(a.goi_thau), so_hop_dong: txt(a.so_hop_dong), so_phu_luc: txt(a.so_phu_luc), dot: txt(a.dot), ngay: /^\d{4}-\d{2}-\d{2}$/.test(String(a.ngay || '')) ? a.ngay : null, loai_goi: txt(a.loai_goi), dong: Number.isInteger(a.dong_du_lieu_dau) ? a.dong_du_lieu_dau : null, cot: (a.cot && typeof a.cot === 'object') ? a.cot : null, ly_do: txt(a.ly_do), dung: false, ghi_chu: '' };
});
if (loiAI) canh.push({ loai: 'MANUAL', mo_ta: loiAI + ': chua phan loai duoc cac sheet theo noi dung, chi doc Mau QTDA theo tieu de. Xoa du lieu file (WF-X chi_ref_id) roi chay lai WF-0 de doc lai.' });
else { const thieu = ds.filter(function (o) { return !o.theo_ai; }).map(function (o) { return o.ten; }); if (thieu.length) canh.push({ loai: 'GHI_CHU', mo_ta: 'Gemini khong phan loai ' + thieu.length + ' sheet: ' + thieu.slice(0, 8).join(', ') }); }
const ci = function (cot, k) { return cot && Number.isInteger(cot[k]) ? cot[k] : null; };
// ---- Bảng chi phí Mẫu 04: bản đồ cột theo dòng đánh số cột nếu tiêu đề là Mẫu 04/QTDA, không thì theo Gemini ----
const banDo04 = function (o) {
  const sc = o.sh.so_cot_dong;
  if (o.mau === '04' && sc && sc.cot && sc.cot['1'] !== undefined && sc.cot['2'] !== undefined) {
    const c = sc.cot;
    return { dong_du_lieu_dau: sc.dong + 1, cot: { code: c['1'], name: c['2'], tmdt_vnd: c['3'], approved_budget_vnd: c['4'] !== undefined ? c['4'] : c['3'], cdt_settlement_vnd: c['5'], variance_reason: c['6'], winning_bid_or_contract_vnd: null, verified_settlement_vnd: null, paid_amount_vnd: null } };
  }
  if (!o.cot || ci(o.cot, 'name') === null || ci(o.cot, 'cdt_settlement_vnd') === null) return null;
  const cot = {}; ['code', 'name', 'tmdt_vnd', 'approved_budget_vnd', 'winning_bid_or_contract_vnd', 'cdt_settlement_vnd', 'verified_settlement_vnd', 'paid_amount_vnd', 'variance_reason'].forEach(function (k) { cot[k] = ci(o.cot, k); });
  return { dong_du_lieu_dau: o.dong !== null ? o.dong : (o.sh.so_cot_dong ? o.sh.so_cot_dong.dong + 1 : 0), cot: cot };
};
// số dòng có số tiền khác 0 ở các cột tiền: mẫu không có số liệu là mẫu trống
const soDongCoSo = function (o, bd) {
  let n = 0; const mt = o.sh.ma_tran;
  for (let i = bd.dong_du_lieu_dau; i < mt.length; i++) {
    const r = mt[i] || [];
    if (['tmdt_vnd', 'approved_budget_vnd', 'cdt_settlement_vnd'].some(function (k) { const c = bd.cot[k]; const v = Number.isInteger(c) ? tien(r[c]) : null; return v !== null && v !== 0; })) n++;
  }
  return n;
};
const m04 = [];
ds.forEach(function (o) {
  if (o.loai !== 'mau04_chung' && o.loai !== 'mau04_goi') return;
  const bd = banDo04(o);
  if (!bd) { o.ghi_chu = 'khong xac dinh duoc cot chi phi'; canh.push({ loai: 'MANUAL', mo_ta: 'Sheet ' + o.ten + ' (' + o.loai + '): khong xac dinh duoc cot noi dung/de nghi quyet toan, can xem tay' }); return; }
  const n = soDongCoSo(o, bd);
  if (!n) { o.loai = 'mau_trong'; o.ghi_chu = 'mau 04 khong co so lieu'; return; }
  o.bd = bd; o.so_dong_so = n; m04.push(o);
});
const xep = function (a, b) { return (a.an ? 1 : 0) - (b.an ? 1 : 0) || b.so_dong_so - a.so_dong_so; };
const chung = m04.filter(function (o) { return o.loai === 'mau04_chung'; }).sort(xep);
const rieng = m04.filter(function (o) { return o.loai === 'mau04_goi'; }).sort(xep);
let chon = null, chiPhiGoi = false;
if (chung.length) { chon = chung[0]; chon.dung = true; chung.slice(1).forEach(function (o) { o.ghi_chu = 'khong dung: da co Mau 04 chung ' + chon.ten; }); if (chung.length > 1) canh.push({ loai: 'GHI_CHU', mo_ta: 'File co ' + chung.length + ' bang Mau 04 chung (' + chung.map(function (o) { return o.ten; }).join(', ') + '): dung ' + chon.ten }); }
else if (rieng.length) { chon = rieng[0]; chon.dung = true; chiPhiGoi = true; }
const mau04Goi = rieng.map(function (o) { return { ten_sheet: o.ten, goi_thau: o.goi_thau, so_hop_dong: o.so_hop_dong, so_dong_co_so: o.so_dong_so }; });
if (rieng.length) canh.push({ loai: 'MAU04_RIENG_GOI', mo_ta: 'Mau 04 lap rieng theo goi (' + rieng.map(function (o) { return o.ten + (o.goi_thau ? ': ' + o.goi_thau : ''); }).join('; ') + '): chi luu Exact_Store, KHONG dua vao Raw_Chi_Phi_CDT de tranh cong trung voi Mau 04 chung. Neu ho so khong co Mau 04 chung cho ca du an thi can tong hop tay.' });
// ---- Bảng khối lượng: dựng dòng theo cột Gemini chỉ ra (cùng dạng data.kl của Gop_KL) ----
const TONG = /^(tổng|cộng|thuế|vat\b|giá trị (sau|trước|đề nghị|quyết toán)|làm tròn|bằng (số|chữ))/i;
const KY = /^(người lập|đại diện|chủ đầu tư|nhà thầu|tư vấn giám sát|bên [ab]\b|ghi chú|khánh hòa|ngày\s+\d*\s*tháng)/i;
const bangKL = function (o) {
  const c = o.cot; if (!c) return null;
  const cTen = ci(c, 'ten'); if (cTen === null) return null;
  const K = ['kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke'];
  if (!K.some(function (k) { return ci(c, k) !== null; })) return null;
  const mt = o.sh.ma_tran;
  const bat = o.dong !== null ? o.dong : (o.sh.so_cot_dong ? o.sh.so_cot_dong.dong + 1 : 0);
  const g = function (r, k) { const x = ci(c, k); return x === null ? null : r[x]; };
  const rows = []; let nhom = '', tong = null;
  for (let i = bat; i < mt.length; i++) {
    const r = mt[i] || [];
    const ten = txt(g(r, 'ten')), stt = txt(g(r, 'stt'));
    const v = { kl: kl(g(r, 'kl')), dg: tien(g(r, 'don_gia')), tt: tien(g(r, 'thanh_tien')), tr: kl(g(r, 'kl_truoc')), kn: kl(g(r, 'kl_ky_nay')), lk: kl(g(r, 'kl_luy_ke')), tlk: tien(g(r, 'tt_luy_ke')) };
    const coSo = Object.keys(v).some(function (k) { return v[k] !== null && v[k] !== 0; });
    if (!ten && !coSo) continue;
    if (ten && KY.test(ten) && !coSo) { if (rows.length) break; continue; }
    if (!ten) continue;
    let loai;
    if (TONG.test(ten) || (stt && TONG.test(stt))) { if (!coSo) continue; loai = 'tong'; if (tong === null) tong = o.loai === 'quyet_toan_goi' || o.loai === 'nghiem_thu' ? (v.tlk !== null ? v.tlk : v.tt) : (v.tt !== null ? v.tt : v.tlk); }
    else if (!coSo || (v.kl === null && v.dg === null && v.lk === null && v.kn === null)) { loai = 'nhom'; nhom = ten; }
    else loai = (o.loai_goi === 'thiet_bi' || /thiết bị/i.test(nhom)) && o.loai_goi !== 'xay_dung' ? 'tb' : 'xl';
    rows.push([stt, txt(g(r, 'ma_hieu')), ten, txt(g(r, 'don_vi')), v.kl, v.dg, v.tt, v.tr, v.kn, v.lk, v.tlk, null, loai, loai === 'nhom' ? null : (nhom || null)]);
  }
  if (!rows.some(function (r) { return r[12] === 'xl' || r[12] === 'tb'; })) return null;
  const klLoai = { bang_gia_hd: 'hop_dong', phu_luc_hd: 'phu_luc_hop_dong', nghiem_thu: 'nghiem_thu', quyet_toan_goi: 'nghiem_thu', thanh_toan_dot: 'nghiem_thu', phat_sinh: 'phat_sinh' }[o.loai];
  const loaiGoi = ['xay_dung', 'thiet_bi', 'xay_dung_thiet_bi'].indexOf(o.loai_goi) >= 0 ? o.loai_goi : 'chua_ro';
  const kq = { loai: klLoai, loai_goi: loaiGoi, nguon: 'excel', ten_sheet: o.ten, loai_sheet: o.loai, so_hop_dong: o.so_hop_dong, so_phu_luc: o.so_phu_luc, dot: o.loai === 'quyet_toan_goi' ? 'quyết toán' : o.dot, ngay: o.ngay, tu_ngay: null, den_ngay: null, goi_thau: o.goi_thau, trang_bang: 'sheet ' + o.ten, tong_bang_vnd: tong, tong_sau_thue_vnd: null, cat: false, cot: ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'], rows: rows };
  return kq;
};
const klO = ds.filter(function (o) { return LOAI_KL.indexOf(o.loai) >= 0; });
klO.forEach(function (o) { o.kl = bangKL(o); if (!o.kl) o.ghi_chu = 'khong dung duoc bang khoi luong (thieu cot ten/khoi luong hoac khong co dong so lieu)'; });
const coHien = function (loai) { return klO.some(function (o) { return o.kl && !o.an && o.loai === loai; }); };
const tomTatKL = function (o) { return o.kl.rows.length + ' dong' + (o.kl.tong_bang_vnd !== null ? ', tong ' + o.kl.tong_bang_vnd : ''); };
// trùng nội dung (cùng loại, cùng số dòng, cùng tổng): giữ một
const daCo = {};
klO.forEach(function (o) {
  if (!o.kl) return;
  if (o.an && coHien(o.loai)) { o.ghi_chu = 'sheet an, da co sheet hien cung loai'; return; }
  const khoa = o.loai + '|' + o.kl.rows.length + '|' + o.kl.tong_bang_vnd;
  if (daCo[khoa]) { o.ghi_chu = 'trung noi dung voi sheet ' + daCo[khoa]; return; }
  daCo[khoa] = o.ten;
  if (o.loai === 'phat_sinh') { o.ghi_chu = 'bang phat sinh: khong dua vao Khoi_Luong (da nam trong phu luc/quyet toan)'; return; }
  o.dung = true;
});
// Khối lượng nghiệm thu: ưu tiên bảng quyết toán HĐ (03.c/QT), rồi biên bản nghiệm thu; bảng thanh toán từng đợt chỉ dùng khi không có hai loại trên
const coQT = klO.some(function (o) { return o.dung && o.loai === 'quyet_toan_goi'; });
const coNT = klO.some(function (o) { return o.dung && o.loai === 'nghiem_thu'; });
klO.forEach(function (o) {
  if (!o.dung) return;
  if (o.loai === 'nghiem_thu' && coQT) { o.dung = false; o.ghi_chu = 'da co bang quyet toan hop dong (03.c/QT): dung bang do lam khoi luong nghiem thu'; }
  if (o.loai === 'thanh_toan_dot' && (coQT || coNT)) { o.dung = false; o.ghi_chu = 'bang thanh toan tung dot: da co bang nghiem thu/quyet toan'; }
});
const klDs = klO.filter(function (o) { return o.dung; }).map(function (o) { return o.kl; });
// đối chiếu cộng các dòng với dòng tổng của bảng (chỉ cảnh báo, không sửa số; lệch do làm tròn từng dòng bỏ qua).
// Bảng nghiệm thu/quyết toán có mục phát sinh tăng, giảm ghi số dương nên chỉ ghi chú.
klO.filter(function (o) { return o.dung && o.kl.tong_bang_vnd !== null; }).forEach(function (o) {
  const laNT = o.kl.loai === 'nghiem_thu';
  let s = 0; o.kl.rows.forEach(function (r) { if (r[12] === 'xl' || r[12] === 'tb') s += (laNT ? r[10] : r[6]) || 0; });
  const lech = s - o.kl.tong_bang_vnd;
  if (Math.abs(lech) > Math.max(1000, o.kl.rows.length)) canh.push({ loai: laNT ? 'GHI_CHU' : 'SUM_MISMATCH', mo_ta: 'Bang khoi luong sheet ' + o.ten + ': cong ' + (laNT ? 'gia tri luy ke/quyet toan' : 'thanh tien') + ' cac dong ' + s + ' khac dong tong ' + o.kl.tong_bang_vnd + ', lech ' + lech + (laNT ? ' (bang co muc phat sinh tang/giam: kiem tra tay neu can)' : '') });
});
// ---- Danh sách phân loại (lưu Exact_Store, hiện trong Run_Log) ----
const phanLoai = ds.map(function (o) { return { ten: o.ten, an: o.an, loai: o.loai, dung: o.dung, goi_thau: o.goi_thau, so_hop_dong: o.so_hop_dong, so_phu_luc: o.so_phu_luc, dot: o.dot, ngay: o.ngay, so_dong: o.sh.ma_tran.length, bang: o.kl ? tomTatKL(o) : null, ly_do: o.ly_do, ghi_chu: o.ghi_chu || null }; });
const khacDA = ds.filter(function (o) { return o.loai === 'khac_du_an'; }).map(function (o) { return o.ten; });
if (khacDA.length) canh.push({ loai: 'GHI_CHU', mo_ta: 'Bo qua ' + khacDA.length + ' sheet cua du an/cong trinh khac: ' + khacDA.slice(0, 8).join(', ') });
const ra = Object.assign(goc, { loi: null, du_an: pl ? txt(pl.du_an) : null, kl_ds: klDs, phan_loai_sheet: phanLoai, mau04_goi: mau04Goi, chi_phi_goi: chiPhiGoi, canh_bao: canh });
if (!chon) {
  // không có bảng chi phí: Ap_Ban_Do_Cot giữ Mẫu QTDA (nếu có), Gan_KL_Excel gắn bảng khối lượng
  ra.loi = (loiAI && !klDs.length && !mb.mau_qtda) ? loiAI : 'KHONG_CO_BANG_CHI_PHI';
  ra.ma_tran = []; ra.so_dong = 0; ra.ban_do_co_dinh = null;
  return [{ json: ra }];
}
ra.ten_sheet = chon.ten;
ra.ma_tran = chon.sh.ma_tran;
ra.so_dong = chon.sh.ma_tran.length;
ra.ban_do_co_dinh = Object.assign({ ten_mau: chon.mau === '04' ? '04/QTDA' : (chiPhiGoi ? 'bang chi phi rieng goi' : 'bang chi phi (theo Gemini)') }, chon.bd);
return [{ json: ra }];
