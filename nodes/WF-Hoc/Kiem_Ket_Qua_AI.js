// Kiem_Ket_Qua_AI (WF-Hoc_Tu_Dong B4):
// Xử lý 429 (chờ 90s thử lại 1 lần), báo lỗi cấu hình 401/403 ngay,
// và parse + xác thực mảng JSON AI ngay tại đây để lỗi JSON luôn ra loi_hoc (không báo da_hoc giả).
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

const inp = $input.first() || { json: {} };
const j = inp.json || {};
const errMsg = String(j.error || (j.message && j.statusCode >= 400 ? j.message : '') || '');
const code = Number(j.statusCode || j.httpCode || 0);
let lan = Number(j.so_lan_429 || 0);
try {
  const prev = $('Gom_Sai_Lech').first().json || {};
  if (!lan && prev.so_lan_429) lan = Number(prev.so_lan_429);
} catch (e) {}

const la429 = code === 429 || /429|resource_exhausted|quota|rate.?limit/i.test(errMsg);
const laCauHinh = code === 401 || code === 403 || code === 400 || /api.?key|permission|unauthorized|invalid_argument|not_found/i.test(errMsg);

if (errMsg || code >= 400) {
  if (laCauHinh) {
    return [{ json: { ket_qua: 'loi_hoc', trang_thai: 'loi_hoc', ly_do: 'loi_cau_hinh_ai:' + errMsg.slice(0, 160), dossier_id: ctx.dossier_id, bo3_key: ctx.bo3_key } }];
  }
  if (la429 && lan < 1) {
    return [{ json: { ket_qua: 'cho_429', trang_thai: 'cho_429', so_lan_429: lan + 1, ly_do: 'gemini_free_429_thu_lai', dossier_id: ctx.dossier_id, bo3_key: ctx.bo3_key } }];
  }
  return [{ json: { ket_qua: 'loi_hoc', trang_thai: 'loi_hoc', ly_do: (la429 ? 'loi_429:' : 'loi_ai:') + errMsg.slice(0, 160), dossier_id: ctx.dossier_id, bo3_key: ctx.bo3_key } }];
}

// Trích nội dung text từ Gemini response
let text = '';
if (typeof j.text === 'string') text = j.text;
else if (j.content && Array.isArray(j.content.parts) && j.content.parts[0]) text = String(j.content.parts[0].text || '');
else if (Array.isArray(j.candidates) && j.candidates[0] && j.candidates[0].content && Array.isArray(j.candidates[0].content.parts)) {
  text = j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('\n');
} else if (typeof j.output === 'string') text = j.output;
text = text.trim();

if (!text) {
  return [{ json: { ket_qua: 'loi_hoc', trang_thai: 'loi_hoc', ly_do: 'loi_ai_json:rong', dossier_id: ctx.dossier_id, bo3_key: ctx.bo3_key } }];
}

// Bóc khối JSON mảng hợp lệ; nếu AI trả sai JSON -> loi_hoc rõ ràng
const sach = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
let arr = null;
try {
  const p = JSON.parse(sach);
  if (Array.isArray(p)) arr = p;
} catch (e) {
  const m = sach.match(/\[[\s\S]*\]/);
  if (m) {
    try {
      const p2 = JSON.parse(m[0]);
      if (Array.isArray(p2)) arr = p2;
    } catch (e2) {}
  }
}

if (!Array.isArray(arr)) {
  return [{
    json: {
      ket_qua: 'loi_hoc',
      trang_thai: 'loi_hoc',
      ly_do: 'loi_ai_json:khong_phai_mang',
      dossier_id: ctx.dossier_id,
      bo3_key: ctx.bo3_key,
    },
  }];
}

return [{
  json: {
    ket_qua: 'ok',
    trang_thai: 'ok',
    ai_text: text,
    ai_items: arr,
    dossier_id: ctx.dossier_id,
    bo3_key: ctx.bo3_key,
  },
}];
