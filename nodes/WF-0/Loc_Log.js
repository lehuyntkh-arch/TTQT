// Google Sheets giới hạn 50.000 ký tự mỗi ô: cắt ghi_chu còn 45.000 ký tự
return $input.all().filter(function (i) { return i.json._dich === 'log'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; const gc = String(o.ghi_chu || ''); if (gc.length > 45000) { o.ghi_chu = gc.slice(0, 45000) + ' ...[cat bot ' + (gc.length - 45000) + ' ky tu]'; } return { json: o }; });
