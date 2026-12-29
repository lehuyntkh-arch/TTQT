// Chuan_Hoa_De_Xuat (WF-Hoc_Tu_Dong B4): đối chiếu đầu ra AI với docs/quy_tac_goc.json, lọc Tu_Choi_Quy_Tac theo dấu vân tay
// dùng chung với B6, che nhạy cảm lần cuối, sinh de_xuat_id tất định (appendOrUpdate chống trùng khi thử lại sau lỗi ghi 1 phần)
// và xuất đúng 15 cột Hợp đồng 4 cho tab De_Xuat_Quy_Tac (Q2B: 1 bộ cũng trình ngay).
const crypto = require('crypto');
const inp = $input.first().json || {};
const ctx = $('Chot_Quyen_Hoc').first().json || {};
const did = ctx.dossier_id || inp.dossier_id || '';
const bo3Key = ctx.bo3_key || inp.bo3_key || '';
const ngayTao = new Date().toISOString().slice(0, 10);

const gon = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
const cheNhayCam = function (s) {
  return String(s == null ? '' : s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}|eyJ[0-9A-Za-z_-]+\.[0-9A-Za-z_-]+\.[0-9A-Za-z_-]+/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}\b/g, '[SO_TIEN]')
    .replace(/\b\d{7,}\b/g, '[SO_LON]');
};
const chuanHoaMau = function (s) {
  return cheNhayCam(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
};
// Công thức dấu vân tay dùng chung với B6 (quyet_de_xuat khi từ chối sẽ tính y hệt hàm này)
const taoDauVanTay = function (nhom, maCu, quyTacMoi) {
  const goc = [gon(nhom).toLowerCase(), gon(maCu).toUpperCase(), chuanHoaMau(quyTacMoi)].join('|');
  return crypto.createHash('sha256').update(goc).digest('hex').slice(0, 16);
};

// Nạp danh mục NT/QT để xác thực mã
const qtMap = new Map(), ntSet = new Set();
let qtg = null;
try {
  if (inp.quy_tac_goc && typeof inp.quy_tac_goc === 'object') qtg = inp.quy_tac_goc;
  else if (typeof inp.quy_tac_goc_json === 'string' && inp.quy_tac_goc_json) qtg = JSON.parse(inp.quy_tac_goc_json);
} catch (e) { }
if (qtg) {
  (qtg.nguyen_tac_bat_bien || []).forEach(function (x) { if (x && x.ma) ntSet.add(String(x.ma).toUpperCase()); });
  (qtg.quy_tac_nghiep_vu || []).forEach(function (x) { if (x && x.ma) qtMap.set(String(x.ma).toUpperCase(), x); });
}

// Đọc Tu_Choi_Quy_Tac (6 cột Hợp đồng 4)
const tuChoi = new Set();
try {
  $('Doc_Tu_Choi').all().forEach(function (i) {
    const k = gon((i.json || {}).dau_van_tay);
    if (k) tuChoi.add(k);
  });
} catch (e) { }

// Đọc các đề xuất hiện có trên De_Xuat_Quy_Tac để chống trùng khi retry hoặc gộp cùng dấu vân tay đang cho_duyet
const daCoId = new Map();
const choDuyetTheoDvt = new Map();
try {
  $('Doc_De_Xuat').all().forEach(function (i) {
    const r = i.json || {};
    if (r.de_xuat_id) daCoId.set(String(r.de_xuat_id), r);
    if (String(r.trang_thai || '') === 'cho_duyet') {
      let dvt = '';
      try { dvt = JSON.parse(String(r.tom_tat_bang_chung || '{}')).dau_van_tay || ''; } catch (e2) { }
      if (!dvt) dvt = taoDauVanTay(r.nhom_de_xuat, r.ma_quy_tac_cu, r.quy_tac_moi);
      if (dvt && !choDuyetTheoDvt.has(dvt)) choDuyetTheoDvt.set(dvt, r);
    }
  });
} catch (e) { }

// Parse mảng JSON đề xuất từ phản hồi AI
let raw = String(inp.ai_raw_text || '').trim();
raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
const mArr = raw.match(/\[[\s\S]*\]/);
let ds = [];
try { ds = JSON.parse(mArr ? mArr[0] : raw); } catch (e) { ds = []; }
if (!Array.isArray(ds)) ds = [];

const ra = [], thayDvt = new Set();
ds.forEach(function (item) {
  if (!item || typeof item !== 'object') return;
  const nhom = gon(item.nhom_de_xuat) === 'loi_thuc_thi' ? 'loi_thuc_thi' : 'quy_tac';
  const maCuRaw = gon(item.ma_quy_tac_cu).toUpperCase();
  const maCu = (!qtMap.size || qtMap.has(maCuRaw)) && /^QT-\d{2,}$/.test(maCuRaw) ? maCuRaw : '';
  const quyTacMoi = cheNhayCam(gon(item.quy_tac_moi)).slice(0, 1000);
  if (!quyTacMoi) return;
  const dvt = taoDauVanTay(nhom, maCu, quyTacMoi);
  if (tuChoi.has(dvt) || thayDvt.has(dvt)) return;
  thayDvt.add(dvt);

  const qtGoc = maCu && qtMap.get(maCu);
  const quyTacCu = qtGoc
    ? ('(' + maCu + ') ' + cheNhayCam(qtGoc.noi_dung).slice(0, 400))
    : (cheNhayCam(gon(item.quy_tac_cu)).slice(0, 400) || (maCu ? maCu : 'Chưa có quy tắc'));

  let loaiDX = 'Cập nhật mới';
  if (nhom === 'loi_thuc_thi') loaiDX = 'Khắc phục đúng quy tắc cũ';
  else if (maCu) loaiDX = 'Thay thế';

  const chamRaw = gon(item.cham_nguyen_tac).toUpperCase();
  const chamNT = /^NT-\d{2}$/.test(chamRaw) && (!ntSet.size || ntSet.has(chamRaw)) ? chamRaw : '';

  // Chống trùng khi thử lại sau lỗi ghi 1 phần & gộp cùng dấu vân tay đang cho_duyet từ hồ sơ khác
  const idTatDinh = 'DX-' + crypto.createHash('sha256').update(bo3Key + '|' + dvt).digest('hex').slice(0, 12).toUpperCase();
  const dongGop = daCoId.get(idTatDinh) || choDuyetTheoDvt.get(dvt) || null;

  let deXuatId = idTatDinh;
  let dsHoSo = [did].filter(Boolean);
  if (dongGop) {
    deXuatId = String(dongGop.de_xuat_id || idTatDinh);
    const cuHS = String(dongGop.danh_sach_ho_so || '').split(',').map(gon).filter(Boolean);
    dsHoSo = cuHS.slice();
    if (did && dsHoSo.indexOf(did) < 0) dsHoSo.push(did);
  }

  const bangChung = JSON.stringify({
    dau_van_tay: dvt,
    tom_tat: cheNhayCam(gon(item.tom_tat_bang_chung)).slice(0, 400),
    qd_pdf_chi_tin_hieu: !!inp.qd_pdf_tin_hieu,
  });

  ra.push({
    json: {
      de_xuat_id: deXuatId,
      ngay_tao: dongGop && dongGop.ngay_tao ? String(dongGop.ngay_tao) : ngayTao,
      bo3_key: bo3Key,
      nhom_de_xuat: nhom,
      ma_quy_tac_cu: maCu,
      quy_tac_cu: quyTacCu,
      quy_tac_moi: quyTacMoi,
      loai_de_xuat: loaiDX,
      cham_nguyen_tac: chamNT,
      so_ho_so: dsHoSo.length || 1,
      danh_sach_ho_so: dsHoSo.join(', '),
      tom_tat_bang_chung: bangChung,
      trang_thai: 'cho_duyet',
      nguoi_quyet: '',
      ghi_chu_quyet: '',
    },
  });
});

return ra;
