@echo off
echo Starting Frida injection for Tactical Tag...
echo.

frida -U -f com.tacticalV28 -l android\agent.js

echo.
echo Frida script execution completed.
echo.
pause
echo Closing...