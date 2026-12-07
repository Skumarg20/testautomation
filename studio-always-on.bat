@echo off
REM  Keeps the local Test Studio (http://127.0.0.1:8778) running: started at Windows logon by the scheduled
REM  task "MargBooks Test Studio (local)" (hidden, through studio-always-on.vbs). If the Studio stops or crashes
REM  it is started again after 10 s; if one is already running nothing second is started.
REM  Log: logs\studio-local.log.   Stop for good: schtasks /End /TN "MargBooks Test Studio (local)" and close
REM  the python process, or disable the task in Task Scheduler.
cd /d "%~dp0"
call "%~dp0_start.bat"
if errorlevel 1 exit /b 1
:loop
curl -s -m 3 http://127.0.0.1:8778/healthz >nul 2>&1
if errorlevel 1 goto start
timeout /t 30 /nobreak >nul
goto loop
:start
echo [%date% %time%] starting the Studio>> "%~dp0logs\studio-local.log"
python -m ui_studio.server >> "%~dp0logs\studio-local.log" 2>&1
echo [%date% %time%] the Studio stopped (exit %errorlevel%); starting again in 10 s>> "%~dp0logs\studio-local.log"
timeout /t 10 /nobreak >nul
goto loop
