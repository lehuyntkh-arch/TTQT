// Sau moi vong: file da gui ma chua co dong trong Exact_Store thi coi la loi (thuong do Gemini qua tai) va dua vao vong sau.
// Toi da SO_VONG_TOI_DA vong (mac dinh 3), giua hai vong cho CHO_VONG_GIAY (mac dinh 180 giay).
const cfg = {};
try { $('Doc_Config').all().forEach(function (r) { if (r.json.key) { cfg[String(r.json.key)] = r.json.value; } }); } catch (e) {}
const so = function (v, mac) { const n = parseInt(v, 10); return isNaN(n) || n < 1 ? mac : n; };
const MAX_VONG = so(cfg.SO_VONG_TOI_DA, 3);
const did = String($('Gop_Config').first().json.dossier_id);
const gui = $('Hang_Doi_Boc').all(0, $runIndex).map(function (i) { return i.json; }).filter(function (f) { return f && f.file_id; });
const lyDo = {};
try { $('Ket_Qua_Vong').all(0, $runIndex).forEach(function (i) { const j = i.json || {}; if (j.file_id && j.trang_thai && j.trang_thai !== 'xong') { lyDo[j.file_id] = j.trang_thai + (j.ghi_chu ? ': ' + String(j.ghi_chu).slice(0, 150) : ''); } }); } catch (e) {}
const daCo = {};
$input.all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id) === did && r.source_file) { daCo[String(r.source_file)] = true; } });
const conLai = gui.filter(function (f) { return f && f.ten_file && !daCo[String(f.ten_file)]; });
const vong = $runIndex + 1;
const lichSu = ((gui[0] && gui[0]._lich_su) || []).slice();
lichSu.push({ vong: vong, gui: gui.length, loi: conLai.length, file_loi: conLai.map(function (f) { return f.duong_dan || f.ten_file; }) });
return [{ json: {
  _vong_sau: true, vong: vong, so_vong_toi_da: MAX_VONG, tiep: conLai.length > 0 && vong < MAX_VONG, cho_vong_giay: so(cfg.CHO_VONG_GIAY, 180), lich_su: lichSu,
  con_lai: conLai.map(function (f) { return { dossier_id: f.dossier_id, package_id: f.package_id, file_id: f.file_id, ten_file: f.ten_file, duong_dan: f.duong_dan, dung_luong: f.dung_luong, ly_do: lyDo[f.file_id] || 'chua co dong Exact_Store', _lich_su: lichSu }; })
} }];
