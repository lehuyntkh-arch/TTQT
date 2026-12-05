// Gắn lại file PDF (Tai_File) cho Gemini_Boc_Mau đọc bộ mẫu biểu
return [{ json: $input.first().json, binary: ($('Ghep_PDF_Trang_Dau').isExecuted ? $('Ghep_PDF_Trang_Dau') : $('Tai_File')).first().binary }];
