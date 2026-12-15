// Sau vòng đọc: file nào lỗi thì dừng, không thay gì (chạy lại WF-U chỉ đọc lại file lỗi)
const loi = [];
for (let r = 0; r < 200; r++) {
  let it = [];
  try { it = $('Kiem_Ket_Qua').all(0, r); } catch (e) { break; }
  if (!it || !it.length) { break; }
  it.forEach(function (i) { const j = i.json || {}; if (/^loi/.test(String(j.trang_thai || ''))) { loi.push(j.ten_file + ' (' + j.trang_thai + ': ' + j.ghi_chu + ')'); } });
}
return [{ json: { co_loi: loi.length > 0, thong_bao: loi.length ? 'Chua doc duoc ' + loi.length + ' file nen chua thay gi: ' + loi.join('; ') + '. Chay lai WF-U cung ma ho so de doc lai.' : '' } }];
