// Đọc trả lời của AI: kết luận rà soát (ai_ra_soat), đoạn đưa vào báo cáo (ai_noi_dung_bc), cập nhật số liệu (Raw_Chi_Phi_CDT) và thông tin dự án (Thong_Tin_Du_An)
// theo ý kiến chuyên viên. Code chỉ kiểm tra số là số nguyên không âm, khoản mục và khóa có trong danh sách; không tính toán.
const job = $('Chon_File').last().json;
const j = $input.first().json || {};
let txt = '', tokIn = 0, tokOut = 0;
try {
  const c = (j.candidates && j.candidates[0]) || j;
  const parts = (c.content && c.content.parts) || [];
  txt = parts.map(function (p) { return p.text || ''; }).join('');
  const u = j.usageMetadata || {}; tokIn = u.promptTokenCount || 0; tokOut = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
} catch (e) { }
let o = null; try { const m = txt.match(/\{[\s\S]*\}/); o = JSON.parse(m ? m[0] : txt); } catch (e) { }
const KL = { dung: 'ĐÚNG', dung_mot_phan: 'ĐÚNG MỘT PHẦN', chua_dung: 'CHƯA ĐÚNG', chua_du_can_cu: 'CHƯA ĐỦ CĂN CỨ' };
const fmt = function (v) { const n = Math.round(Number(v)); if (isNaN(n)) { return String(v); } let s = String(Math.abs(n)); let r = ''; while (s.length > 3) { r = '.' + s.slice(-3) + r; s = s.slice(0, -3); } return (n < 0 ? '-' : '') + s + r; };
const soNguyen = function (v) { const n = Number(String(v === null || v === undefined ? '' : v).replace(/[.\s,]/g, '')); return String(v).trim() !== '' && isFinite(n) && n >= 0 && Math.round(n) === n ? n : null; };
let s = '', daRa = '', nd = '';
const raw = [], tt = [], boQua = [];
if (o && (o.ket_luan || o.nhan_xet || o.noi_dung_bao_cao)) {
  s = '[' + (KL[o.ket_luan] || String(o.ket_luan || '?')) + '] ' + String(o.nhan_xet || '');
  if (Array.isArray(o.can_cu) && o.can_cu.length) { s += '\nCăn cứ: ' + o.can_cu.slice(0, 3).map(function (c) { return String(c.nguon || '') + (c.trang ? ' tr.' + c.trang : '') + ': ' + String(c.noi_dung || ''); }).join('; '); }
  (Array.isArray(o.cap_nhat_so) ? o.cap_nhat_so : []).forEach(function (c) {
    const k = job.km && job.km[String(c.id || '')], v = soNguyen(c.gia_tri_vnd), f = c.truong === 'da_thanh_toan' ? 'paid_amount_vnd' : (c.truong === 'tham_tra' ? 'verified_settlement_vnd' : '');
    if (!k || v === null || !f || !k.rn) { boQua.push(String(c.id || '?') + ' ' + String(c.gia_tri_vnd)); return; }
    const u = { row_number: k.rn, _ten: k.ten, _truong: c.truong }; u[f] = v; raw.push(u);
  });
  (Array.isArray(o.cap_nhat_thong_tin) ? o.cap_nhat_thong_tin : []).forEach(function (c) {
    const k = String(c.khoa || ''), v = c.gia_tri === null || c.gia_tri === undefined ? '' : String(c.gia_tri).trim();
    if ((job.khoa_tt || []).indexOf(k) < 0 || !v || (/_vnd$/.test(k) && soNguyen(v) === null) || (/^ngay_/.test(k) && !/^\d{4}-\d{2}-\d{2}$/.test(v))) { boQua.push(k + '=' + v); return; }
    tt.push({ khoa: String(job.dossier_id).trim() + '|' + k, dossier_id: job.dossier_id, key: k, value: /_vnd$/.test(k) ? soNguyen(v) : v, nguon: 'y_kien_cv ' + job.finding_id });
  });
  if (raw.length || tt.length) { s += '\nĐã cập nhật: ' + raw.map(function (u) { return (u._truong === 'da_thanh_toan' ? 'đã thanh toán ' : 'giá trị thẩm tra ') + '"' + u._ten + '" = ' + fmt(u.paid_amount_vnd !== undefined ? u.paid_amount_vnd : u.verified_settlement_vnd) + ' đồng'; }).concat(tt.map(function (t) { return t.key + ' = ' + t.value; })).join('; ') + ' (WF-B tự chạy lại)'; }
  if (boQua.length) { s += '\nKhông áp được (sai khoản mục/khóa hoặc số không hợp lệ): ' + boQua.join('; '); }
  if (o.can_xem_them) { s += '\nCần xem thêm: ' + o.can_xem_them; }
  nd = o.noi_dung_bao_cao ? String(o.noi_dung_bao_cao).trim() : '';
  if (!nd) { s += '\nKhông đưa nội dung này vào báo cáo.'; }
  daRa = job.y_kien_cv;
} else {
  const loi = j.error ? String(j.error.message || j.error) : (txt ? 'không đọc được JSON trả lời' : 'không có trả lời');
  s = 'Lỗi rà soát AI: ' + loi.slice(0, 200) + '. Sửa lại ý kiến hoặc chạy WF-R bằng form để thử lại.';
  daRa = 'LOI|' + job.y_kien_cv;
}
s += '\n(' + (job.file_id ? 'đọc kèm file gốc ' + job.ten_file : 'chỉ dữ liệu đã bóc') + (job.loi_file ? '; ' + job.loi_file : '') + ')';
const luc = new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 16);
return [{ json: { finding_id: job.finding_id, dossier_id: job.dossier_id, status: 'Ý kiến riêng', ai_ra_soat: s.slice(0, 45000), ai_noi_dung_bc: nd.slice(0, 45000), ai_da_ra: daRa, ai_luc: luc, _raw: raw, _tt: tt, _tok_in: tokIn, _tok_out: tokOut, _tra_phi: j._nhanh !== 'mien_phi', _ok: daRa.indexOf('LOI|') !== 0 } }];
