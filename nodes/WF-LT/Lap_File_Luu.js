// File đối chiếu lưu trữ (.xlsx, mở được bằng Google Sheets) của một hồ sơ, 5 sheet (thêm Truy_Vet):
// Thong_Tin (mã hồ sơ, tên dự án, file đã lưu, số chỗ khác theo loại), Doi_Chieu (node Doi_Chieu: bản hệ thống tạo so bản chuyên viên chốt),
// Loi_Gap (lỗi gặp khi chạy workflow cho hồ sơ: Loi_Van_Hanh, Run_Log trạng thái lỗi, Review_Flags trừ ghi chú/cập nhật/TTC, Xuat_Tu_Dong lỗi),
// Phat_Hien (Findings có ý kiến chuyên viên hoặc bị Bỏ qua: phát hiện, trạng thái, ý kiến cuối). Không gửi AI, không tính số tiền.
const XLSX = require('xlsx');
const k = $('Kiem_Xac_Nhan').first().json, did = k.dossier_id;
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
const tat = function (n) { try { return $(n).all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.dossier_id) === did; }); } catch (e) { return []; } };
const O = function (s) { s = T(s); return s.length > 30000 ? s.slice(0, 30000) + '…' : s; };
// Tên dự án: giá trị ten_du_an ở Thong_Tin_Du_An (ghép mảnh key__2… nếu có); không có thì dùng mã hồ sơ
const ttda = tat('Doc_TTDA_Tho'), G = function (key) {
  const r = ttda.filter(function (x) { return T(x.key) === key; })[0]; if (!r) return '';
  const m = ttda.filter(function (x) { return new RegExp('^' + key + '__\\d+$').test(T(x.key)); }).sort(function (a, b) { return +T(a.key).split('__')[1] - +T(b.key).split('__')[1]; });
  return [r, ...m].map(x => String(x.value ?? '')).join('').trim();
};
const tenDA = G('ten_du_an').replace(/\s+/g, ' ');
const tenThuMuc = (tenDA || did).replace(/[\\/:*?"<>|\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150).replace(/[. ]+$/, '') || did;
const dc = $('Doi_Chieu').all().map(function (i) { return i.json || {}; });
const files = $('Chon_Ban_Chot').all().map(function (i) { return i.json || {}; });
const TEN = { PL: 'Phụ lục', BC: 'Báo cáo', QD: 'Quyết định' };
const dem = {}; dc.forEach(function (r) { const kk = T(r.loai) + '|' + T(r.kieu); dem[kk] = (dem[kk] || 0) + 1; });
const now = new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19);
const tt = [['Mục', 'Giá trị'], ['Mã hồ sơ', did], ['Tên dự án', tenDA || '[CẦN BỔ SUNG: ten_du_an]'], ['Chủ đầu tư', G('chu_dau_tu')], ['Ngày lưu trữ', now]];
['PL', 'BC', 'QD'].forEach(function (l) {
  files.filter(function (f) { return f.loai === l; }).forEach(function (f) { tt.push([TEN[l] + (f.vai === 'he_thong' ? ' (hệ thống tạo)' : ' (chuyên viên chốt)'), T(f.ten) + (f.ghi_chu ? ' (' + f.ghi_chu + ')' : '')]); });
  const ds = Object.keys(dem).filter(function (x) { return x.split('|')[0] === l; }).map(function (x) { return x.split('|')[1] + ' ' + dem[x]; });
  tt.push([TEN[l] + ': số chỗ khác', ds.join(', ')]);
});
const dcA = [['Loại', 'File hệ thống tạo', 'File chuyên viên chốt', 'Vị trí', 'Bản hệ thống', 'Bản chuyên viên', 'Kiểu', 'Ghi chú', 'Nguồn sai', 'Bản gốc trước AI sửa']].concat(dc.map(function (r) {
  return [TEN[r.loai] || T(r.loai), T(r.file_he_thong), T(r.file_hoan_chinh), T(r.vi_tri), O(r.ban_he_thong), O(r.ban_chuyen_vien), T(r.kieu), T(r.ghi_chu), T(r.nguon_sai), O(r.ban_goc_wfc)];
}));
const lg = [['Nguồn', 'Thời điểm', 'Workflow', 'Node / loại cờ', 'Trạng thái', 'Mức độ', 'Nội dung', 'Số lần']];
tat('Doc_Loi_Van_Hanh').forEach(function (r) { lg.push(['Loi_Van_Hanh (' + T(r.nguon) + ')', T(r.lan_cuoi) || T(r.lan_dau), T(r.workflow), T(r.node), T(r.trang_thai), T(r.muc_do), O(T(r.thong_diep) || T(r.mau)), T(r.so_lan)]); });
tat('Doc_Run_Log').forEach(function (r) { if (/^(loi|co_loi|can_xem|loi_\w+)$/.test(T(r.trang_thai))) lg.push(['Run_Log', T(r.thoi_diem), T(r.workflow), T(r.node), T(r.trang_thai), '', O(r.ghi_chu), '']); });
tat('Doc_Review_Flags').forEach(function (r) { const lc = T(r.loai_co); if (lc && !/^(GHI_CHU|CAP_NHAT|TTC)$/.test(lc)) lg.push(['Review_Flags', '', '', lc, T(r.trang_thai), T(r.muc_do), O(r.mo_ta), '']); });
tat('Doc_Xuat_Tu_Dong').forEach(function (r) { if (T(r.trang_thai) === 'loi') lg.push(['Xuat_Tu_Dong', T(r.luc_xong) || T(r.luc_goi), 'WF-C1_Xuat_Phu_Luc', '', 'loi', '', O(r.ghi_chu), '']); });
const ph = [['Quy tắc', 'Mức độ', 'Phát hiện', 'Trạng thái', 'Ý kiến chuyên viên', 'Số tiền', 'AI rà soát']];
tat('Doc_Findings').forEach(function (r) { if (T(r.y_kien_cv) || T(r.status) === 'Bỏ qua') ph.push([T(r.rule_id), T(r.severity), O(r.message), T(r.status), O(r.y_kien_cv), T(r.amount_vnd), O(r.ai_ra_soat)]); });
const ngay = ['PL', 'BC', 'QD'].map(l => {
  const f = files.find(x => x.loai === l && x.vai === 'he_thong');
  const m = /_(\d{8}-\d{4})/.exec(T(f?.ten));
  return m ? l + ':' + m[1] : '';
}).filter(Boolean).join('; ');
const nhom = G('nhom_du_an'), quyen = G('tham_quyen');
const tongSoO = dc.reduce((s, r) => s + (+r._tong_so_o_so || 0), 0);
// B5: đồng bộ bo3_key và trạng thái tự học WF-Hoc_Tu_Dong từ Run_Log
const hcByLoai = {};
files.filter(function (f) { return f.vai === 'hoan_chinh'; }).forEach(function (f) { hcByLoai[f.loai] = f; });
const bo3Key = (hcByLoai.PL && hcByLoai.BC && hcByLoai.QD)
  ? [did, T(hcByLoai.PL.id) + '@' + T(hcByLoai.PL.modifiedTime), T(hcByLoai.BC.id) + '@' + T(hcByLoai.BC.modifiedTime), T(hcByLoai.QD.id) + '@' + T(hcByLoai.QD.modifiedTime)].join('|')
  : '';
const logsHoc = tat('Doc_Run_Log').filter(function (r) {
  const wf = T(r.workflow);
  return (wf === 'WF-Hoc_Tu_Dong' || wf === 'WF-H_Theo_Doi_Hoan_Chinh') && T(r.ghi_chu).indexOf('bo3 ') >= 0;
}).sort(function (a, b) {
  return (Date.parse(T(b.thoi_diem)) || 0) - (Date.parse(T(a.thoi_diem)) || 0);
});
const layBo3TuLog = function (r) {
  const m = /\bbo3\s+(\S+)/.exec(T(r.ghi_chu));
  return m ? m[1] : '';
};
let trangThaiHoc = 'chua_hoc', taiSuDungHoc = false, ngayHocTuDong = '', bo3DaHocTruoc = '';
if (bo3Key) {
  const logKhop = logsHoc.filter(function (r) { return layBo3TuLog(r) === bo3Key; });
  const daHocKhop = logKhop.find(function (r) { return T(r.trang_thai).toLowerCase() === 'da_hoc'; });
  if (daHocKhop) {
    trangThaiHoc = 'da_hoc_khop_phien_ban';
    taiSuDungHoc = true;
    ngayHocTuDong = T(daHocKhop.thoi_diem);
  } else if (logKhop.length) {
    const stMoi = T(logKhop[0].trang_thai).toLowerCase();
    if (stMoi === 'dang_hoc') trangThaiHoc = 'dang_hoc';
    else if (stMoi === 'loi_hoc' || stMoi === 'loi') trangThaiHoc = 'loi_hoc';
    else if (stMoi === 'cho_hoc' || stMoi === 'cho_ghi_de_xuat') trangThaiHoc = 'cho_hoc';
    else trangThaiHoc = stMoi || 'chua_hoc';
  } else {
    const daHocKhac = logsHoc.find(function (r) { return T(r.trang_thai).toLowerCase() === 'da_hoc' && layBo3TuLog(r) !== bo3Key; });
    if (daHocKhac) {
      trangThaiHoc = 'khac_phien_ban';
      bo3DaHocTruoc = layBo3TuLog(daHocKhac);
    }
  }
}
tt.push(['Ngày xuất hệ thống (PL/BC/QD)', ngay], ['Nhóm dự án', nhom], ['Thẩm quyền', quyen],
  ['Khóa bộ 3 (bo3_key)', bo3Key], ['Trạng thái tự học (B4/B5)', trangThaiHoc],
  ['Số chỗ SW-KT sửa lố', dc.filter(r => r.nguon_sai === 'sw_kt_sua_lo').length],
  ['Số chỗ điền chỗ trống', dc.filter(r => r.nguon_sai === 'dien_cho_trong').length]);
if (tongSoO > 0) tt.push(['Tổng số ô/đoạn có số', tongSoO]);
const tv = [['Phần', 'Khóa', 'Giá trị'], ['META', 'ma_ho_so', did], ['META', 'ngay_luu', now],
  ['META', 'ngay_xuat_ht', ngay], ['META', 'nhom_du_an', nhom], ['META', 'tham_quyen', quyen],
  ['META', 'bo3_key', bo3Key], ['META', 'trang_thai_hoc', trangThaiHoc], ['META', 'tai_su_dung_hoc', taiSuDungHoc ? 'true' : 'false']];
if (bo3DaHocTruoc) tv.push(['META', 'bo3_key_da_hoc_truoc', bo3DaHocTruoc]);
if (tongSoO > 0) tv.push(['META', 'tong_so_o_so', String(tongSoO)]);
for (const r of dc) for (const d of r._ai_sua || []) {
  const { ket_qua, cu, moi, ly_do } = d;
  tv.push(['AI_SUA', r.loai + '|' + d.ma + '|v' + d.vong, JSON.stringify({ ket_qua, cu, moi, ly_do })]);
}
for (const r of tat('Doc_Locked_Numbers')) {
  tv.push(['LOCKED', T(r.key), O([T(r.value ?? r.value_vnd), T(r.source ?? r.source_refs)].filter(Boolean).join(' | '))]);
}
for (const r of tat('Doc_Raw_Chi_Phi_CDT').slice(0, 300)) {
  const key = T(r.row_key) || T(r.item_code ?? r.code) + '|' + T(r.name);
  tv.push(['RAW_CP', key, JSON.stringify({
    dt: r.dt ?? r.approved_budget_vnd ?? '', gt: r.gt ?? r.winning_bid_or_contract_vnd ?? '',
    gt_ht: r.gt_ht ?? r.gia_trung_thau_he_thong ?? '', cdt: r.cdt ?? r.cdt_settlement_vnd ?? '',
    tt: r.tt ?? r.verified_settlement_vnd ?? '', da_tt: r.da_tt ?? r.paid_amount_vnd ?? '',
    nguon_dt: r.nguon_dt ?? r.du_toan_nguon ?? ''
  })]);
}
const pb = G('phan_bo_json');
for (let i = 0, n = 1; i < pb.length; n++) {
  let end = Math.min(i + 30000, pb.length);
  if (end < pb.length && /[\uD800-\uDBFF]/.test(pb[end - 1])) end--;
  tv.push(['PHAN_BO', 'phan_bo__' + n, pb.slice(i, end)]);
  i = end;
}
const wb = XLSX.utils.book_new();
[['Thong_Tin', tt], ['Doi_Chieu', dcA], ['Loi_Gap', lg], ['Phat_Hien', ph], ['Truy_Vet', tv]].forEach(function (s) {
  const ws = XLSX.utils.aoa_to_sheet(s[1]);
  ws['!cols'] = s[1][0].map(function (h, c) { return { wch: Math.min(60, Math.max(10, ...s[1].slice(0, 200).map(function (r) { return T(r[c]).length; }))) }; });
  XLSX.utils.book_append_sheet(wb, ws, s[0]);
});
const ten = 'DoiChieu_' + did + '.xlsx';
const bin = await this.helpers.prepareBinaryData(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), ten, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
return [{ json: { dossier_id: did, ten_du_an: tenDA, ten_thu_muc: tenThuMuc, ten_file: ten, ngay_xuat_ht: ngay, bo3_key: bo3Key, trang_thai_hoc: trangThaiHoc, tai_su_dung_hoc: taiSuDungHoc, ngay_hoc_tu_dong: ngayHocTuDong, bo3_key_da_hoc_truoc: bo3DaHocTruoc, so_doi_chieu: dc.length, so_loi_gap: lg.length - 1, so_phat_hien: ph.length - 1 }, binary: { data: bin } }];