// Kết quả SW-KT (AI rà phụ lục) → nối tóm tắt vào ghi_chu dòng Xuat_Tu_Dong của hồ sơ (Ghi_KT chỉ cập nhật đúng tên và ID Drive của lần xuất).
// SW-KT lỗi (Goi_SW_KT bật onError tiếp tục) thì ghi lý do; file phụ lục giữ bản WF-C xuất, trang_thai vẫn xong.
const k = $('Ket_Qua').first().json, kt = $input.first().json || {};
const e = kt.error;
const ai = kt.tom_tat ? 'SW-KT: ' + kt.tom_tat : 'SW-KT lỗi: ' + (e ? String(typeof e === 'object' ? (e.message || JSON.stringify(e)) : e) : 'không trả kết quả') + ' (file giữ bản WF-C xuất)';
// Không tạo lại dòng đã dọn, không ghi kết quả muộn lên lần xuất khác.
if (!k.file_id || !String(k.file_phu_luc || '').endsWith('[' + k.file_id + ']')) return [];
return [{ json: { file_phu_luc: k.file_phu_luc, ghi_chu: (k.ghi_chu + ' | ' + ai).slice(0, 1000) } }];
