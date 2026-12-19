@echo off
echo Starting Frida injection for Tactical Tag...
echo.

frida -U -l frida-il2cpp-bridge.js -l fexzd_menu.ts "Tactical Tag"

echo.
echo Frida script execution completed.
echo.
pause
echo Closing...