// SW-NT (người dùng chốt 07/12/2026): tìm BIÊN BẢN NGHIỆM THU KHỐI LƯỢNG HOÀN THÀNH trong bộ hồ sơ (kể cả file scan rất lớn), chọn biên bản cuối của từng hợp đồng,
// chỉ bóc bảng của biên bản đó vào Nghiem_Thu; đọc lại theo cửa sổ trang các bảng khối lượng hợp đồng/phụ lục bị cắt (KL_CAT).
// Lập kế hoạch: chọn file ứng viên theo tên, bỏ file đã tìm ở lần chạy trước (Exact_Store TB-), chia mỗi file thành cửa sổ byte để tách ảnh trang.
const vao = $('Nhan_Yeu_Cau').first().json || {};
const did = String(vao.dossier_id || '').trim();
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[i.json.key] = i.json.value; });
const BUOC = 8 * 1048576, THUA = 6 * 1048576;
const khongDau = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); };
let files = vao.files;
if (typeof files === 'string') { try { files = JSON.parse(files); } catch (e) { files = []; } }
files = Array.isArray(files) ? files : [];
// <manh-sach>
// Mảnh Exact_Store của một file: lần ghi thử lại (WF-U Ghi_Exact_Store) có thể ghi một mảnh hai lần; chỉ giữ lượt ghi cuối (checksum của dòng cuối), mỗi chunk_no một dòng, xếp theo chunk_no (20/12/2026)
const manhSach = function (a) {
  const ck = String(a[a.length - 1].checksum === undefined ? '' : a[a.length - 1].checksum), giu = {};
  a.forEach(function (x) { if (String(x.checksum === undefined ? '' : x.checksum) === ck) giu[Number(x.chunk_no)] = x; });
  return Object.keys(giu).map(function (k) { return giu[k]; }).sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
};
// </manh-sach>
// Exact_Store của hồ sơ: ghép mảnh theo ref_id
const nhom = {};
$('Doc_Exact').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id || '') !== did || !r.ref_id) return; (nhom[r.ref_id] = nhom[r.ref_id] || []).push(r); });
const doc = {};
Object.keys(nhom).forEach(function (ref) {
  const a = manhSach(nhom[ref]);
  try { doc[ref] = { d: JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')), src: a[0].source_file, kieu: a[0].store_type }; } catch (e) { }
});
const tim = {}, daBoc = {}, daKC = {};
Object.keys(doc).forEach(function (ref) {
  const d = doc[ref].d || {};
  if (d.tim_bbnt && d.tim_bbnt.file_id) tim[d.tim_bbnt.file_id] = Object.assign({ cache: true }, d.tim_bbnt);
  if (d.bbnt && d.bbnt.key) daBoc[d.bbnt.key] = ref;
  if (d.thay_ref) daKC[d.thay_ref] = ref;
});
// File ứng viên: PDF có tên (kể cả thư mục) chỉ hồ sơ quyết toán/thanh toán/nghiệm thu khối lượng; bỏ diễn giải, nhật ký, vật liệu, công việc, bản vẽ, đưa vào sử dụng; bỏ gói tư vấn
const CO = /quyet toan|thanh toan|nghiem thu|ntkl|klht|bbnt|khoi luong hoan thanh/;
const BO = /dien giai|nhat ky|nvl|vat lieu|vldv|cvxd|cong viec|ban ve|hoan cong|dua vao su dung|bien phap|giay de nghi|de nghi thanh toan|hoa don|uy nhiem chi|bao lanh|tam ung/;
const TU_VAN = /tu van|giam sat|thiet ke|khao sat|tham tra|tham dinh|kiem dinh|kiem toan|bao hiem|quan ly du an/;
const THI_CONG = /thi cong|xay lap|xay dung|lap dat|mua sam|cung cap|thiet bi|\bxl\s*\d|\btb\s*\d/;
const ungVien = files.filter(function (f) {
  const ten = khongDau(f.name || f.ten_file), duong = khongDau((f.thu_muc || '') + '/' + (f.name || '')), goi = khongDau(f.goi || '');
  if (!/\.pdf$/.test(ten)) return false;
  if (TU_VAN.test(goi) && !THI_CONG.test(goi)) return false;
  return CO.test(duong) && !BO.test(ten);
});
const viec = [];
const S = { did: did, cfg: { MODEL_RE: cfg.MODEL_RE || 'models/gemini-3.1-flash-lite', MODEL_MANH: cfg.MODEL_MANH || 'models/gemini-3.5-flash-lite', CHO_GIAY: Number(cfg.SW_NT_CHO_GIAY) > 0 ? Number(cfg.SW_NT_CHO_GIAY) : 60 },
  pha: 'tim', viec: viec, tim: {}, hd: {}, bb: [], chon: [], kq: {}, het: {}, tok: { free_vao: 0, free_ra: 0, tp_vao: 0, tp_ra: 0 }, goi: 0, log: [], flags: [], daBoc: daBoc, ung_vien: ungVien.length };
const lapCuaSo = function (loai, f, extra) {
  const size = Number(f.size) || 0;
  for (let tu = 0; tu < size; tu += BUOC) viec.push(Object.assign({ loai: loai, file_id: f.id, ten: f.name, size: size, tu: tu, den: Math.min(size, tu + BUOC), b0: tu, b1: Math.min(size, tu + BUOC + THUA) - 1 }, extra || {}));
};
ungVien.forEach(function (f) {
  if (tim[f.id]) { S.tim[f.id] = tim[f.id]; return; }
  S.tim[f.id] = { file_id: f.id, ten: f.name, duong_dan: (f.thu_muc ? f.thu_muc + '/' : '') + f.name, size: Number(f.size) || 0, goi: f.goi || '', trang: [], nguyen: false, loi: [] };
  lapCuaSo('tim', f);
});
// Bảng khối lượng hợp đồng/phụ lục bị cắt ở SW-File (kl.cat): đọc lại theo cửa sổ 4 trang
const theoDuoi = {}; files.forEach(function (f) { theoDuoi[String(f.id).slice(-6)] = f; });
Object.keys(doc).forEach(function (ref) {
  const k = (doc[ref].d || {}).kl;
  if (!k || !k.cat || (k.loai !== 'hop_dong' && k.loai !== 'phu_luc_hop_dong') || daKC[ref]) return;
  const f = theoDuoi[ref.slice(-6)];
  if (!f || !/\.pdf$/i.test(String(f.name || ''))) { S.log.push(ref + ': bang khoi luong bi cat nhung khong thay file PDF goc de doc lai'); return; }
  S.hd[ref] = { ref: ref, file_id: f.id, ten: f.name, size: Number(f.size) || 0, kl: Object.assign({}, k, { rows: [], cat: false }), trang: [], nguyen: false, rows: [], loi: [] };
  lapCuaSo('quet', f, { ref: ref });
});
S.log.push('Ung vien ' + ungVien.length + ' file (' + Object.keys(tim).filter(function (x) { return S.tim[x]; }).length + ' file da tim o lan truoc), ' + Object.keys(S.hd).length + ' bang hop dong/phu luc bi cat can doc lai, ' + viec.length + ' cua so can tai');
return [{ json: S }];
