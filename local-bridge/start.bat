@echo off
title I^&C Guide Local Modbus Bridge
echo ====================================
echo  I^&C GUIDE LOCAL MODBUS BRIDGE
echo ====================================
echo.
echo Installing node packages...
call npm install
echo.
echo Starting bridge connection agent...
:loop
node bridge.js
echo.
echo Bridge disconnected or stopped. Restarting in 5 seconds...
timeout /t 5 >nul
goto loop
