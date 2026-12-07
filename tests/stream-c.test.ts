import { expect } from "chai";
import * as ZXing from "../third_party/zxing-js.umd";

import {
    BaseLoggger,
    Html5QrcodeSupportedFormats,
    isValidHtml5QrcodeSupportedFormats,
    toHtml5QrcodeSupportedFormat
} from "../src/core";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeShim } from "../src/code-decoder";
import { BarcodeDetectorDelegate } from "../src/native-bar-code-detector";
import { ZXingHtml5QrcodeDecoder } from "../src/zxing-html5-qrcode-decoder";

/** Returns the formats the {@class Html5Qrcode} instance resolved. */
function resolvedFormats(formatsToSupport: Array<any>)
    : Array<Html5QrcodeSupportedFormats> {
    const container = document.createElement("div");
    container.id = "reader-stream-c";
    document.body.appendChild(container);
    try {
        const html5Qrcode = new Html5Qrcode(container.id);
        return (html5Qrcode as any).getSupportedFormats({ formatsToSupport });
    } finally {
        document.body.removeChild(container);
    }
}

describe("Issue #824 - formatsToSupport validation", () => {
    it("isValidHtml5QrcodeSupportedFormats accepts only numeric values", () => {
        expect(isValidHtml5QrcodeSupportedFormats(0)).to.be.true;
        expect(isValidHtml5QrcodeSupportedFormats(
            Html5QrcodeSupportedFormats.UPC_EAN_EXTENSION)).to.be.true;
        expect(isValidHtml5QrcodeSupportedFormats("QR_CODE")).to.be.false;
        expect(isValidHtml5QrcodeSupportedFormats("0")).to.be.false;
        expect(isValidHtml5QrcodeSupportedFormats(-1)).to.be.false;
        expect(isValidHtml5QrcodeSupportedFormats(1000)).to.be.false;
        expect(isValidHtml5QrcodeSupportedFormats(undefined)).to.be.false;
        expect(isValidHtml5QrcodeSupportedFormats(null)).to.be.false;
    });

    it("toHtml5QrcodeSupportedFormat converts names and keeps values", () => {
        expect(toHtml5QrcodeSupportedFormat("DATA_MATRIX"))
            .to.equal(Html5QrcodeSupportedFormats.DATA_MATRIX);
        expect(toHtml5QrcodeSupportedFormat(Html5QrcodeSupportedFormats.QR_CODE))
            .to.equal(Html5QrcodeSupportedFormats.QR_CODE);
        expect(toHtml5QrcodeSupportedFormat("data_matrix")).to.be.undefined;
        expect(toHtml5QrcodeSupportedFormat("random")).to.be.undefined;
        expect(toHtml5QrcodeSupportedFormat("toString")).to.be.undefined;
        expect(toHtml5QrcodeSupportedFormat(1000)).to.be.undefined;
        expect(toHtml5QrcodeSupportedFormat({})).to.be.undefined;
    });

    it("normalizes string enum names to numeric values", () => {
        expect(resolvedFormats(["DATA_MATRIX"]))
            .to.deep.equal([Html5QrcodeSupportedFormats.DATA_MATRIX]);
    });

    it("supports mixed lists, ignores invalid entries and dedupes", () => {
        expect(resolvedFormats([
            "QR_CODE",
            Html5QrcodeSupportedFormats.EAN_13,
            "random",
            42,
            Html5QrcodeSupportedFormats.QR_CODE,
            "EAN_13"
        ])).to.deep.equal([
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.EAN_13
        ]);
    });

    it("still throws when no entry is valid", () => {
        expect(() => resolvedFormats(["random", 42])).to.throw(
            "None of formatsToSupport match supported values.");
    });

    it("constructor accepts string formats", () => {
        const container = document.createElement("div");
        container.id = "reader-stream-c-ctor";
        document.body.appendChild(container);
        try {
            expect(() => new Html5Qrcode(container.id, {
                formatsToSupport: ["DATA_MATRIX" as any],
                verbose: false
            })).to.not.throw();
        } finally {
            document.body.removeChild(container);
        }
    });
});

