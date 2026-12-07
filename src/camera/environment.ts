/**
 * @fileoverview
 * Feature-detected checks on whether the page environment allows camera
 * access at all (secure context, Permissions-Policy).
 *
 * All checks are conservative: they only report a problem when the browser
 * explicitly says so, and behave as "no problem detected" in environments
 * where the relevant APIs are missing or throw.
 *
 * @author mebjas <minhazav@gmail.com>
 */

/** Subset of the (Chromium-only) Permissions/Feature Policy API. */
interface PolicyLike {
    allowsFeature(feature: string): boolean;
}

/** Checks on the page environment relevant for camera access. */
export class CameraEnvironment {

    /**
     * Returns true only if the browser explicitly reports that the page is
     * not a secure context (i.e. `window.isSecureContext === false`).
     */
    public static isKnownInsecureContext(): boolean {
        try {
            return typeof window !== "undefined"
                && window.isSecureContext === false;
        } catch (_) {
            return false;
        }
    }

    /**
     * Returns true only if the page's Permissions-Policy (or legacy
     * Feature-Policy) explicitly disallows the `camera` feature, for example
     * in an iframe without `allow="camera"`.
     */
    public static isCameraBlockedByPermissionsPolicy(): boolean {
        try {
            if (typeof document === "undefined") {
                return false;
            }
            const doc = document as unknown as {
                permissionsPolicy?: PolicyLike;
                featurePolicy?: PolicyLike;
            };
            const policy = doc.permissionsPolicy || doc.featurePolicy;
            if (!policy || typeof policy.allowsFeature !== "function") {
                return false;
            }
            return policy.allowsFeature("camera") === false;
        } catch (_) {
            return false;
        }
    }
}
