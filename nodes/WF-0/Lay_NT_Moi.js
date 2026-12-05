// Dòng mới cần ghi vào Nghiem_Thu (dòng cũ đã xóa)
return $('Dung_Khoi_Luong').all().filter(function (i) { return i.json._dich === 'nt'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
