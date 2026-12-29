// Ghi Run_Log TRƯỚC khi gọi WF-C2/WF-C3/WF-Hoc:
// - C2/C3: trang_thai dang_xuat + khóa "file id@modifiedTime" để không gọi lặp luồng xuất.
// - HOC: trang_thai dang_hoc + khóa "bo3 <bo3_key>" (KHÔNG gắn khóa file để không chặn luồng xuất cũ) chống 2 lượt quét đồng thời.
// - ghi: trang_thai can_xem + khóa "file id@modifiedTime".
const WF = 'WF-H_Theo_Doi_Hoan_Chinh', nut = { C2: 'Goi_WF_C2', C3: 'Goi_WF_C3', HOC: 'Goi_WF_Hoc', ghi: 'Chia_Viec' };
const t = new Date().toISOString();
return $input.all().map(function (i) {
  const v = i.json;
  if (v.viec === 'HOC') {
    return {
      json: {
        thoi_diem: t, workflow: WF, node: nut.HOC, dossier_id: v.dossier_id || '',
        trang_thai: 'dang_hoc', token_vao: 0, token_ra: 0,
        ghi_chu: 'bo3 ' + v.bo3_key + ' | ' + v.ten + ' | ' + v.ghi_chu,
      },
    };
  }
  return {
    json: {
      thoi_diem: t, workflow: WF, node: nut[v.viec], dossier_id: v.dossier_id || '',
      trang_thai: v.viec === 'ghi' ? 'can_xem' : 'dang_xuat', token_vao: 0, token_ra: 0,
      ghi_chu: (v.khoa || []).map(function (k) { return 'file ' + k; }).join('; ') + ' | ' + v.ten + ' | ' + v.ghi_chu,
    },
  };
});
