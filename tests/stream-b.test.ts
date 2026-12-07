import { expect } from "chai";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeScannerState } from "../src/state-manager";

/**
 * Invokes {@code fn} asserting it doesn't throw synchronously, and returns
 * the rejection reason of the returned Promise. Fails if the Promise
 * resolves.
 */
async function expectRejection(fn: () => Promise<unknown>): Promise<unknown> {
    let promise: Promise<unknown> | undefined;
    expect(() => { promise = fn(); }).to.not.throw();
    expect(promise).to.not.be.undefined;
    try {
        await promise;
    } catch (error) {
        return error;
    }
    throw new Error("Expected the Promise to be rejected.");
}

interface StateManagerProxyLike {
    directTransition(state: Html5QrcodeScannerState): void;
    getState(): Html5QrcodeScannerState;
}

function getStateManagerProxy(scanner: Html5Qrcode): StateManagerProxyLike {
    return (scanner as unknown as { stateManagerProxy: StateManagerProxyLike })
        .stateManagerProxy;
}

describe("Issue #715 / #30 - Promise APIs reject instead of throwing", () => {
    const elementId = "reader-715";
    let container: HTMLDivElement;

    beforeEach(() => {
        container = document.createElement("div");
        container.id = elementId;
        document.body.appendChild(container);
    });

    afterEach(() => {
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it("stop() on a never-started instance rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => scanner.stop());
        expect(error).to.equal(
            "Cannot stop, scanner is not running or paused.");
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("scanFileV2() with a non-File argument rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        const notAFile = "not-a-file" as unknown as File;
        const error = await expectRejection(
            () => scanner.scanFileV2(notAFile));
        expect(error).to.be.a("string");
        expect(String(error)).to.include("imageFile argument is mandatory");
    });

    it("scanFile() with a non-File argument rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        const notAFile = {} as unknown as File;
        const error = await expectRejection(() => scanner.scanFile(notAFile));
        expect(String(error)).to.include("imageFile argument is mandatory");
    });

    it("scanFileV2() during an ongoing camera scan rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        getStateManagerProxy(scanner).directTransition(
            Html5QrcodeScannerState.SCANNING);
        const file = new File(["x"], "x.png", { type: "image/png" });
        const error = await expectRejection(() => scanner.scanFileV2(file));
        expect(error).to.equal("Cannot start file scan - ongoing camera scan");
    });

    it("start() with a missing success callback rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => scanner.start(
            { facingMode: "environment" },
            { fps: 10 },
            undefined,
            undefined));
        expect(error).to.equal(
            "qrCodeSuccessCallback is required and should be a function.");
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("start() with a missing camera id or config rejects", async () => {
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => scanner.start(
            "" , { fps: 10 }, () => {}, undefined));
        expect(error).to.equal("cameraIdOrConfig is required");
    });

    it("start() while already scanning rejects without mutating state",
        async () => {
        const scanner = new Html5Qrcode(elementId);
        const proxy = getStateManagerProxy(scanner);
        proxy.directTransition(Html5QrcodeScannerState.SCANNING);
        const internal = scanner as unknown as {
            shouldScan: boolean; element: HTMLElement | null };
        internal.shouldScan = false;
        const error = await expectRejection(() => scanner.start(
            { facingMode: "environment" },
            { fps: 10 },
            () => {},
            undefined));
        expect(error).to.equal(
            "Cannot clear while scan is ongoing, close it first.");
        expect(internal.shouldScan).to.equal(false);
        expect(proxy.getState()).to.equal(Html5QrcodeScannerState.SCANNING);
    });
});
