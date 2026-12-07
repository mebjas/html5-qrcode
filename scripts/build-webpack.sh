#!/bin/bash
## Build Script
# Fail fast: if webpack fails, do not produce a partial html5-qrcode.min.js.
set -euo pipefail

echo 'Initiating webpack build sequence.'

export NODE_OPTIONS=--openssl-legacy-provider

webpack

## Validate the bundle, prepend the version banner and append
## 'webpack_append_data.min.js' to make classes global to be backwards
## compatible.
node scripts/finalize-umd.js

echo 'Webpack building done.'
