import { expect } from "chai";

import * as Html5QrcodeLibrary from "../src/index";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeScanner } from "../src/html5-qrcode-scanner";
import {
    BaseUiElementFactory,
    PublicUiElementIdAndClasses
} from "../src/ui/scanner/base";

describe("Issue #799 - Public UI element exports", () => {
    it("exports PublicUiElementIdAndClasses from the package root", () => {
        expect(Html5QrcodeLibrary.PublicUiElementIdAndClasses)
            .eq(PublicUiElementIdAndClasses);
        expect(Html5QrcodeLibrary.PublicUiElementIdAndClasses
            .CAMERA_START_BUTTON_ID).eq("html5-qrcode-button-camera-start");
    });

    it("exports BaseUiElementFactory from the package root", () => {
        expect(Html5QrcodeLibrary.BaseUiElementFactory)
            .eq(BaseUiElementFactory);
        const element = Html5QrcodeLibrary.BaseUiElementFactory
            .createElement<HTMLDivElement>("div", "test-id");
        expect(element.id).eq("test-id");
    });
});

describe("Issue #843 / #598 - Ids on placeholder images and paused UI", () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = "reader-843";
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("assigns public id and class to the camera scan image", () => {
        const scanner = new Html5QrcodeScanner(
            "reader-843", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});
        const scannerInternal = scanner as unknown as {
            insertCameraScanImageToScanRegion: () => void;
            cameraScanImage: HTMLImageElement | null;
        };
        scannerInternal.insertCameraScanImageToScanRegion();

        const image = scannerInternal.cameraScanImage!;
        expect(image).to.not.be.null;
        expect(image.id).eq(PublicUiElementIdAndClasses.CAMERA_SCAN_IMAGE_ID);
        expect(image.id).eq("html5-qrcode-img-camera-scan");
        expect(image.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });

    it("assigns public id and class to the file scan image", () => {
        const scanner = new Html5QrcodeScanner(
            "reader-843", { fps: 10, rememberLastUsedCamera: false }, false);
        scanner.render(() => {}, () => {});
        const scannerInternal = scanner as unknown as {
            insertFileScanImageToScanRegion: () => void;
            fileScanImage: HTMLImageElement | null;
        };
        scannerInternal.insertFileScanImageToScanRegion();

        const image = scannerInternal.fileScanImage!;
        expect(image).to.not.be.null;
        expect(image.id).eq(PublicUiElementIdAndClasses.FILE_SCAN_IMAGE_ID);
        expect(image.id).eq("html5-qrcode-img-file-scan");
        expect(image.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });

    it("assigns public id and class to the scanner paused UI", () => {
        const html5Qrcode = new Html5Qrcode("reader-843");
        const root = document.createElement("div");
        container.appendChild(root);
        (html5Qrcode as unknown as {
            createScannerPausedUiElement: (root: HTMLElement) => void;
        }).createScannerPausedUiElement(root);

        const pausedUi = root.querySelector(
            `#${PublicUiElementIdAndClasses.SCANNER_PAUSED_UI_ID}`);
        expect(pausedUi).to.not.be.null;
        expect(pausedUi!.id).eq("html5-qrcode-scanner-paused");
        expect(pausedUi!.classList.contains(
            PublicUiElementIdAndClasses.ALL_ELEMENT_CLASS)).to.be.true;
    });
});
