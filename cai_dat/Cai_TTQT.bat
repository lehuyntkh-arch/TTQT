@echo off
chcp 65001 >nul
title TTQT
rem Bam dup de cai hoac cap nhat. Can Docker Desktop. Tai rieng file nay cung chay duoc.
if exist "%~dp0cai.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cai.ps1" %*
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; $f=Join-Path $env:TEMP 'cai_ttqt.ps1'; Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/lehuyntkh-arch/TTQT/main/cai_dat/cai.ps1' -OutFile $f; & $f"
)
echo.
pause
