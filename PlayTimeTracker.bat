@echo off
:: Change directory to the folder where this batch file is located
cd /d "%~dp0"

:: Start the playtime tracker silently in the background using pythonw
start "" ".venv\Scripts\pythonw.exe" run.py
exit
