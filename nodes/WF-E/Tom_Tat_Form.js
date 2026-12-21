// Trang kết quả cho Form_Bao_Loi (chỉ chạy khi mở từ form; Error Trigger, lịch quét không qua đây): lỗi đã ghi, số lần gặp, tái phát, việc tiếp
// Dòng từ form: workflow = bước, node = loại lỗi (Tu_Form)
const r = (function () { try { return $('Gom_Loi').first().json || {}; } catch (e) { return {}; } })();
const so = Number(r.so_lan) || 1;
const cau = ['Đã ghi lỗi vào tab Loi_Van_Hanh' + (r.workflow ? ' (bước ' + r.workflow + (r.node ? ', loại ' + r.node : '') + ')' : '') + '.'];
cau.push(so > 1 ? 'Lỗi giống thế này đã được báo ' + so + ' lần: hệ thống gộp vào cùng một dòng, cột so_lan tăng lên.' : 'Đây là lần đầu lỗi này được báo.');
if (/tái phát/.test(String(r.ghi_chu || '')) && r.trang_thai === 'moi') cau.push('Lỗi này đã được sửa trước đây nay gặp lại, đã mở lại để xem.');
cau.push('Trợ lý AI phân tích các lỗi mở khi chạy lệnh /xu-ly-loi và chỉ sửa khi được duyệt. Cảm ơn anh/chị.');
return [{ json: { thong_bao: cau.join(' ') } }];
