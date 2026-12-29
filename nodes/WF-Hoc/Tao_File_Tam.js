// Tao_File_Tam (WF-Hoc_Tu_Dong B4): dựng file DoiChieu_Tam_<dossier_id>.xlsx (3 sheet gọn, đã che nhạy cảm)
// để lưu vào Luu_Tru/_Hoc_Tam; không xóa/ghi TTQT_BoNho.
const XLSX = require('xlsx');
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}
const did = ctx.dossier_id || 'KHONG_RO';
let ds = [];
try { ds = $('Doi_Chieu').all().map(function (i) { return i.json || {}; }); } catch (e) {}
if (!ds.length) ds = $input.all().map(function (i) { return i.json || {}; });
const inFirst = ($input.first && $input.first() && $input.first().json) || {};
const folderId = String(inFirst.id || ctx.luu_tru_hoc_tam_folder_id || ctx.luu_tru_folder_id || '').trim();

const che = function (s) {
  return String(s == null ? '' : s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]');
};

const wb = XLSX.utils.book_new();
const ttRows = [
  ['Mục', 'Giá trị'],
  ['Mã hồ sơ', did],
  ['Khóa bộ 3 (bo3_key)', ctx.bo3_key || ''],
  ['Loại QĐ', ctx.loai_qd || 'docx'],
  ['Ghi đè bản học cũ', ctx.ghi_de ? 'Có' : 'Không'],
  ['Thời điểm đối chiếu', new Date().toISOString()],
  ['Tổng dòng đối chiếu', ds.length],
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ttRows), 'Thong_Tin');

const dcRows = [['Loại', 'Vị trí', 'Bản hệ thống', 'Bản chuyên viên', 'Kiểu', 'Nguồn sai', 'Ghi chú']];
ds.slice(0, 3000).forEach(function (r) {
  dcRows.push([
    r.loai || '', r.vi_tri || '', che(r.ban_he_thong).slice(0, 1500), che(r.ban_chuyen_vien).slice(0, 1500),
    r.kieu || '', r.nguon_sai || '', che(r.ghi_chu).slice(0, 300),
  ]);
});
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dcRows), 'Doi_Chieu');

const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
const ten = 'DoiChieu_Tam_' + did + '.xlsx';
const bin = await this.helpers.prepareBinaryData(buf, ten, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
return [{ json: { dossier_id: did, bo3_key: ctx.bo3_key || '', ten_file: ten, folder_id: folderId, so_dong: ds.length }, binary: { data: bin } }];
