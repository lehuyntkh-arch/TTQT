return $input.all().filter(function (i) { return i.json._dich === 'log'; }).map(function (i) { const o = Object.assign({}, i.json); delete o._dich; return { json: o }; });
