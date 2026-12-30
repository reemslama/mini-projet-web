@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0compose.ps1" %*
