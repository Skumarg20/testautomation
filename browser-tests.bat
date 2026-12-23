@echo off
cd /d "%~dp0"
call "%~dp0_start.bat"
if errorlevel 1 ( pause & exit /b 1 )
python -m pytest backend\tests\browser -v -c NUL --no-header
pause
