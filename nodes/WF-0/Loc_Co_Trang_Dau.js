// Cờ file lớn: cờ bỏ qua/cần tách trang (_dich flag) và cờ 'chỉ bóc tách N trang đầu' gắn kèm file đưa đi đọc (_co)
return $input.all().filter(function (i) { return i.json._dich === 'flag' || i.json._co; }).map(function (i) { const o = Object.assign({}, i.json._dich === 'flag' ? i.json : i.json._co); delete o._dich; return { json: o }; });
