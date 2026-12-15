// File cũ bị thay cả: tìm trên Drive theo tên (source_file), chọn file có id kết thúc bằng 6 ký tự của ref_id
const k = $('Lap_Ke_Hoach').first().json;
let banCu = '';
try { banCu = $('Tao_Ban_Cu').first().json.id || ''; } catch (e) { banCu = ''; }
if (!banCu) { banCu = $('Tim_Thu_Muc').first().json.ban_cu_id; }
const q = function (s) { return String(s).split('\\').join('\\\\').split("'").join("\\'"); };
const ra = (k.thay_het || []).map(function (m) { return { json: { ref: m.ref, ten: m.ten, suf: String(m.ref).slice(-6), q: "name = '" + q(m.ten) + "' and trashed = false", ban_cu_id: banCu } }; });
return ra.length ? ra : [{ json: { ref: '', ten: '', suf: '', q: "name = '_khong_co_file_nao_' and trashed = false", ban_cu_id: banCu } }];
