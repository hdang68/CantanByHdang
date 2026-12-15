@echo off
chcp 65001 >nul
title Catan Online
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_online.ps1"
