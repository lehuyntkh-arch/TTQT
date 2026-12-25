const assert = require('node:assert/strict');
const kiem = require('../giao_dien/may_chu/kiem_nhom');

const tao = (rule, package_id) => ['A', 'B'].map(k => ({ finding_id: 'TEST|' + rule + '|' + k, package_id, status: 'Mới' }));
const cap = tao('R12', 'HD1'), nguon = tao('R09|bang-chi-phi');
const chon = f => ({ ...f, status: 'Chấp nhận' });

assert.match(kiem(cap, [chon(cap[0])]), /R12/);
assert.equal(kiem(cap, cap.map(chon)), '');
assert.match(kiem(nguon, [chon(nguon[0])]), /nguồn/);
assert.match(kiem(nguon, nguon.map(chon)), /nguồn/);
assert.equal(kiem(nguon, [chon(nguon[1]), { ...nguon[0], status: 'Bỏ qua' }]), '');

// (a) Nhóm R12 chỉ có 1 dòng hợp lệ không bị chặn nhầm
const capDon = [{ finding_id: 'TEST|R12|DON', package_id: 'HD_DON', status: 'Mới' }];
assert.equal(kiem(capDon, [chon(capDon[0])]), '');

// (b) Nhóm R12 gồm 2 dòng khác status (Bỏ qua + Ý kiến riêng) bị chặn
assert.match(
  kiem(cap, [{ ...cap[0], status: 'Bỏ qua' }, { ...cap[1], status: 'Ý kiến riêng' }]),
  /R12/
);

// (c) Nhóm R09 có dấu phiên bản v1-...: cùng phiên bản hợp lệ; lệch phiên bản hoặc chọn 2 nguồn bị chặn
const nguonPhien = ['CP-1', 'CP-2'].map(k => ({ finding_id: 'TEST|R09|bang-chi-phi|v1-abc123-xyz789|' + k, package_id: 'CHUNG', status: 'Mới' }));
assert.equal(kiem(nguonPhien, [chon(nguonPhien[0]), { ...nguonPhien[1], status: 'Bỏ qua' }]), '');
assert.match(kiem(nguonPhien, nguonPhien.map(chon)), /nguồn/);
assert.match(
  kiem(nguonPhien, [{ finding_id: 'TEST|R09|bang-chi-phi|v1-cu0000-000000|CP-1', status: 'Chấp nhận' }, { ...nguonPhien[1], status: 'Bỏ qua' }]),
  /Phiên bản/
);
assert.match(
  kiem(nguonPhien, [{ finding_id: 'TEST|R09|bang-chi-phi|CP-1', status: 'Chấp nhận' }, { ...nguonPhien[1], status: 'Bỏ qua' }]),
  /Phiên bản/
);

console.log('Kiểm nhóm trước khi ghi: đạt 10 ca');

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