describe("Issue #824 - Html5QrcodeShim BarcodeDetector fallback", () => {
    let hadBarcodeDetector: boolean;
    let originalBarcodeDetector: any;

    beforeEach(() => {
        hadBarcodeDetector = "BarcodeDetector" in window;
        originalBarcodeDetector = (window as any).BarcodeDetector;
        // Mimics the browser behavior for an empty list of formats.
        class FakeBarcodeDetector {
            constructor(options: { formats: Array<string> }) {
                if (options.formats.length === 0) {
                    throw new TypeError("Hint option provided, but is empty.");
                }
            }
        }
        (window as any).BarcodeDetector = FakeBarcodeDetector;
        (global as any).BarcodeDetector = FakeBarcodeDetector;
    });

    afterEach(() => {
        if (hadBarcodeDetector) {
            (window as any).BarcodeDetector = originalBarcodeDetector;
        } else {
            delete (window as any).BarcodeDetector;
        }
        delete (global as any).BarcodeDetector;
    });

    it("isAnyFormatSupported checks the BarcodeDetector format map", () => {
        expect(BarcodeDetectorDelegate.isAnyFormatSupported(
            [Html5QrcodeSupportedFormats.QR_CODE])).to.be.true;
        expect(BarcodeDetectorDelegate.isAnyFormatSupported([
            Html5QrcodeSupportedFormats.RSS_14,
            Html5QrcodeSupportedFormats.DATA_MATRIX])).to.be.true;
        expect(BarcodeDetectorDelegate.isAnyFormatSupported([
            Html5QrcodeSupportedFormats.RSS_14,
            Html5QrcodeSupportedFormats.MAXICODE])).to.be.false;
        expect(BarcodeDetectorDelegate.isAnyFormatSupported([])).to.be.false;
    });

    it("uses BarcodeDetector when a requested format is supported", () => {
        const shim = new Html5QrcodeShim(
            [Html5QrcodeSupportedFormats.QR_CODE],
            /* useBarCodeDetectorIfSupported= */ true,
            /* verbose= */ false,
            new BaseLoggger(false));
        expect((shim as any).primaryDecoder)
            .to.be.instanceOf(BarcodeDetectorDelegate);
        expect((shim as any).secondaryDecoder)
            .to.be.instanceOf(ZXingHtml5QrcodeDecoder);
    });

    it("falls back to ZXing when no requested format is supported", () => {
        const warnings: Array<string> = [];
        const logger = new BaseLoggger(false);
        logger.warn = (message: string) => { warnings.push(message); };
        let shim: Html5QrcodeShim | undefined;
        expect(() => {
            shim = new Html5QrcodeShim(
                [Html5QrcodeSupportedFormats.RSS_14],
                /* useBarCodeDetectorIfSupported= */ true,
                /* verbose= */ false,
                logger);
        }).to.not.throw();
        expect((shim as any).primaryDecoder)
            .to.be.instanceOf(ZXingHtml5QrcodeDecoder);
        expect((shim as any).secondaryDecoder).to.be.undefined;
        expect(warnings.some((w) => w.includes("BarcodeDetector"))).to.be.true;
    });
});

/**
 * Renders {@code text} as a QR code into a canvas-like object that is enough
 * for ZXing's HTMLCanvasElementLuminanceSource (jsdom has no 2D context).
 */
