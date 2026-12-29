// Nhan_Payload (WF-Hoc_Tu_Dong B4): gom và chuẩn hóa toàn bộ payload đầu vào
// từ WF-H (Tu_WF_H) hoặc Chay_Tay, bảo toàn đầy đủ nhiều bộ 3 (không rơi bộ thứ 2, 3).
const raw = $input.all();
const tuWfh = (function () {
  try { return $('Tu_WF_H').all().length > 0; } catch (e) { return false; }
})();
const nguon = tuWfh ? 'wf_h' : 'chay_tay';

const out = [];
for (let i = 0; i < raw.length; i++) {
  const j = (raw[i] && raw[i].json) || {};
  // Hỗ trợ trường hợp gọi tay truyền mảng { items: [...] } hoặc từng item riêng
  const ds = Array.isArray(j.items) ? j.items : [j];
  for (let k = 0; k < ds.length; k++) {
    const p = ds[k] || {};
    const did = String(p.dossier_id || '').trim();
    const plId = String(p.pl_file_id || '').trim();
    const bcId = String(p.bc_file_id || '').trim();
    const qdId = String(p.qd_file_id || '').trim();
    const plMt = String(p.pl_modified_time || '').trim();
    const bcMt = String(p.bc_modified_time || '').trim();
    const qdMt = String(p.qd_modified_time || '').trim();
    const loaiQd = String(p.loai_qd || 'docx').trim().toLowerCase();
    const bo3 = String(p.bo3_key || (did && plId && bcId && qdId ? [did, plId + '@' + plMt, bcId + '@' + bcMt, qdId + '@' + qdMt].join('|') : '')).trim();
    out.push({
      json: {
        dossier_id: did,
        pl_file_id: plId,
        pl_modified_time: plMt,
        bc_file_id: bcId,
        bc_modified_time: bcMt,
        qd_file_id: qdId,
        qd_modified_time: qdMt,
        loai_qd: loaiQd,
        bo3_key: bo3,
        ghi_de: Boolean(p.ghi_de),
        _nguon_goi: String(p._nguon_goi || nguon),
        _khoa_nguyen_tu: p._khoa_nguyen_tu || null,
        _stt_batch: out.length + 1,
      },
    });
  }
}

if (!out.length) {
  return [{ json: { dossier_id: '', bo3_key: '', _nguon_goi: nguon, _loi_payload: true, ly_do: 'khong_co_payload' } }];
}
return out;
