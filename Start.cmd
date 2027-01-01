@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\python.exe" (
    "runtime\python.exe" -B run.py
    if errorlevel 1 pause
    exit /b
)
where py >nul 2>&1
if errorlevel 1 (
    set "PYTHON=python"
) else (
    set "PYTHON=py -3"
)
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3, 11))"
if errorlevel 1 (
    echo Running from source requires Python 3.11 or newer.
    echo For the installer see https://github.com/samielbahat/Nairox/releases
    pause
    exit /b 1
)
%PYTHON% build.py
if errorlevel 1 (
    pause
    exit /b 1
)
%PYTHON% run.py
if errorlevel 1 pause
