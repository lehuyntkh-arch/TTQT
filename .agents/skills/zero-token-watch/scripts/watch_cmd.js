#!/usr/bin/env node
// Script watcher 0-token đa nền tảng (Node.js >= 20, không thư viện ngoài).
// Chạy lặp một lệnh kiểm tra trạng thái, phát hiện hoàn tất/lỗi/kẹt/timeout,
// chỉ in DUY NHẤT 1 bản tóm tắt gọn (<= max-lines) rồi thoát:
//   0   = khớp --done-regex (hoặc lệnh thoát 0 khi không truyền --done-regex)
//   1   = khớp --fail-regex hoặc lỗi tham số
//   124 = hết thời gian (--timeout)
'use strict';

const { spawnSync } = require('child_process');

function parseArgs(argv) {
  const opts = {
    cmd: '',
    interval: 15,
    timeout: 600,
    doneRegex: null,
    failRegex: null,
    maxStall: 20,
    maxLines: 30,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error('Thiếu giá trị cho cờ ' + a);
      return argv[++i];
    };
    if (a === '--cmd') opts.cmd = next();
    else if (a === '--interval') opts.interval = Math.max(1, Number(next()));
    else if (a === '--timeout') opts.timeout = Math.max(1, Number(next()));
    else if (a === '--done-regex') opts.doneRegex = new RegExp(next());
    else if (a === '--fail-regex') opts.failRegex = new RegExp(next());
    else if (a === '--max-stall') opts.maxStall = Math.max(2, Number(next()));
    else if (a === '--max-lines') opts.maxLines = Math.max(5, Math.min(40, Number(next())));
    else if (a === '--help' || a === '-h') {
      console.log('Cách dùng: node watch_cmd.js --cmd "<lệnh>" [--interval 15] [--timeout 600] [--done-regex "<re>"] [--fail-regex "<re>"] [--max-stall 20] [--max-lines 30]');
      process.exit(0);
    } else {
      throw new Error('Cờ không hỗ trợ: ' + a);
    }
  }
  if (!opts.cmd.trim()) throw new Error('Bắt buộc truyền --cmd "<lệnh kiểm tra>"');
  if (!Number.isFinite(opts.interval) || !Number.isFinite(opts.timeout)) {
    throw new Error('--interval và --timeout phải là số hợp lệ');
  }
  return opts;
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function printSummary(opts, status, code, polls, elapsedSec, stallCount, lastOut, exitStatus) {
  const header = [
    `[WATCH ${status}] mã_thoát=${code} số_lần_kiểm=${polls} thời_gian=${elapsedSec}s` +
      (stallCount >= opts.maxStall ? ` (CẢNH BÁO: đầu ra lặp ${stallCount} lần liên tiếp)` : ''),
    `Lệnh: ${opts.cmd.slice(0, 140)}`,
    `Exit lệnh kiểm cuối: ${exitStatus === null ? 'n/a' : exitStatus}`,
    '--- Đầu ra cuối (đã cắt gọn) ---',
  ];
  const budget = Math.max(1, opts.maxLines - header.length);
  const rawLines = (lastOut || '(không có đầu ra)').split(/\r?\n/).filter((l) => l.length > 0);
  const tail = rawLines.length > budget
    ? [`... (bỏ ${rawLines.length - budget + 1} dòng đầu)`, ...rawLines.slice(-(budget - 1))]
    : rawLines;
  console.log(header.concat(tail).slice(0, opts.maxLines).join('\n'));
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error('[WATCH LỖI THAM SỐ] ' + err.message);
    process.exit(1);
  }

  const start = Date.now();
  const deadline = start + opts.timeout * 1000;
  let polls = 0;
  let prevOut = null;
  let stallCount = 0;
  let lastOut = '';
  let lastStatus = null;

  while (true) {
    polls++;
    const res = spawnSync(opts.cmd, {
      shell: true,
      encoding: 'utf8',
      timeout: Math.max(5000, Math.min(30000, opts.timeout * 1000)),
      maxBuffer: 1024 * 1024,
    });
    const combined = [res.stdout || '', res.stderr || ''].join('\n').trim();
    lastOut = combined;
    lastStatus = res.status;

    if (prevOut !== null && combined === prevOut) stallCount++;
    else stallCount = 1;
    prevOut = combined;

    const elapsedSec = Math.round((Date.now() - start) / 1000);

    if (opts.failRegex && opts.failRegex.test(combined)) {
      printSummary(opts, 'THẤT BẠI', 1, polls, elapsedSec, stallCount, lastOut, lastStatus);
      process.exit(1);
    }
    if (opts.doneRegex) {
      if (opts.doneRegex.test(combined)) {
        printSummary(opts, 'HOÀN TẤT', 0, polls, elapsedSec, stallCount, lastOut, lastStatus);
        process.exit(0);
      }
    } else if (res.status === 0) {
      printSummary(opts, 'HOÀN TẤT', 0, polls, elapsedSec, stallCount, lastOut, lastStatus);
      process.exit(0);
    }

    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      printSummary(opts, 'HẾT THỜI GIAN', 124, polls, elapsedSec, stallCount, lastOut, lastStatus);
      process.exit(124);
    }
    await sleepMs(Math.min(opts.interval * 1000, remainingMs));
  }
}

main();
