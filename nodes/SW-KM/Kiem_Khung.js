// Quyết định có cần AI tóm lại khung tham chiếu không. Dấu bộ mẫu = băm danh sách file .docx/.xlsx (id|md5|giờ sửa) trong thư mục nhóm:
// - không có file → khong_co_mau (SW-KT rà soát không kèm khung, ghi Run_Log);
// - tab Khung_Tham_Chieu đã có khung của nhóm cùng dấu (và không yêu cầu làm lại) → co_san, trả khung đã lưu (chuyên viên sửa tay khung trên tab được giữ);
// - còn lại (lần đầu, bộ mẫu đổi, lam_lai) → can_tom.
const yc = $('Chon_Thu_Muc').first().json;
const cfg = {}; $('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[i.json.key] = i.json.value; });
const hopLe = function (v) { return typeof v === 'string' && v.indexOf('models/') === 0; };
const modelRe = hopLe(cfg.MODEL_RE) ? cfg.MODEL_RE : 'models/gemini-3.5-flash-lite';
const model = hopLe(cfg.MODEL_MANH) ? cfg.MODEL_MANH : modelRe;
const MIME = { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 1, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 1 };
const tatCa = $('Liet_Ke_Mau').all().map(function (i) { return i.json; }).filter(function (f) { return f && f.id && !f.trashed && f.mimeType !== 'application/vnd.google-apps.folder'; });
const files = tatCa.filter(function (f) { return MIME[f.mimeType] || /\.(docx|xlsx)$/i.test(String(f.name || '')); })
  .sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
const boQua = tatCa.filter(function (f) { return files.indexOf(f) < 0; }).map(function (f) { return f.name + ' (chỉ đọc .docx/.xlsx; .doc/.xls/Google Docs thì lưu lại dạng .docx/.xlsx)'; });
// FNV-1a 32 bit, hai vòng → 16 ký tự hex
const bam = function (s) { let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8); };
const dau = files.length ? bam(files.map(function (f) { return f.id + '|' + (f.md5Checksum || '') + '|' + (f.modifiedTime || ''); }).join('\n')) : '';
const daCo = $('Doc_Khung').all().map(function (i) { return i.json; }).filter(function (r) { return r && r.nhom_mau === yc.nhom_mau && String(r.khung || '').trim(); });
const khung = {}; daCo.forEach(function (r) { khung[r.loai] = String(r.khung); });
const coSan = daCo.length > 0 && daCo.every(function (r) { return String(r.dau_bo_mau) === dau; });
let trang_thai = 'can_tom';
if (!files.length) trang_thai = 'khong_co_mau';
else if (coSan && !yc.lam_lai) trang_thai = 'co_san';
return [{ json: {
  nhom: yc.nhom, nhom_mau: yc.nhom_mau, folder_id: yc.folder_id, trang_thai: trang_thai, dau_bo_mau: dau, model: model,
  files: files.map(function (f) { return { file_id: f.id, name: f.name }; }),
  khung: trang_thai === 'co_san' ? khung : {}, bo_qua: boQua.join('; '),
  ghi_chu: trang_thai === 'khong_co_mau' ? 'thu muc ' + yc.nhom_mau + ' chua co file .docx/.xlsx' : (daCo.length && trang_thai === 'can_tom' ? (yc.lam_lai ? 'lam lai theo yeu cau' : 'bo mau doi, tom lai') : '')
} }];
