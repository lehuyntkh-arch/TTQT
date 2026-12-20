// Kết quả từng lần gọi WF-C2/WF-C3 (Ket_Qua của workflow con: trang_thai, ghi_chu; lỗi thì trang_thai loi để WF-E gom).
const WF = 'WF-H_Theo_Doi_Hoan_Chinh', nut = $prevNode.name, nguon = nut === 'Goi_WF_C3' ? 'Viec_C3' : 'Viec_C2';
const vao = $(nguon).all().map(function (i) { return i.json; });
const t = new Date().toISOString();
return $input.all().map(function (it, i) {
  const j = it.json || {}, v = vao[i] || {};
  const loi = j.error ? String(j.error.message || j.error).slice(0, 300) : '';
  return { json: { thoi_diem: t, workflow: WF, node: nut, dossier_id: j.dossier_id || v.dossier_id || '', trang_thai: loi ? 'loi' : String(j.trang_thai || 'loi'), token_vao: 0, token_ra: 0,
    ghi_chu: 'kết quả ' + (nut === 'Goi_WF_C3' ? 'WF-C3' : 'WF-C2') + ': ' + (loi || j.ghi_chu || 'không có kết quả trả về') } };
});
