// Bấm một lần chạy hết (người dùng chốt 29/11/2026): còn file chờ thì tự gọi đợt tiếp; hết file thì gọi WF-B.
// Dừng (ghi Run_Log) nếu đợt này không bóc được file nào (Gemini hết hạn mức/quá tải) hoặc đã quá MAX_DOT đợt.
const MAX_DOT = 20;
const g = $('Gom_File').first().json || {};
const conLai = Number(g._con_lai || 0);
const did = $('Gop_Config').first().json.dossier_id;
const dot = Number($('Form_Chay_Ho_So').first().json.dot || 1);
const gui = $('Gom_File').all().filter(function (i) { return i.json && i.json.file_id; }).length;
let loi = 0;
try { loi = ($('Kiem_Vong').last().json.con_lai || []).length; } catch (e) { loi = 0; }
const coTienTrien = gui === 0 || loi < gui;
const hanhDong = conLai === 0 ? 'wf_b' : (dot < MAX_DOT && coTienTrien ? 'dot_tiep' : 'dung');
const lyDo = hanhDong === 'dung' ? (dot >= MAX_DOT ? 'da chay ' + dot + ' dot' : 'dot ' + dot + ' khong boc duoc file nao (' + loi + '/' + gui + ' loi, thuong do Gemini het han muc/qua tai)') : '';
return [{ json: {
  dossier_id: did, dot_tiep: dot + 1, hanh_dong: hanhDong, goi_wf_b: hanhDong === 'wf_b', tiep: hanhDong === 'dot_tiep',
  thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Kiem_Goi_WF_B', trang_thai: 'dung', token_vao: 0, token_ra: 0,
  ghi_chu: 'DUNG TU DONG sau dot ' + dot + ': ' + lyDo + '; con ' + conLai + ' file chua xu ly. Kiem tra Gemini roi bam chay lai WF-0 cung ma ho so (WF-0 lam tiep va tu goi WF-B khi het file).'
} }];
