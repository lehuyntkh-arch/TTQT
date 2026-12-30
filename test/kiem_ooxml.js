// Kiểm cấu trúc file Office tự dựng (dùng chung: test/chay_wfc.js, test/thu_sw_kt.js)
const path = require('path');
// Kiểm cấu trúc Word (file Word mở báo "found a problem with its contents" khi bảng sai lồng thẻ): w:tr chỉ nằm trong w:tbl, w:tc chỉ trong w:tr,
// w:p không chứa w:p/w:tbl, mỗi w:tr có ít nhất một w:tc, mỗi w:tc kết thúc bằng w:p
const kiemWord = function (xml) {
  const loi = [], st = [], re = /<(\/?)(w:(?:tbl|tr|tc|p))(?=[\s>\/])[^>]*?(\/?)>/g; let m;
  const cha = { 'w:tr': ['w:tbl'], 'w:tc': ['w:tr'] };
  while ((m = re.exec(xml)) && loi.length < 5) {
    const ten = m[2];
    if (m[1]) { const o = st.pop(); if (!o || o.ten !== ten) { loi.push('đóng ' + ten + ' sai chỗ'); break; }
      if (ten === 'w:tr' && !o.tc) loi.push('dòng bảng không có ô (vị trí ' + o.i + ')');
      if (ten === 'w:tc' && o.cuoi !== 'w:p') loi.push('ô bảng không kết thúc bằng đoạn (vị trí ' + o.i + ')');
      if (st.length) st[st.length - 1].cuoi = ten; continue; }
    const tren = st.length ? st[st.length - 1].ten : 'body';
    if (cha[ten] && cha[ten].indexOf(tren) < 0) loi.push(ten + ' nằm trong ' + tren + ' (vị trí ' + m.index + ')');
    if (ten === 'w:tbl' && tren === 'w:p' || ten === 'w:p' && tren === 'w:p') loi.push(ten + ' nằm trong w:p (vị trí ' + m.index + ')');
    if (ten === 'w:tc' && tren === 'w:tr') st[st.length - 1].tc = true;
    if (m[3]) { if (st.length) st[st.length - 1].cuoi = ten; if (ten === 'w:tr') loi.push('dòng bảng rỗng <w:tr/> (vị trí ' + m.index + ')'); continue; }
    st.push({ ten: ten, i: m.index });
  }
  return loi;
};
// Kiểm gói OOXML (.docx, .xlsx): mọi phần có kiểu trong [Content_Types].xml, Override trỏ phần có thật, quan hệ trỏ phần có thật,
// thuộc tính tùy chỉnh (docProps/custom.xml) đúng chuẩn: pid duy nhất từ 2, có fmtid, tên không trùng (Excel/Word mở được, chốt 17/12/2026)
const kiemGoi = function (z) {
  const loi = [], ten = Object.keys(z.files).filter(function (n) { return !z.files[n].dir; });
  const ct = z.file('[Content_Types].xml') ? z.file('[Content_Types].xml').asText() : '';
  if (!ct) return ['thiếu [Content_Types].xml'];
  const def = {}, ov = {};
  (ct.match(/<Default\b[^>]*>/g) || []).forEach(function (d) { def[(d.match(/Extension="([^"]+)"/) || [])[1].toLowerCase()] = 1; });
  (ct.match(/<Override\b[^>]*>/g) || []).forEach(function (o) { const pn = (o.match(/PartName="([^"]+)"/) || [])[1]; ov[pn] = 1; if (ten.indexOf(pn.replace(/^\//, '')) < 0) loi.push('Override trỏ phần không có: ' + pn); });
  ten.forEach(function (n) { if (n === '[Content_Types].xml') return; const e = (n.match(/\.([^./]+)$/) || [])[1]; if (!ov['/' + n] && !(e && def[e.toLowerCase()])) loi.push('phần không có kiểu: ' + n); });
  ten.filter(function (n) { return /\.rels$/.test(n); }).forEach(function (rn) {
    const goc = rn.replace(/_rels\/[^/]*\.rels$/, ''), x = z.file(rn).asText(), ids = {};
    (x.match(/<Relationship\b[^>]*>/g) || []).forEach(function (r) {
      const id = (r.match(/\sId="([^"]+)"/) || [])[1]; if (ids[id]) loi.push(rn + ': Id trùng ' + id); ids[id] = 1;
      if (/TargetMode="External"/.test(r)) return;
      let t = (r.match(/Target="([^"]+)"/) || [])[1] || '';
      t = t.charAt(0) === '/' ? t.slice(1) : path.posix.normalize(goc + t);
      if (ten.indexOf(t) < 0) loi.push(rn + ': quan hệ trỏ phần không có ' + t);
    });
  });
  const cx = z.file('docProps/custom.xml');
  if (cx) {
    const x = cx.asText(), pid = {}, tn = {};
    if (!/<(?:\w+:)?Properties\b[^>]*xmlns(?::\w+)?="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/custom-properties"/.test(x)) loi.push('custom.xml sai không gian tên');
    (x.match(/<(?:\w+:)?property\b[^>]*>/g) || []).forEach(function (p) {
      const id = +((p.match(/\spid="(\d+)"/) || [])[1] || 0), n = (p.match(/\sname="([^"]*)"/) || [])[1];
      if (id < 2 || pid[id]) loi.push('custom.xml pid sai/trùng ' + id); pid[id] = 1;
      if (!/fmtid="\{D5CDD505-2E9C-101B-9397-08002B2CF9AE\}"/.test(p)) loi.push('custom.xml thiếu fmtid');
      if (tn[n]) loi.push('custom.xml trùng tên ' + n); tn[n] = 1;
    });
  }
  return loi;
};
module.exports = { kiemWord: kiemWord, kiemGoi: kiemGoi };