function createQrCanvas(text: string): HTMLCanvasElement {
    const size = 120;
    const bitMatrix = new (ZXing as any).QRCodeWriter().encode(
        text, (ZXing as any).BarcodeFormat.QR_CODE, size, size, new Map());
    const width = bitMatrix.getWidth();
    const height = bitMatrix.getHeight();
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const value = bitMatrix.get(x, y) ? 0 : 255;
            const offset = (y * width + x) * 4;
            data[offset] = value;
            data[offset + 1] = value;
            data[offset + 2] = value;
            data[offset + 3] = 255;
        }
    }
    return {
        width: width,
        height: height,
        getContext: () => ({
            getImageData: () => ({ data: data, width: width, height: height })
        })
    } as unknown as HTMLCanvasElement;
}

describe("Issue #435 - QrcodeResult.rawBytes", () => {
    const formats = [Html5QrcodeSupportedFormats.QR_CODE];

    it("ZXing decoder populates rawBytes for a real QR code", async () => {
        const decoder = new ZXingHtml5QrcodeDecoder(
            formats, false, new BaseLoggger(false));
        const result = await decoder.decodeAsync(
            createQrCanvas("html5-qrcode"));
        expect(result.text).to.equal("html5-qrcode");
        expect(result.format!.format)
            .to.equal(Html5QrcodeSupportedFormats.QR_CODE);
        expect(result.rawBytes).to.be.instanceOf(Uint8Array);
        expect(result.rawBytes!.length).to.be.greaterThan(0);
    });

    it("rawBytes is undefined when ZXing returns no raw bytes", () => {
        const decoder = new ZXingHtml5QrcodeDecoder(
            formats, false, new BaseLoggger(false));
        const getRawBytes = (decoder as any).getRawBytes.bind(decoder);
        expect(getRawBytes({ getRawBytes: () => null })).to.be.undefined;
        expect(getRawBytes({ getRawBytes: () => undefined })).to.be.undefined;
        expect(getRawBytes({})).to.be.undefined;
        expect(getRawBytes(null)).to.be.undefined;
        const bytes = new Uint8Array([1, 2, 3]);
        expect(getRawBytes({ getRawBytes: () => bytes })).to.equal(bytes);
    });
});

describe("Issue #669 - experimentalFeatures.tryHarder", () => {
    const formats = [Html5QrcodeSupportedFormats.QR_CODE];

    function tryHarderHint(decoder: ZXingHtml5QrcodeDecoder): any {
        return (decoder as any).hints.get(ZXing.DecodeHintType.TRY_HARDER);
    }

    function decoderOf(html5Qrcode: Html5Qrcode): ZXingHtml5QrcodeDecoder {
        const shim = (html5Qrcode as any).qrcode;
        // In jsdom BarcodeDetector is not available, so zxing-js is primary.
        expect(shim.primaryDecoder).to.be.instanceOf(ZXingHtml5QrcodeDecoder);
        return shim.primaryDecoder;
    }

    it("ZXing decoder doesn't set TRY_HARDER by default", () => {
        const decoder = new ZXingHtml5QrcodeDecoder(
            formats, false, new BaseLoggger(false));
        expect(tryHarderHint(decoder)).to.equal(false);
    });

    it("ZXing decoder sets TRY_HARDER when enabled", () => {
        const decoder = new ZXingHtml5QrcodeDecoder(
            formats, false, new BaseLoggger(false), /* tryHarder= */ true);
        expect(tryHarderHint(decoder)).to.equal(true);
    });

    it("Html5Qrcode plumbs the flag through to the ZXing decoder", () => {
        const container = document.createElement("div");
        container.id = "reader-stream-c-669";
        document.body.appendChild(container);
        try {
            expect(tryHarderHint(decoderOf(
                new Html5Qrcode(container.id)))).to.equal(false);
            expect(tryHarderHint(decoderOf(
                new Html5Qrcode(container.id, { verbose: false }))))
                .to.equal(false);
            expect(tryHarderHint(decoderOf(new Html5Qrcode(container.id, {
                verbose: false,
                experimentalFeatures: { tryHarder: true }
            })))).to.equal(true);
        } finally {
            document.body.removeChild(container);
        }
    });
});
