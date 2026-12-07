#!/bin/bash
## Test Script

echo 'Initiating test script.'

# Compiled sources under output/tests/src require the vendored ZXing build via
# a relative path ('../third_party/zxing-js.umd'), which tsc does not copy.
mkdir -p ./output/tests
cp -R ./third_party ./output/tests/third_party

mocha -r tsconfig-paths/register \
    -r jsdom-global/register \
    --timeout 200000 \
    output/tests/**/*.test.js \
    output/tests/tests/ui/scanner/*.test.js
TEST_EXIT_CODE=$?

# Cleanup.
echo 'Cleaning up test artifacts'
rm -Rf ./output

# Propagate the mocha result so failures are not masked by the cleanup step.
exit $TEST_EXIT_CODE
