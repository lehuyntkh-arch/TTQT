// Báo cáo kiểm toán (kiểm toán độc lập, Kiểm toán nhà nước) hoặc kết luận thanh tra (doc_group KIEM_TOAN): đọc thêm một lượt bằng MODEL_MANH
// (Gemini_Boc_KT) để chép bảng chi tiết kết quả kiểm toán từng dòng chi phí, công nợ theo hợp đồng, tài sản, nguồn vốn, ý kiến, kiến nghị (người dùng chốt 16/12/2026).
// Báo cáo kiểm toán là nguồn số liệu riêng, chép trung thực; không lấy số của chủ đầu tư bù vào. Config BOC_KIEM_TOAN = khong để tắt.
const j = JSON.parse(JSON.stringify($input.first().json || {}));
const ctx = j.ctx || {};
const cfg = ctx.cfg || {};
const d = j.data || null;
const tat = /^(khong|tat|0|false)$/i.test(String(cfg.BOC_KIEM_TOAN || '').trim());
// Báo cáo kết quả kiểm tra công tác nghiệm thu không phải báo cáo kiểm toán quyết toán
const laNT = d && (d.loai_ho_so === 'nghiem_thu' || d.nghiem_thu || /nghiệm thu/i.test(String(d.trich_yeu || '')));
j._kt = !!(d && !j.loi && !tat && d.doc_group === 'KIEM_TOAN' && !laNT && /\.(pdf|docx)$/i.test(String(ctx.ten_file || '')));
if (!j._kt) { delete j._kt; return [{ json: j }]; }
const bin = ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary;
return [{ json: j, binary: bin }];
