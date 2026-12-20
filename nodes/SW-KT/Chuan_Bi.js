// Gom đầu vào một lần chạy SW-KT: model (MODEL_MANH trong Config), khung tham chiếu của đúng loại file từ SW-KM (không có khung vẫn rà, ghi chú lý do).
// Một item duy nhất cho Tai_File (Doc_Findings trả nhiều dòng).
const yc = $('Form_Ma').first().json;
const cfg = {}; $('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[i.json.key] = i.json.value; });
const hopLe = function (v) { return typeof v === 'string' && v.indexOf('models/') === 0; };
const modelRe = hopLe(cfg.MODEL_RE) ? cfg.MODEL_RE : 'models/gemini-3.5-flash-lite';
const model = hopLe(cfg.MODEL_MANH) ? cfg.MODEL_MANH : modelRe;
let km = {}; try { km = $('Goi_SW_KM').first().json || {}; } catch (e) { km = {}; }
return [{ json: Object.assign({}, yc, { model: model, khung_all: km.khung || {}, khung_trang_thai: km.trang_thai || (km.error ? 'loi: ' + String(km.error.message || km.error).slice(0, 150) : 'khong_ro'), khung_ghi_chu: String(km.ghi_chu || '').slice(0, 300) }) }];
