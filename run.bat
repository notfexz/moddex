@echo off
echo Starting Frida injection for Scary Baboon...
echo.

frida -U -l frida-il2cpp-bridge.js -l fexzd_menu.ts "Scary Baboon"

echo.
echo Frida script execution completed.
echo.
pause
echo Closing...