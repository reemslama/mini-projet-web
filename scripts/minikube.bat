@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0minikube.ps1" %*
