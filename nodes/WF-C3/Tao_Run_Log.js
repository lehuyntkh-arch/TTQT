// Một dòng Run_Log cho lần chạy WF-C3: báo cáo, phụ lục hoàn chỉnh đã dùng (tên, ID, giờ sửa), file quyết định, số ghi chú đối chiếu,
// kết quả AI rà (SW-KT) hoặc lý do dừng.
const lay = function (n) { try { return $(n).first().json || null; } catch (e) { return null; } };
const did = $('Form_Ma').first().json.dossier_id;
const uv = lay('Chon_Ung_Vien'), hs = lay('Chon_Ho_So'), c = lay('Ket_WF_C'), kt = lay('Goi_SW_KT');
let tt = 'loi', gc = '';
if (uv && uv.khong_co) gc = uv.ly_do;
else if (hs && hs.ly_do) gc = hs.ly_do;
else if (hs) {
  gc = 'Báo cáo hoàn chỉnh: ' + hs.ten_bc + ' [' + hs.bc_file_id + ']' + (hs.sua_bc ? ' sửa lúc ' + hs.sua_bc : '') +
    ' | Phụ lục hoàn chỉnh: ' + hs.ten_pl + ' [' + hs.pl_file_id + ']' + (hs.sua_pl ? ' sửa lúc ' + hs.sua_pl : '') + (hs.tham_quyen ? ', thẩm quyền ' + hs.tham_quyen : '') + (hs.xet ? ' | ' + hs.xet : '');
  if (c) {
    tt = c.trang_thai; gc += ' | ' + c.ghi_chu;
    if (c.trang_thai === 'xong') {
      const e = kt && kt.error;
      gc += ' | ' + (kt && kt.tom_tat ? 'SW-KT: ' + kt.tom_tat : 'SW-KT lỗi: ' + (e ? String(typeof e === 'object' ? (e.message || JSON.stringify(e)) : e) : 'không trả kết quả') + ' (quyết định giữ bản WF-C xuất)');
    }
  }
}
return [{ json: { thoi_diem: new Date().toISOString(), workflow: 'WF-C3_Xuat_Quyet_Dinh', node: 'Tao_Run_Log', dossier_id: did, trang_thai: tt, token_vao: 0, token_ra: 0, ghi_chu: gc.slice(0, 1500) } }];
