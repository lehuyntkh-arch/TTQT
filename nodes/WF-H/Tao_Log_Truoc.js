// Ghi Run_Log TRƯỚC khi gọi WF-C2/WF-C3: đánh dấu đã nhận các phiên bản file (khóa "file id@modifiedTime"), để lượt sau hoặc lượt chạy chồng không gọi lại.
const WF = 'WF-H_Theo_Doi_Hoan_Chinh', nut = { C2: 'Goi_WF_C2', C3: 'Goi_WF_C3', ghi: 'Chia_Viec' };
const t = new Date().toISOString();
return $input.all().map(function (i) {
  const v = i.json;
  return { json: { thoi_diem: t, workflow: WF, node: nut[v.viec], dossier_id: v.dossier_id || '', trang_thai: v.viec === 'ghi' ? 'can_xem' : 'dang_xuat', token_vao: 0, token_ra: 0,
    ghi_chu: v.khoa.map(function (k) { return 'file ' + k; }).join('; ') + ' | ' + v.ten + ' | ' + v.ghi_chu } };
});
