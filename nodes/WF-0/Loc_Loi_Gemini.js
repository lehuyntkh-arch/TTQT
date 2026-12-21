// File van chua boc tach duoc sau moi vong (va file boc them sau khi xem trang dau ma loi): ghi Review_Flags MANUAL
const did = $('Gop_Config').first().json.dossier_id;
const kv = $input.first().json || {};
const soVong = (kv.lich_su || []).length;
let ds = (kv.con_lai || []).map(function (f) { return { file_id: f.file_id, ten_file: f.ten_file, duong_dan: f.duong_dan, ly_do: f.ly_do, lan: soVong }; });
try { $('Kiem_Them').all().forEach(function (i) { const j = i.json || {}; if (j.trang_thai === 'loi_gemini' || j.trang_thai === 'loi_sw') { ds.push({ file_id: j.file_id, ten_file: j.ten_file, duong_dan: j.duong_dan, ly_do: j.trang_thai + ': ' + j.ghi_chu, lan: 1 }); } }); } catch (e) {}
// Cờ MANUAL của file đã ghi ở lần chạy trước (Doc_Da_Co): không ghi lại (người dùng chốt 21/12/2026)
const daCo = {};
try { $('Doc_Da_Co').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id || '') === String(did) && r.loai_co === 'MANUAL') daCo[String(r.ref_id || '')] = true; }); } catch (e) { }
ds = ds.filter(function (j) { const k = 'XX' + String(j.file_id || '').slice(-6); if (daCo[k]) return false; daCo[k] = true; return true; });
return ds.map(function (j) {
  return { json: { dossier_id: did, ref_id: 'XX' + String(j.file_id || '').slice(-6), loai_co: 'MANUAL', muc_do: 'Cao',
    mo_ta: 'Chua boc tach duoc sau ' + j.lan + ' vong (' + String(j.ly_do || '').slice(0, 200) + '). Chay lai WF-0 cung ma ho so de boc lai file nay.',
    nguoi_xu_ly: '', trang_thai: 'mo', ten_file: j.ten_file || '', duong_dan: j.duong_dan || '' } };
});
