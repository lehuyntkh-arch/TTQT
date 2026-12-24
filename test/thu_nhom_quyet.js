const assert = require('node:assert/strict');
const kiem = require('../giao_dien/may_chu/kiem_nhom');
const tao = (rule, package_id) => ['A', 'B'].map(k => ({ finding_id: 'TEST|' + rule + '|' + k, package_id, status: 'Mới' }));
const cap = tao('R12', 'HD1'), nguon = tao('R09|bang-chi-phi');
const chon = f => ({ ...f, status: 'Chấp nhận' });
assert.match(kiem(cap, [chon(cap[0])]), /R12/);
assert.equal(kiem(cap, cap.map(chon)), '');
assert.match(kiem(nguon, [chon(nguon[0])]), /nguồn/);
assert.match(kiem(nguon, nguon.map(chon)), /nguồn/);
assert.equal(kiem(nguon, [chon(nguon[1]), {...nguon[0], status: 'Bỏ qua'}]), '');
console.log('Kiểm nhóm trước khi ghi: đạt 5 ca');

// Hai phiên ghi đồng thời cùng hồ sơ mẫu chỉ được chép một lần.
const fs = require('node:fs'), path = require('node:path');
const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ttqt-nhom-'));
(async function () {
  const kho = require('../giao_dien/may_chu/kho')(tmp);
  const hs = require('../giao_dien/may_chu/ho_so')(kho, {}, path.resolve(__dirname, '../giao_dien'));
  const H = require('../giao_dien/mau/ho_so_mau.json');
  const id = H.findings.find(f => !/\|R12\||\|bang-chi-phi\|/.test(f.finding_id)).finding_id;
  const u = { ten: 'test', ho_ten: 'TEST' };
  hs.quyet(u, H.did, { g: id, quyet: { ids: [id], status: 'Bỏ qua' } });
  const kq = await Promise.allSettled([hs.ghi(u, H.did), hs.ghi(u, H.did)]);
  assert.equal(kq[0].value.da_ghi, 1);
  assert.match(kq[1].reason.message, /đang được ghi/);
  console.log('Chặn ghi trùng hai phiên: đạt');
})().finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
