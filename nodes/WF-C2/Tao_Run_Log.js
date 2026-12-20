// Một dòng Run_Log cho lần chạy WF-C2: phụ lục hoàn chỉnh đã dùng (tên, ID, giờ sửa), file báo cáo, đối chiếu số, kết quả AI rà (SW-KT) hoặc lý do dừng.
const lay = function (n) { try { return $(n).first().json || null; } catch (e) { return null; } };
const did = $('Form_Ma').first().json.dossier_id;
const uv = lay('Chon_Ung_Vien'), pl = lay('Chon_Phu_Luc'), c = lay('Ket_WF_C'), kt = lay('Goi_SW_KT');
let tt = 'loi', gc = '';
if (uv && uv.khong_co) gc = uv.ly_do;
else if (pl && !pl.pl_file_id) gc = pl.ly_do;
else if (pl) {
  gc = 'Phụ lục hoàn chỉnh: ' + pl.ten + ' [' + pl.pl_file_id + ']' + (pl.sua_luc ? ' sửa lúc ' + pl.sua_luc : '') + (pl.tham_quyen ? ', thẩm quyền ' + pl.tham_quyen : '');
  if (c) {
    tt = c.trang_thai; gc += ' | ' + c.ghi_chu;
    if (c.trang_thai === 'xong') {
      const e = kt && kt.error;
      gc += ' | ' + (kt && kt.tom_tat ? 'SW-KT: ' + kt.tom_tat : 'SW-KT lỗi: ' + (e ? String(typeof e === 'object' ? (e.message || JSON.stringify(e)) : e) : 'không trả kết quả') + ' (báo cáo giữ bản WF-C xuất)');
    }
  }
}
return [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-C2_Xuat_Bao_Cao', node: 'Tao_Run_Log', dossier_id: did, trang_thai: tt, token_vao: 0, token_ra: 0, ghi_chu: gc.slice(0, 1500) } }];
