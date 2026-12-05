// Dòng mới cần ghi vào Khoi_Luong (dòng cũ đã xóa)
return $('Dung_Khoi_Luong').all().filter(function (i) { return i.json._dich === 'kl'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
