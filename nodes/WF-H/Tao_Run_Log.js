// Kết quả từng lần gọi WF-C2/WF-C3/WF-Hoc (lỗi thì ghi loi / loi_hoc để WF-E gom; HOC giữ bo3 <bo3_key> để lượt sau biết da_hoc / cho_hoc / loi_hoc).
const WF = 'WF-H_Theo_Doi_Hoan_Chinh', nut = $prevNode.name;
const nguon = nut === 'Goi_WF_C3' ? 'Viec_C3' : nut === 'Goi_WF_Hoc' ? 'Viec_Hoc' : 'Viec_C2';
const vao = $(nguon).all().map(function (i) { return i.json || {}; });
const t = new Date().toISOString();
return $input.all().map(function (it, i) {
  const j = it.json || {}, v = vao[i] || {};
  const loi = j.error ? String(j.error.message || j.error).slice(0, 300) : '';
  if (nut === 'Goi_WF_Hoc') {
    const bo3 = String(j.bo3_key || v.bo3_key || '').trim();
    const tt = loi ? 'loi_hoc' : String(j.trang_thai || 'loi_hoc');
    return {
      json: {
        thoi_diem: t, workflow: WF, node: nut, dossier_id: j.dossier_id || v.dossier_id || '',
        trang_thai: tt, token_vao: 0, token_ra: 0,
        ghi_chu: (bo3 ? 'bo3 ' + bo3 + ' | ' : '') + 'kết quả WF-Hoc: ' + (loi || j.ghi_chu || 'không có kết quả trả về'),
      },
    };
  }
  return {
    json: {
      thoi_diem: t, workflow: WF, node: nut, dossier_id: j.dossier_id || v.dossier_id || '',
      trang_thai: loi ? 'loi' : String(j.trang_thai || 'loi'), token_vao: 0, token_ra: 0,
      ghi_chu: 'kết quả ' + (nut === 'Goi_WF_C3' ? 'WF-C3' : 'WF-C2') + ': ' + (loi || j.ghi_chu || 'không có kết quả trả về'),
    },
  };
});
