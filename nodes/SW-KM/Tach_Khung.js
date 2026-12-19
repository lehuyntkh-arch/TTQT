// Mỗi loại khung một dòng để Ghi_Khung ghi (appendOrUpdate theo khoa).
return $input.first().json.rows.map(function (r) { return { json: r }; });
