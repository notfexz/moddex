@echo off
echo Starting Frida injection for Bwah...
echo.

frida -U -l frida-il2cpp-bridge.js -l fexzd_menu.ts "Bwah"

echo.
echo Frida script execution completed.
echo.
pause
echo Closing...