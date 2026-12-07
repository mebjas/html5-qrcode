import { expect } from "chai";
import { Html5Qrcode } from "../src/html5-qrcode";
import { Html5QrcodeScannerState } from "../src/state-manager";
import { Html5QrcodeStrings } from "../src/strings";
import { CameraEnvironment } from "../src/camera/environment";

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

/**
 * Invokes {@code fn} asserting it throws synchronously, and returns the thrown
 * value.
 */
function expectSyncThrow(fn: () => unknown): unknown {
    try {
        fn();
    } catch (error) {
        return error;
    }
    throw new Error("Expected a synchronous throw.");
}

// The Promise APIs keep throwing synchronously for invalid arguments and
// invalid state, as in previous releases. Turning these into rejected Promises
// (#715, #30) would break callers that use a synchronous try/catch, so it is
// deferred to a major release. These tests guard against changing it by
// accident.
describe("Issue #715 / #30 - Promise APIs keep throwing synchronously", () => {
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

    it("stop() on a never-started instance throws", () => {
        const scanner = new Html5Qrcode(elementId);
        const error = expectSyncThrow(() => scanner.stop());
        expect(error).to.equal(
            "Cannot stop, scanner is not running or paused.");
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("scanFileV2() with a non-File argument throws", () => {
        const scanner = new Html5Qrcode(elementId);
        const notAFile = "not-a-file" as unknown as File;
        const error = expectSyncThrow(() => scanner.scanFileV2(notAFile));
        expect(error).to.be.a("string");
        expect(String(error)).to.include("imageFile argument is mandatory");
    });

    it("scanFile() with a non-File argument throws", () => {
        const scanner = new Html5Qrcode(elementId);
        const notAFile = {} as unknown as File;
        const error = expectSyncThrow(() => scanner.scanFile(notAFile));
        expect(String(error)).to.include("imageFile argument is mandatory");
    });

    it("scanFileV2() during an ongoing camera scan throws", () => {
        const scanner = new Html5Qrcode(elementId);
        getStateManagerProxy(scanner).directTransition(
            Html5QrcodeScannerState.SCANNING);
        const file = new File(["x"], "x.png", { type: "image/png" });
        const error = expectSyncThrow(() => scanner.scanFileV2(file));
        expect(error).to.equal("Cannot start file scan - ongoing camera scan");
    });

    it("start() with a missing success callback throws", () => {
        const scanner = new Html5Qrcode(elementId);
        const error = expectSyncThrow(() => scanner.start(
            { facingMode: "environment" },
            { fps: 10 },
            undefined,
            undefined));
        expect(error).to.equal(
            "qrCodeSuccessCallback is required and should be a function.");
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("start() with a missing camera id or config throws", () => {
        const scanner = new Html5Qrcode(elementId);
        const error = expectSyncThrow(() => scanner.start(
            "" , { fps: 10 }, () => {}, undefined));
        expect(error).to.equal("cameraIdOrConfig is required");
    });

    it("start() with a missing element throws a descriptive error", () => {
        const scanner = new Html5Qrcode(elementId);
        container.parentNode!.removeChild(container);
        const error = expectSyncThrow(() => scanner.start(
            { facingMode: "environment" }, { fps: 10 }, () => {}, undefined));
        expect(error).to.equal(`HTML Element with id=${elementId} not found`);
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("start() while already scanning throws without mutating state", () => {
        const scanner = new Html5Qrcode(elementId);
        const proxy = getStateManagerProxy(scanner);
        proxy.directTransition(Html5QrcodeScannerState.SCANNING);
        const internal = scanner as unknown as {
            shouldScan: boolean; element: HTMLElement | null };
        internal.shouldScan = false;
        const error = expectSyncThrow(() => scanner.start(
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

describe("Issue #456 - scanFileV2 data URL fallback for strict CSP", () => {
    const elementId = "reader-456";
    const blobUrl = "blob:mock-url-456";
    const dataUrl = "data:image/png;base64,bW9jaw==";
    type GlobalWithMocks = {
        Image: unknown;
        FileReader?: unknown;
    };
    const globalRef = global as unknown as GlobalWithMocks;

    let container: HTMLDivElement;
    let origImage: unknown;
    let hadFileReader: boolean;
    let origFileReader: unknown;
    let origCreateObjectURL: typeof URL.createObjectURL;
    let origRevokeObjectURL: typeof URL.revokeObjectURL;
    let createdUrls: Array<string>;
    let srcAssignments: Array<string>;
    let readAsDataUrlCalls: number;

    /** Image mock: fails loads for the given srcs, aborts if requested. */
    function installMockImage(
        failingSrcs: Array<string>, abort: boolean = false) {
        class MockImage {
            public onload: (() => void) | null = null;
            public onerror: ((ev: Event) => void) | null = null;
            public onabort: ((ev: Event) => void) | null = null;
            public onstalled: ((ev: Event) => void) | null = null;
            public onsuspend: ((ev: Event) => void) | null = null;
            set src(value: string) {
                srcAssignments.push(value);
                setTimeout(() => {
                    if (abort) {
                        this.onabort!(new Event("abort"));
                    } else if (failingSrcs.indexOf(value) !== -1) {
                        this.onerror!(new Event("error"));
                    }
                }, 0);
            }
        }
        globalRef.Image = MockImage;
    }

    function installMockFileReader() {
        class MockFileReader {
            public result: string | null = null;
            public onload: (() => void) | null = null;
            public onerror: (() => void) | null = null;
            public onabort: (() => void) | null = null;
            readAsDataURL(_file: Blob) {
                readAsDataUrlCalls++;
                setTimeout(() => {
                    this.result = dataUrl;
                    this.onload!();
                }, 0);
            }
        }
        globalRef.FileReader = MockFileReader;
    }

    beforeEach(() => {
        container = document.createElement("div");
        container.id = elementId;
        document.body.appendChild(container);
        origImage = globalRef.Image;
        hadFileReader = "FileReader" in globalRef;
        origFileReader = globalRef.FileReader;
        origCreateObjectURL = URL.createObjectURL;
        origRevokeObjectURL = URL.revokeObjectURL;
        createdUrls = [];
        srcAssignments = [];
        readAsDataUrlCalls = 0;
        URL.createObjectURL = () => {
            createdUrls.push(blobUrl);
            return blobUrl;
        };
        URL.revokeObjectURL = () => {};
    });

    afterEach(() => {
        globalRef.Image = origImage;
        if (hadFileReader) {
            globalRef.FileReader = origFileReader;
        } else {
            delete globalRef.FileReader;
        }
        URL.createObjectURL = origCreateObjectURL;
        URL.revokeObjectURL = origRevokeObjectURL;
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    function makeFile(): File {
        return new File(["mock"], "mock.png", { type: "image/png" });
    }

    it("uses the single tracked blob URL as the image source", async () => {
        installMockImage([blobUrl]);
        const scanner = new Html5Qrcode(elementId);
        await expectRejection(() => scanner.scanFileV2(makeFile(), false));
        expect(createdUrls).to.have.length(1);
        expect(srcAssignments[0]).to.equal(blobUrl);
        expect((scanner as unknown as { lastScanImageFile: string })
            .lastScanImageFile).to.equal(blobUrl);
    });

    it("retries once with a data URL when the blob URL fails to load",
        async () => {
        installMockImage([blobUrl, dataUrl]);
        installMockFileReader();
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(
            () => scanner.scanFileV2(makeFile(), false));
        expect(readAsDataUrlCalls).to.equal(1);
        expect(srcAssignments).to.deep.equal([blobUrl, dataUrl]);
        expect(error).to.be.a("string");
        expect(String(error)).to.include("Error loading image file");
    });

    it("rejects with a string when FileReader is unavailable", async () => {
        installMockImage([blobUrl]);
        delete globalRef.FileReader;
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(
            () => scanner.scanFileV2(makeFile(), false));
        expect(srcAssignments).to.deep.equal([blobUrl]);
        expect(String(error)).to.include("Error loading image file");
    });

    it("does not retry when image loading is aborted", async () => {
        installMockImage([], /* abort= */ true);
        installMockFileReader();
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(
            () => scanner.scanFileV2(makeFile(), false));
        expect(readAsDataUrlCalls).to.equal(0);
        expect(srcAssignments).to.deep.equal([blobUrl]);
        expect(error).to.equal("Image loading was aborted.");
    });
});

describe("Issue #120 - insecure context / Permissions-Policy errors", () => {
    const elementId = "reader-120";
    let container: HTMLDivElement;
    // Properties stubbed during a test, restored in afterEach().
    let restoreFns: Array<() => void>;

    /** Defines {@code value} as {@code target[key]}, restored afterwards. */
    function stubProperty(target: object, key: string, value: unknown) {
        const original = Object.getOwnPropertyDescriptor(target, key);
        Object.defineProperty(target, key, {
            value: value, configurable: true, writable: true });
        restoreFns.push(() => {
            if (original) {
                Object.defineProperty(target, key, original);
            } else {
                delete (target as Record<string, unknown>)[key];
            }
        });
    }

    function stubCameraPolicy(
        key: "featurePolicy" | "permissionsPolicy",
        allowsFeature: (feature: string) => boolean) {
        stubProperty(document, key, { allowsFeature: allowsFeature });
    }

    function startScanner(scanner: Html5Qrcode): Promise<null> {
        return scanner.start(
            { facingMode: "environment" }, { fps: 10 }, () => {}, undefined);
    }

    beforeEach(() => {
        restoreFns = [];
        container = document.createElement("div");
        container.id = elementId;
        document.body.appendChild(container);
    });

    afterEach(() => {
        while (restoreFns.length > 0) {
            restoreFns.pop()!();
        }
        if (container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    /** Makes getUserMedia reject with a NotAllowedError, as browsers do. */
    function stubGetUserMediaDenied(): Error {
        const denied = new Error("Permission denied");
        denied.name = "NotAllowedError";
        stubProperty(navigator, "mediaDevices", {
            getUserMedia: () => Promise.reject(denied),
            enumerateDevices: () => Promise.resolve([])
        });
        return denied;
    }

    it("start() appends the insecure context reason on http", async () => {
        stubProperty(window, "isSecureContext", false);
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        // The 2.3.9 message stays as the prefix (backwards compatible).
        expect(error).to.equal(
            Html5QrcodeStrings.cameraStreamingNotSupported() + " "
                + Html5QrcodeStrings.insecureContextCameraQueryError());
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("start() keeps the generic error when the context is secure",
        async () => {
        stubProperty(window, "isSecureContext", true);
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        expect(error).to.equal(
            Html5QrcodeStrings.cameraStreamingNotSupported());
    });

    it("start() keeps the generic error when isSecureContext is unknown",
        async () => {
        expect(CameraEnvironment.isKnownInsecureContext()).to.equal(false);
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        expect(error).to.equal(
            Html5QrcodeStrings.cameraStreamingNotSupported());
    });

    it("start() appends a hint when featurePolicy disallows camera",
        async () => {
        const denied = stubGetUserMediaDenied();
        const queried: Array<string> = [];
        stubCameraPolicy("featurePolicy", (feature) => {
            queried.push(feature);
            return false;
        });
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        expect(queried).to.deep.equal(["camera"]);
        // The 2.3.9 message stays as the prefix (backwards compatible).
        expect(error).to.equal(
            Html5QrcodeStrings.errorGettingUserMedia(denied) + " "
                + Html5QrcodeStrings.cameraBlockedByPermissionsPolicyError());
        expect(scanner.getState()).to.equal(
            Html5QrcodeScannerState.NOT_STARTED);
    });

    it("start() appends a hint when permissionsPolicy disallows camera",
        async () => {
        const denied = stubGetUserMediaDenied();
        stubCameraPolicy("permissionsPolicy", () => false);
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        expect(error).to.equal(
            Html5QrcodeStrings.errorGettingUserMedia(denied) + " "
                + Html5QrcodeStrings.cameraBlockedByPermissionsPolicyError());
    });

    it("start() keeps the getUserMedia error when the policy allows camera",
        async () => {
        const denied = stubGetUserMediaDenied();
        stubCameraPolicy("featurePolicy", () => true);
        const scanner = new Html5Qrcode(elementId);
        const error = await expectRejection(() => startScanner(scanner));
        expect(error).to.equal(
            Html5QrcodeStrings.errorGettingUserMedia(denied));
    });

    it("policy check ignores an allowsFeature that throws", () => {
        stubCameraPolicy("featurePolicy", () => {
            throw new Error("boom");
        });
        expect(CameraEnvironment.isCameraBlockedByPermissionsPolicy())
            .to.equal(false);
    });

    it("getCameras() still rejects with the browser error when the policy "
        + "disallows camera", async () => {
        const denied = stubGetUserMediaDenied();
        stubCameraPolicy("featurePolicy", () => false);
        const error = await expectRejection(() => Html5Qrcode.getCameras());
        // Unchanged from 2.3.9: callers may check error.name.
        expect(error).to.equal(denied);
        expect((error as Error).name).to.equal("NotAllowedError");
    });
});
