// Kiem_Ket_Qua_AI (WF-Hoc_Tu_Dong B4): kiểm tra kết quả Gemini_TTQT_Free, bắt 429 để chờ rồi thử lại khóa miễn phí,
// báo lỗi cấu hình ngay (401/403), và tuyệt đối không ghi da_hoc giả khi thất bại.
const goc = $('Gom_Sai_Lech').first().json || {};
const cfg = $('Chot_Quyen_Hoc').first().json || {};
const it = $input.first().json || {};
const lan = typeof $runIndex === 'number' ? $runIndex : 0;
const choMacDinh = Math.max(10, Number(cfg.cho_free_giay) || 60);

const err = it.error ? (typeof it.error === 'object' ? (it.error.message || JSON.stringify(it.error)) : String(it.error)) : '';
if (err) {
  if (/\b(401|403)\b|API[_\s-]?KEY|permission denied|invalid.*key/i.test(err)) {
    return [{ json: { _ket_qua: 'loi_hoc', dossier_id: goc.dossier_id, bo3_key: goc.bo3_key, ly_do: 'lỗi cấu hình khóa Gemini_TTQT_Free: ' + err.slice(0, 200) } }];
  }
  const la429 = /\b429\b|RESOURCE_EXHAUSTED|quota|rate\s*limit|too many requests|503|overloaded/i.test(err);
  if (la429 && lan < 1) {
    const mGiay = err.match(/retry[^\d]{0,15}(\d+)\s*s/i);
    const choGiay = Math.max(choMacDinh, mGiay ? Number(mGiay[1]) : choMacDinh);
    return [{ json: Object.assign({}, goc, { _ket_qua: 'cho_429', _cho_giay: choGiay, _ly_do_429: err.slice(0, 200) }) }];
  }
  return [{ json: { _ket_qua: 'loi_hoc', dossier_id: goc.dossier_id, bo3_key: goc.bo3_key, ly_do: 'Gemini_TTQT_Free lỗi: ' + err.slice(0, 250) } }];
}

const text = String(
  it.text ||
  (it.content && it.content.parts && it.content.parts[0] && it.content.parts[0].text) ||
  (it.candidates && it.candidates[0] && it.candidates[0].content && it.candidates[0].content.parts && it.candidates[0].content.parts[0] && it.candidates[0].content.parts[0].text) ||
  ''
).trim();

if (!text) {
  return [{ json: { _ket_qua: 'loi_hoc', dossier_id: goc.dossier_id, bo3_key: goc.bo3_key, ly_do: 'Gemini_TTQT_Free trả rỗng' } }];
}
return [{ json: Object.assign({}, goc, { _ket_qua: 'ok', ai_raw_text: text }) }];
