// Đọc JSON khung AI trả về ({"PL": "...", "BC": "...", "QD": "..."}) thành dòng tab Khung_Tham_Chieu (khóa khoa = nhom_mau|loai, dossier_id HE_THONG).
// Đọc được thì ghi đủ 3 loại: loại bộ mẫu không có (hoặc AI bỏ sót) ghi khung trống kèm ghi chú, để khung cũ của bộ mẫu trước không còn dùng.
// Không đọc được JSON (lỗi cả hai khóa, bị cắt) thì không ghi gì, giữ khung cũ; Ket_Qua báo loi.
const t = $('Tom_Bo_Mau').first().json;
const j = $input.first().json || {};
let txt = '', tokIn = 0, tokOut = 0, ly = '';
const c = (j.candidates && j.candidates[0]) || j;
txt = ((c.content && c.content.parts) || []).map(function (p) { return p.text || ''; }).join('');
const u = j.usageMetadata || {}; tokIn = u.promptTokenCount || 0; tokOut = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
const nhanh = j._nhanh === 'mien_phi' ? 'mien_phi' : 'tra_phi';
let freeLoi = ''; try { freeLoi = String($('Kiem_Free_Khung').first().json._free_loi || ''); } catch (e) { }
let o = null;
try { const s = txt.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''); const m = s.match(/\{[\s\S]*\}/); o = JSON.parse(m ? m[0] : s); } catch (e) {
  // JSON hỏng ngoài chuỗi (AI chèn "\n" giữa các khóa…): lấy từng khóa "PL"/"BC"/"QD": "…" có chuỗi đọc được
  const re = /"(PL|BC|QD)"\s*:\s*"((?:[^"\\]|\\.)*)"/g; let r; const tam = {};
  while ((r = re.exec(txt)) !== null) { try { tam[r[1]] = JSON.parse('"' + r[2] + '"'); } catch (e2) { } }
  if (Object.keys(tam).length) o = tam; else ly = 'khong doc duoc JSON' + (c.finishReason ? ' (' + c.finishReason + ')' : '');
}
if (!o && j.error) ly = 'loi Gemini: ' + String(j.error.message || JSON.stringify(j.error)).slice(0, 200);
if (o && typeof o !== 'object') { o = null; ly = 'tra ve khong phai doi tuong JSON'; }
const TEN = { PL: 'phụ lục', BC: 'báo cáo', QD: 'quyết định' }, luc = new Date().toISOString();
const rows = [];
if (o) {
  ['PL', 'BC', 'QD'].forEach(function (k) {
    let v = o[k]; if (v && typeof v === 'object') v = JSON.stringify(v, null, 1);
    v = String(v || '').trim();
    const coMau = (t.loai_co || []).indexOf(k) >= 0;
    rows.push({
      khoa: t.nhom_mau + '|' + k, dossier_id: 'HE_THONG', nhom_mau: t.nhom_mau, loai: k, dau_bo_mau: t.dau_bo_mau,
      khung: v.slice(0, 45000), nguon: t.nguon, luc_tao: luc, model: t.model, khoa_gemini: nhanh, token_vao: tokIn, token_ra: tokOut,
      ghi_chu: !coMau ? 'bo mau khong co ' + TEN[k] : (!v ? 'AI khong tra khung ' + TEN[k] + ' (chay lai SW-KM voi lam_lai = co)' : (v.length > 45000 ? 'khung qua 45.000 ky tu, da cat' : ''))
    });
  });
}
const log = {
  thoi_diem: luc, workflow: 'SW-KM_Khung_Mau', node: nhanh === 'mien_phi' ? 'Gemini_Tom_Khung_Free' : 'Gemini_Tom_Khung', dossier_id: $('Form_Ma').first().json.dossier_id,
  trang_thai: o ? 'xong' : 'loi', token_vao: tokIn, token_ra: tokOut,
  ghi_chu: [t.nhom_mau + ' dau ' + t.dau_bo_mau, 'khoa ' + nhanh + ', ' + t.model, o ? 'khung: ' + rows.filter(function (r) { return r.khung; }).map(function (r) { return r.loai + ' ' + r.khung.length + ' ky tu'; }).join(', ') : ly,
    freeLoi ? 'khoa mien phi: ' + freeLoi : '', t.bo_qua ? 'bo qua: ' + t.bo_qua : ''].filter(Boolean).join(' | ')
};
return [{ json: { so_dong: rows.length, rows: rows, log: log, loi: o ? '' : ly } }];
