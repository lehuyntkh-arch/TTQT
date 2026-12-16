// Phân loại theo trang đầu (Gemini chỉ nhận diện loại; quyết định đọc hay bỏ qua do code)
// Nhóm phải đọc: QĐ, tờ trình, hợp đồng, phụ lục, dự toán, nghiệm thu hoàn thành đưa vào sử dụng, nghiệm thu A-B, nghiệm thu hạng mục/thiết bị, thanh lý, kiểm toán.
// Nhóm bỏ qua: bản vẽ (thiết kế, biện pháp, hoàn công), thuyết minh biện pháp, nhật ký, nghiệm thu vật liệu, nghiệm thu công việc, năng lực nhà thầu.
const m = $('Tach_Anh_Trang_Dau').item.json;
const j = $input.item.json || {};
const c = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c && c.content && Array.isArray(c.content.parts)) { text = c.content.parts.map(function (p) { return p.text || ''; }).join(''); }
let d = null;
if (text && text.indexOf('{') >= 0) { try { d = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { d = null; } }
const CAO = { hop_dong: 'hợp đồng', phu_luc_hop_dong: 'phụ lục hợp đồng', quyet_dinh: 'quyết định', to_trinh: 'tờ trình', du_toan: 'dự toán', nghiem_thu_hoan_thanh: 'biên bản nghiệm thu hoàn thành đưa vào sử dụng', nghiem_thu_ab: 'biên bản nghiệm thu A-B', nghiem_thu_hang_muc: 'biên bản nghiệm thu hạng mục/thiết bị', thanh_ly: 'thanh lý hợp đồng', bao_cao_kiem_toan: 'báo cáo kiểm toán' };
const THAP = { ban_ve: 'bản vẽ', thuyet_minh_bien_phap: 'thuyết minh biện pháp thi công', nhat_ky: 'nhật ký', nghiem_thu_vat_lieu: 'nghiệm thu vật liệu', nghiem_thu_cong_viec: 'nghiệm thu công việc xây dựng', nang_luc_nha_thau: 'năng lực nhà thầu' };
const NHOM = Object.keys(CAO).concat(Object.keys(THAP)).concat(['bao_cao', 'bien_ban_khac', 'khac']);
let nhom = d && NHOM.indexOf(String(d.nhom || '')) >= 0 ? String(d.nhom) : null;
let nguon = m.can_thumb ? 'anh xem truoc cua Google Drive' : m.nguon_anh;
// Khóa miễn phí trước (người dùng chốt 16/12/2026): Gemini_Trang_Dau_Free lỗi thì Gemini_Trang_Dau (khóa trả phí) đọc lại; ghi lý do vào cờ
if (d && j._nhanh !== 'mien_phi') { let lyF = ''; try { lyF = String($('Kiem_Free_Trang_Dau').item.json._free_loi || ''); } catch (e) { } nguon += ' (Gemini khóa trả phí' + (lyF ? ', khóa miễn phí lỗi: ' + lyF.slice(0, 120) : '') + ')'; }
if (!nhom) {
  // Không xem được trang đầu: phân loại theo tên file và thư mục
  const t = String(m.duong_dan || '').toLowerCase();
  if (/phụ lục|phu luc|plhđ|plhd/.test(t)) nhom = 'phu_luc_hop_dong';
  else if (/hợp đồng|hop dong|hđ|\bhd\b/.test(t)) nhom = 'hop_dong';
  else if (/quyết định|quyet dinh|qđ|\bqd\b/.test(t)) nhom = 'quyet_dinh';
  else if (/tờ trình|to trinh/.test(t)) nhom = 'to_trinh';
  else if (/bản vẽ|ban ve/.test(t)) nhom = 'ban_ve';
  else if (/nhật ký|nhat ky/.test(t)) nhom = 'nhat_ky';
  else if (/biện pháp|bien phap|bptc|thuyết minh|thuyet minh/.test(t)) nhom = 'thuyet_minh_bien_phap';
  else if (/vật liệu|vat lieu|vldv/.test(t)) nhom = 'nghiem_thu_vat_lieu';
  else if (/nt cvxd|nghiệm thu công việc|nghiem thu cong viec/.test(t)) nhom = 'nghiem_thu_cong_viec';
  else if (/hoàn công|hoan cong/.test(t)) nhom = 'ban_ve';
  else if (/năng lực|nang luc|chứng chỉ|chung chi|cchn|atlđ|atld|an toàn lao động/.test(t)) nhom = 'nang_luc_nha_thau';
  else nhom = 'khac';
  nguon = 'ten file (khong xem duoc trang dau' + (j.error ? ': ' + String(j.error.message || j.error).slice(0, 80) : '') + ')';
}
const mb = Math.round((Number(m.dung_luong) || 0) / 1048576 * 10) / 10;
const loai = (d && d.loai_tai_lieu) ? String(d.loai_tai_lieu) : (CAO[nhom] || THAP[nhom] || nhom);
const tt = [];
if (d && d.so_van_ban) tt.push('số ' + d.so_van_ban);
if (d && d.ngay_van_ban) tt.push('ngày ' + d.ngay_van_ban);
if (d && d.trich_yeu) tt.push(String(d.trich_yeu).slice(0, 200));
const lon = !!m.lon;
// File <= 40 MB không thuộc nhóm bỏ qua: đưa sang bóc tách đầy đủ
if ((!lon && !THAP[nhom]) || nhom === 'hop_dong' || nhom === 'phu_luc_hop_dong') { return { json: { _dich: 'doc', dossier_id: m.dossier_id, package_id: m.package_id, file_id: m.file_id, ten_file: m.ten_file, duong_dan: m.duong_dan, loai_trang_dau: loai } }; }
// File PDF > 40 MB thuộc nhóm phải đọc (dự toán, QĐ, tờ trình, kiểm toán...): bóc tách N trang đầu (SW-File ghép PDF nhỏ từ ảnh scan các trang đầu), kèm cờ cho chuyên viên (người dùng chốt 02/12/2026; N theo khóa TRANG_DAU_FILE_LON, mặc định 20)
if (lon && CAO[nhom] && /\.pdf$/i.test(String(m.ten_file || ''))) {
  let N = 20;
  try { $('Doc_Config').all().forEach(function (r) { if (r.json && r.json.key === 'TRANG_DAU_FILE_LON' && Number(r.json.value) > 0) N = Math.round(Number(r.json.value)); }); } catch (e) { }
  let mo2 = 'File ' + loai + ' ' + mb + ' MB vượt ngưỡng 40 MB: hệ thống chỉ bóc tách ' + N + ' trang đầu (ghép từ ảnh scan). Phần sau trang ' + N + ' chưa đọc; nếu số liệu cần thiết nằm sau, hoặc Run_Log báo không tách được trang (PDF không phải ảnh scan JPEG), tách các trang cần thiết thành file ≤ 40 MB đưa vào Ho_So rồi chạy lại WF-0.';
  if (tt.length) mo2 += ' Trang đầu: ' + tt.join(', ') + '.';
  return { json: { _dich: 'doc', dossier_id: m.dossier_id, package_id: m.package_id, file_id: m.file_id, ten_file: m.ten_file, duong_dan: m.duong_dan, loai_trang_dau: loai, trang_dau: N,
    _co: { dossier_id: m.dossier_id, package_id: m.package_id, ref_id: 'FL' + String(m.file_id).slice(-6), loai_co: 'FILE_LON_TRANG_DAU', muc_do: 'Trung bình', ten_file: m.ten_file, duong_dan: m.duong_dan, dung_luong_mb: mb, loai_tai_lieu: loai, mo_ta: mo2, nguoi_xu_ly: '', trang_thai: 'mo' } } };
}
let muc, mo;
if (THAP[nhom]) { muc = 'Thấp'; mo = 'Không cần cho quyết toán: ' + loai + ' (' + mb + ' MB), đã bỏ qua, không bóc tách.'; }
else if (CAO[nhom]) { muc = 'Cao'; mo = 'Cần đọc: ' + loai + ' nhưng file ' + mb + ' MB vượt ngưỡng 40 MB nên chưa bóc tách. Tách riêng các trang cần thiết thành file nhỏ (≤ 40 MB) đưa vào Ho_So rồi chạy lại WF-0.'; }
else { muc = 'Trung bình'; mo = 'Cần xem: ' + loai + ' (' + mb + ' MB > 40 MB) không thuộc nhóm phải đọc cũng không thuộc nhóm bỏ qua; chuyên viên quyết định có cần tách trang để đọc không.'; }
if (tt.length) mo += ' Trang đầu: ' + tt.join(', ') + '.';
mo += ' Nhận diện theo: ' + nguon + '.';
return { json: { _dich: 'flag', dossier_id: m.dossier_id, package_id: m.package_id, ref_id: 'FL' + String(m.file_id).slice(-6), loai_co: 'FILE_LON', muc_do: muc, ten_file: m.ten_file, duong_dan: m.duong_dan, dung_luong_mb: mb, loai_tai_lieu: loai, mo_ta: mo, nguoi_xu_ly: '', trang_thai: 'mo' } };
