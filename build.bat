@echo off
setlocal
where bash >nul 2>nul || (echo Git Bash is required.& exit /b 1)
rem Share both interactive menus and command-line arguments with Git Bash.
bash "%~dp0build.sh" %*
exit /b %errorlevel%
