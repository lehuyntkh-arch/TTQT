// Mỗi dòng Findings cần ghi thành một item (cột khớp finding_id, status, y_kien_cv)
return $('So_Truoc_Ghi').first().json.ghi.map(function (r) { return { json: r }; });
