// Sau mỗi vòng sửa: còn lượt (tối đa 2 vòng, chốt 17/12/2026) và vòng này có áp được chỗ sửa thì quay lại Doc_File để AI1 kiểm lại file mới.
// AI1 đã đạt, không áp được gì hoặc hết lượt thì dừng (Ket_Thuc): hết 2 vòng chưa đạt vẫn xuất kèm việc còn tồn.
const TOI_DA_VONG = 2;
const j = $input.first().json, it = $input.first();
const con = !j.dat && !j.loi && (j.so_da_sua || 0) > 0 && (+j.vong || 1) < TOI_DA_VONG;
return [{ json: Object.assign({}, j, { con_vong: con }), binary: it.binary }];
