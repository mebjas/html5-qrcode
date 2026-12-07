const path = require("path");

module.exports = {
    // bundling mode
    mode: "production",
    // entry files
    entry: "./src/index.ts",
    // output bundles (location)
    output: {
        path: path.resolve( __dirname, "dist" ),
        filename: "html5-qrcode.min.js",
        // Assign the library to `window` explicitly (instead of a top-level
        // `var`) so the bundle also works when loaded via dynamic `import()`,
        // where top-level `var` declarations are module scoped (#539).
        library: {
            name: "__Html5QrcodeLibrary__",
            type: "window",
        },
    },
    // file resolutions
    resolve: {
        extensions: [ ".ts", ".js" ],
        // Source files import siblings with explicit ".js" extensions so that
        // the native ESM output (dist/esm) resolves in browsers (#840).
        extensionAlias: {
            ".js": [ ".ts", ".js" ],
        },
    },
    target: "web",
    module: {
        rules: [
            {
                test: /\.tsx?/,
                use: "ts-loader",
                exclude: /node_modules/,
            },
        ]
    },
    optimization: {
        minimize: true,
        usedExports: true
    }
};
