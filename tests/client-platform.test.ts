import assert from "node:assert/strict";
import test from "node:test";
import { isWindowsClient } from "../src/lib/client-platform";

test("detects Windows from modern and legacy platform signals", () => {
  assert.equal(isWindowsClient({ platform: "Windows" }), true);
  assert.equal(isWindowsClient({ platform: "Win32" }), true);
});

test("detects Windows Edge when platform metadata is unavailable", () => {
  assert.equal(
    isWindowsClient({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0",
    }),
    true,
  );
});

test("does not enable the Windows rendering path on macOS or iPhone", () => {
  assert.equal(isWindowsClient({ platform: "MacIntel" }), false);
  assert.equal(
    isWindowsClient({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    }),
    false,
  );
});
