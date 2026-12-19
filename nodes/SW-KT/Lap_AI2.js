// AI2 (người sửa, tách quyền với AI1): chỉ nhận vấn đề loại "chu" kèm nội dung hiện tại của từng ô/đoạn; trả đề xuất {ma, cu, moi, ly_do}.
// Quy tắc người dùng chốt 19/12/2026: AI chỉ sửa chữ, không làm đổi bất kỳ chữ số nào (Ap_Sua vẫn tự từ chối nếu AI2 vi phạm).
const d = $input.first().json, lap = $('Lap_AI1').last().json;
const TEN = { PL: 'phụ lục (Excel)', BC: 'báo cáo thẩm tra (Word)', QD: 'dự thảo quyết định (Word)' };
const ds = (d.van_de_chu || []).map(function (v, i) { return (i + 1) + '. Mã: ' + v.ma + '\n   Nội dung hiện tại: «' + v.cu + '»' + (v.sai ? '\n   Đoạn sai: «' + v.sai + '»' : '') + '\n   Vấn đề: ' + v.mo_ta + (v.de_xuat ? '\n   Đề xuất của người rà: ' + v.de_xuat : ''); }).join('\n');
const prompt = [
  'Bạn là chuyên viên sửa câu chữ trong ' + TEN[lap.loai] + ' thẩm tra quyết toán vốn đầu tư (Nghị định 193/2026/NĐ-CP, Thông tư 73/2026/TT-BTC). Người rà đã nêu các vấn đề dưới đây; hãy đề xuất nội dung mới cho từng ô/đoạn.',
  'QUY TẮC BẮT BUỘC:',
  '- Giữ nguyên MỌI chữ số và thứ tự của chúng (số tiền, ngày tháng, số hiệu văn bản, số thứ tự). Không sửa được mà không đổi chữ số thì BỎ QUA mục đó.',
  '- "cu" chép NGUYÊN VĂN nội dung hiện tại; "moi" là toàn bộ nội dung mới của ô/đoạn đó, chỉ đổi phần cần sửa, giữ phần còn lại.',
  '- Chỉ thay đúng "Đoạn sai" bằng chữ đúng, giữ nguyên phần còn lại; không viết lại cả ô/đoạn (hệ thống từ chối khi thay quá nửa nội dung).',
  '- Không đổi trích yếu, tên văn bản, cơ quan, gói thầu, nhà thầu bằng hiểu biết ngoài hồ sơ; vấn đề không đúng với nội dung hiện tại của ô thì BỎ QUA.',
  '- Không thêm xuống dòng, không thêm đoạn, không xóa trắng, không sửa ô/đoạn không có trong danh sách.',
  'Trả về DUY NHẤT một đối tượng JSON, không có chữ nào khác: {"sua": [{"ma": "mã", "cu": "nội dung hiện tại", "moi": "nội dung mới", "ly_do": "ngắn gọn"}]}',
  '', '=== CÁC VẤN ĐỀ CẦN SỬA ===', ds
].join('\n');
return [{ json: { vong: d.vong, model: lap.model, prompt: prompt, so_ky_tu: prompt.length } }];
