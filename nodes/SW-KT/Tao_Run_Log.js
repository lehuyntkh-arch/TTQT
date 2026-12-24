// Giữ chi phí từng vòng, không báo đã ghi những bản bị thay thế.
const cuoi = $('Ket_Thuc').last().json;
const ds = [];
for (let i = 0; i <= cuoi.lan_ra; i++) {
  const k = $('Ket_Thuc').first(0, i).json;
  for (const row of k.log) {
    const r = {...row};
    if (i < cuoi.lan_ra && r.node === 'Ket_Thuc') {
      r.trang_thai = 'ra_lai';
      r.ghi_chu = 'Drive đổi phiên bản, bỏ kết quả cũ và rà lại miễn phí. File ' + k.file_id;
    }
    ds.push({json:r});
  }
}
return ds;
