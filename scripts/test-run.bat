@ECHO OFF
:: This is a script for running tests on Windows OS.

ECHO Initiating test script.

:: Compiled sources under output\tests\src require the vendored ZXing build via
:: a relative path ('../third_party/zxing-js.umd'), which tsc does not copy.
xcopy /E /I /Y third_party output\tests\third_party > NUL

call mocha -r tsconfig-paths/register -r jsdom-global/register --timeout 200000 output/tests/**/*.test.js output/tests/tests/ui/scanner/*.test.js
SET TEST_EXIT_CODE=%ERRORLEVEL%

:: Cleanup
ECHO Cleaning up test artifacts

rmdir /s /q .\\output

:: Propagate the mocha result so failures are not masked by the cleanup step.
EXIT /B %TEST_EXIT_CODE%
