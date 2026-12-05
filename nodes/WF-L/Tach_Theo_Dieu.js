const out = [];
const files = $('Tai_File').all();
$input.all().forEach((it, i) => {
  const raw = it.json.data || it.json.content?.parts?.[0]?.text || '';
  if (!raw) return;
  const name = files[i]?.binary?.data?.fileName || 'khong_ro';
  const so_hieu = name.replace(/\.[^.]+$/, '');
  const text = String(raw).normalize('NFC').replace(/\r/g, '');

  // 1) Tách phần thân (đến 'Nơi nhận') và phần đuôi (mẫu biểu, phụ lục)
  const cut = text.search(/\n\s*\|?\s*Nơi nhận\s*:/);
  const body = cut > 0 ? text.slice(0, cut) : text;
  const tail = cut > 0 ? text.slice(cut) : '';

  // 2) Thân: tách theo Điều, bỏ tiêu đề Chương dính ở cuối
  body.split(/\n(?=\s*Điều\s+\d+[a-z]?\.)/).forEach(p => {
    const t = p.trim();
    const m = t.match(/^Điều\s+(\d+[a-z]?)\.\s*([^\n]*)/);
    if (!m) return;
    const noi_dung = t.replace(/\n\s*Chương\s+[IVXL]+[\s\S]*$/, '').trim();
    out.push({ json: { so_hieu, dieu: m[1], tieu_de_dieu: m[2],
      noi_dung: noi_dung.slice(0, 45000), trang_thai: 'hien_hanh', source_file: name } });
  });

  // 3) Đuôi: mỗi mẫu biểu 'Mẫu số NN/QTDA' một dòng
  const seen = {};
  tail.split(/\n(?=Mẫu số\s+\d+(?:\.\w)?\/\w+\s*\n)/).forEach(p => {
    const t = p.trim();
    const m = t.match(/^Mẫu số\s+(\d+(?:\.\w)?\/\w+)/);
    if (!m) return;
    seen[m[1]] = (seen[m[1]] || 0) + 1;
    const suffix = seen[m[1]] > 1 ? '-' + seen[m[1]] : '';
    out.push({ json: { so_hieu, dieu: 'Mau-' + m[1] + suffix,
      tieu_de_dieu: 'Mẫu số ' + m[1], noi_dung: t.slice(0, 45000),
      trang_thai: 'hien_hanh', source_file: name } });
  });
});
return out;