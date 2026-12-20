// Dòng Run_Log: mỗi lần gọi Gemini (AI1, AI2 từng vòng: token, khóa miễn phí/trả phí, lý do khóa miễn phí lỗi) và một dòng tổng.
return $('Ket_Thuc').first().json.log.map(function (r) { return { json: r }; });
