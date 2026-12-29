// Chọn file .xlsx/.docx cần tải để đọc dấu hồ sơ:
// - Loại file trong Ket_Qua (xuat_folder_id), file tạm ~$, file vừa sửa (< cho_phut), file quá hạn ngay_giu.
// - KHÔNG tải file .pdf (Q3B: Chia_Viec chỉ đọc metadata .pdf từ Tim_File).
// - Trạng thái học (dang_hoc/da_hoc/cho_hoc/loi_hoc) KHÔNG chặn luồng xuất cũ (chỉ đọc khóa file từ dòng xuất/can_xem).
// - Khi trong một thư mục Hoàn chỉnh chỉ có 1 file đổi (hoặc có PDF mới chưa học), giữ đủ mọi file .xlsx/.docx ổn định
//   cùng thư mục để Chia_Viec không bị rơi mất thành phần PL/BC khi gom bộ 3; không cắt ngang giữa chừng một thư mục.
const WF = 'WF-H_Theo_Doi_Hoan_Chinh';
const cfg = $('Lap_Tim_Thu_Muc').first().json || {};
const cho = Number(cfg.cho_phut);
const choPhut = Number.isFinite(cho) ? Math.max(0, cho) : 10;
const ngayGiu = Number(cfg.ngay_giu) || 90;
const xuatId = String(cfg.xuat_folder_id || '').trim();
const hocTreoMs = (Number(cfg.hoc_treo_phut) || 60) * 60000;
const tuNgay = Date.now() - ngayGiu * 86400000;
const moc = new Date(Date.now() - choPhut * 60000).toISOString();

const daXuat = {};
const bo3Cuoi = {};
const hocTrangThai = { dang_hoc: 1, da_hoc: 1, cho_hoc: 1, loi_hoc: 1 };
$('Doc_Run_Log').all().forEach(function (i) {
  const r = i.json || {};
  if (r.workflow !== WF) return;
  const tt = String(r.trang_thai || '').trim();
  const gc = String(r.ghi_chu || '');
  const mBo3 = gc.match(/\bbo3\s+(\S+)/);
  if (mBo3) {
    bo3Cuoi[mBo3[1]] = { trang_thai: tt, thoi_diem: String(r.thoi_diem || '') };
  }
  if (hocTrangThai[tt] || r.node === 'Goi_WF_Hoc') return;
  (gc.match(/file [\w-]+@[\w:.\-]+/g) || []).forEach(function (k) { daXuat[k.slice(5)] = true; });
});

const fileDaKhoaHoc = {}, fileLanThuHoc = {};
const now = Date.now();
Object.keys(bo3Cuoi).forEach(function (key) {
  const st = bo3Cuoi[key];
  const p = key.split('|');
  const dangKhoa = st.trang_thai === 'da_hoc' || (st.trang_thai === 'dang_hoc' && (now - Date.parse(st.thoi_diem || 0)) < hocTreoMs);
  [p[1], p[2], p[3]].filter(Boolean).forEach(function (fk) {
    if (dangKhoa) fileDaKhoaHoc[fk] = true;
    else if (st.thoi_diem && (!fileLanThuHoc[fk] || st.thoi_diem > fileLanThuHoc[fk])) fileLanThuHoc[fk] = st.thoi_diem;
  });
});

const thuMucCoPdfMoi = {}, thuMucLanThu = {};
const hopLe = [];
$('Tim_File').all().map(function (i) { return i.json || {}; }).forEach(function (x) {
  if (!x.id || x.trashed === true) return;
  const ten = String(x.name || '');
  if (/^~\$/.test(ten)) return;
  const cha = Array.isArray(x.parents) ? x.parents.filter(Boolean) : [];
  if (xuatId && cha.indexOf(xuatId) >= 0) return;
  const mt = String(x.modifiedTime || '');
  if (!mt || Date.parse(mt) < tuNgay || mt > moc) return;
  const khoa = x.id + '@' + mt;
  if (fileLanThuHoc[khoa]) cha.forEach(function (p) { if (!thuMucLanThu[p] || fileLanThuHoc[khoa] > thuMucLanThu[p]) thuMucLanThu[p] = fileLanThuHoc[khoa]; });
  if (/\.pdf$/i.test(ten)) {
    if (!fileDaKhoaHoc[khoa]) cha.forEach(function (p) { thuMucCoPdfMoi[p] = true; });
    return;
  }
  if (!/\.(xlsx|docx)$/i.test(ten)) return;
  hopLe.push({
    id: x.id,
    name: ten,
    modifiedTime: mt,
    parents: cha,
    loai: /\.docx$/i.test(ten) ? 'BC' : 'PL',
    khoa: khoa,
    la_moi: !daXuat[khoa],
    can_tai: !daXuat[khoa] && !fileDaKhoaHoc[khoa],
  });
});

// Nhóm theo thư mục cha để giữ đủ thành phần PL/BC/QĐ; file không có parents giữ hành vi cũ (chỉ lấy can_tai).
const nhom = {}, thuTu = [];
const khongCha = [];
hopLe.forEach(function (f) {
  if (!f.parents.length) {
    if (f.can_tai) khongCha.push(f);
    return;
  }
  const k = f.parents[0];
  if (!nhom[k]) { nhom[k] = []; thuTu.push(k); }
  nhom[k].push(f);
});

const TOI_DA_FILE = 30;
const ra = [];
const canLay = thuTu.filter(function (k) {
  return !!thuMucCoPdfMoi[k] || nhom[k].some(function (f) { return f.can_tai; });
}).sort(function (a, b) {
  // Ưu tiên thư mục chưa thử học (thuMucLanThu rỗng) lên trước thư mục đang cho_hoc/loi_hoc để chống bỏ đói
  const la = thuMucLanThu[a] || '', lb = thuMucLanThu[b] || '';
  if (!la && lb) return -1;
  if (la && !lb) return 1;
  if (la !== lb) return la.localeCompare(lb);
  const ma = nhom[a].reduce(function (s, f) { return !s || f.modifiedTime < s ? f.modifiedTime : s; }, '');
  const mb = nhom[b].reduce(function (s, f) { return !s || f.modifiedTime < s ? f.modifiedTime : s; }, '');
  return ma.localeCompare(mb);
});

canLay.forEach(function (k) {
  const dsN = nhom[k].slice().sort(function (a, b) { return a.modifiedTime.localeCompare(b.modifiedTime); });
  if (ra.length > 0 && ra.length + dsN.length > TOI_DA_FILE) return;
  dsN.forEach(function (f) { ra.push(f); });
});

khongCha.sort(function (a, b) { return a.modifiedTime.localeCompare(b.modifiedTime); }).forEach(function (f) {
  if (ra.length < TOI_DA_FILE) ra.push(f);
});

return ra.map(function (x) { return { json: x }; });
