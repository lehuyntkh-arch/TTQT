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
const soNguyen = function (v) {
  if (typeof v === 'number') return Number.isSafeInteger(v) && v >= 0 ? v : null;
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/.test(t)) return null;
  const n = Number(t.replace(/[., ]/g, ''));
  return Number.isSafeInteger(n) ? n : null;
};
let s = '', daRa = '', nd = '';
const raw = [], tt = [], boQua = [];
if (o && (o.ket_luan || o.nhan_xet || o.noi_dung_bao_cao)) {
  s = '[' + (KL[o.ket_luan] || String(o.ket_luan || '?')) + '] ' + String(o.nhan_xet || '');
  if (Array.isArray(o.can_cu) && o.can_cu.length) { s += '\nCăn cứ: ' + o.can_cu.slice(0, 3).map(function (c) { return String(c.nguon || '') + (c.trang ? ' tr.' + c.trang : '') + ': ' + String(c.noi_dung || ''); }).join('; '); }
  (Array.isArray(o.cap_nhat_so) ? o.cap_nhat_so : []).forEach(function (c) {
    const k = job.km && job.km[String(c.id || '')], v = soNguyen(c.gia_tri_vnd), f = c.truong === 'da_thanh_toan' ? 'paid_amount_vnd' : (c.truong === 'tham_tra' ? 'verified_settlement_vnd' : '');
    if (!k || v === null || !f || !k.rn) { boQua.push(String(c.id || '?') + ' ' + String(c.gia_tri_vnd)); return; }
    const u = { _id: String(c.id), row_number: k.rn, _ten: k.ten, _truong: c.truong }; u[f] = v; raw.push(u);
  });
  (Array.isArray(o.cap_nhat_thong_tin) ? o.cap_nhat_thong_tin : []).forEach(function (c) {
    const k = String(c.khoa || ''), v = c.gia_tri === null || c.gia_tri === undefined ? '' : String(c.gia_tri).trim();
    if ((job.khoa_tt || []).indexOf(k) < 0 || !v || (/_vnd$/.test(k) && soNguyen(c.gia_tri) === null) || (/^ngay_/.test(k) && !/^\d{4}-\d{2}-\d{2}$/.test(v))) { boQua.push(k + '=' + v); return; }
    tt.push({ khoa: String(job.dossier_id).trim() + '|' + k, dossier_id: job.dossier_id, key: k, value: /_vnd$/.test(k) ? soNguyen(v) : v, nguon: 'y_kien_cv ' + job.finding_id });
  });
  // Chỉ tính số còn thiếu để hiển thị. Không ghi số suy ra từ đề xuất.
  const groups = job.r12 || [];
  const current = String(job.finding_id).split('|').slice(2).join('|');
  if (raw.length && String(job.finding_id).includes('|R12|') && !groups.some(g => g.includes(current))) {
    boQua.push('R12 thiếu thông tin nhóm');
  }
  for (const field of ['verified_settlement_vnd','paid_amount_vnd']) {
    const updates = raw.filter(u => u[field] !== undefined);
    if (String(job.finding_id).includes('|R12|') && updates.some(u=>!groups.some(g=>g.includes(current) && g.includes(u._id)))) {
      boQua.push('R12 không khớp nhóm khoản mục');
    }
    if (new Set(updates.map(u=>u._id)).size !== updates.length) boQua.push('Trùng khoản mục');
    for (const ids of groups) {
      const part = updates.filter(u=>ids.includes(u._id));
      if (!part.length) continue;
      const base = ids.map(id => id && job.km[id] && job.km[id][field === 'paid_amount_vnd' ? 'tt' : 'gt']);
      const total = base.reduce((a,b)=>a+b,0);
      const sum = part.reduce((a,u)=>a+u[field],0);
      if (ids.length < 2 || new Set(ids).size !== ids.length || !base.every(v=>Number.isSafeInteger(v) && v>=0)
          || !Number.isSafeInteger(total) || !Number.isSafeInteger(sum) || sum > total) {
        boQua.push('R12 thiếu căn cứ hoặc vượt tổng gói');
        continue;
      }
      // AI có thể tự điền vế đối ứng. Chỉ cho ghi khi chuyên viên nêu đủ số.
      const stated = (String(job.y_kien_cv || '').match(/\d{1,3}(?:[., ]\d{3})+|\d+/g) || []).map(soNguyen);
      const explicit = part.filter(u=>{
        const idx = stated.indexOf(u[field]);
        if (idx === -1) return false;
        stated.splice(idx,1);
        return true;
      });
      if (explicit.length !== part.length) {
        boQua.push('R12 cần ghi rõ từng số bằng đồng trong Ý kiến riêng');
        if (part.length === ids.length && sum === total) {
          s += '\nR12 đề xuất (chưa ghi): ' + part.map(u=>u._ten + ' = ' + fmt(u[field]) + ' đồng').join('; ');
        }
      }
      const missing = ids.filter(id=>!part.some(u=>u._id===id));
      if (missing.length || sum !== total) {
        const label = field === 'paid_amount_vnd' ? 'đã thanh toán' : 'thẩm tra';
        boQua.push('R12 cần xác nhận đủ số ' + label + ' của cả nhóm');
        if (missing.length === 1) {
          s += '\nR12 đề xuất ' + label + ' cho ' + job.km[missing[0]].ten + ': ' + fmt(total-sum) +
            ' đồng. Chưa ghi. Nếu đồng ý, ghi rõ số của cả nhóm trong Ý kiến riêng.';
        }
      }
    }
  }
  if (boQua.length) {
    raw.length = 0;
    tt.length = 0;
  }
  if (raw.length || tt.length) { s += '\nĐề nghị cập nhật: ' + raw.map(function (u) { return (u._truong === 'da_thanh_toan' ? 'đã thanh toán ' : 'giá trị thẩm tra ') + '"' + u._ten + '" = ' + fmt(u.paid_amount_vnd !== undefined ? u.paid_amount_vnd : u.verified_settlement_vnd) + ' đồng'; }).concat(tt.map(function (t) { return t.key + ' = ' + t.value; })).join('; ') + ' (WF-B tự chạy lại)'; }
  if (boQua.length) { s += '\nKhông áp được (sai khoản mục/khóa hoặc số không hợp lệ): ' + boQua.join('; '); }
  if (o.can_xem_them) { s += '\nCần xem thêm: ' + o.can_xem_them; }
  nd = o.noi_dung_bao_cao ? String(o.noi_dung_bao_cao).trim() : '';
  if (!nd) { s += '\nKhông đưa nội dung này vào báo cáo.'; }
  daRa = boQua.length ? 'LOI|' + job.y_kien_cv : job.y_kien_cv;
  if (boQua.length) nd = '';
} else {
  const loi = j.error ? String(j.error.message || j.error) : (txt ? 'không đọc được JSON trả lời' : 'không có trả lời');
  s = 'Lỗi rà soát AI: ' + loi.slice(0, 200) + '. Sửa lại ý kiến hoặc chạy WF-R bằng form để thử lại.';
  daRa = 'LOI|' + job.y_kien_cv;
}
s += '\n(' + (job.file_id ? 'đọc kèm file gốc ' + job.ten_file : 'chỉ dữ liệu đã bóc') + (job.loi_file ? '; ' + job.loi_file : '') + ')';
const luc = new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 16);
return [{ json: { finding_id: job.finding_id, dossier_id: job.dossier_id, status: 'Ý kiến riêng', ai_ra_soat: s.slice(0, 45000), ai_noi_dung_bc: nd.slice(0, 45000), ai_da_ra: daRa, ai_luc: luc, _raw: raw, _tt: tt, _tok_in: tokIn, _tok_out: tokOut, _tra_phi: j._nhanh !== 'mien_phi', _ok: daRa.indexOf('LOI|') !== 0 } }];
