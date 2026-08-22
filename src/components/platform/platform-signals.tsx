"use client";

import { useLayoutEffect } from "react";
import { isWindowsClient } from "@/lib/client-platform";

type NavigatorWithUserAgentData = Navigator & {
  userAgentData?: {
    platform?: string;
  };
};

export function PlatformSignals() {
  useLayoutEffect(() => {
    const clientNavigator = navigator as NavigatorWithUserAgentData;
    const isWindows = isWindowsClient({
      platform: clientNavigator.userAgentData?.platform ?? navigator.platform,
      userAgent: navigator.userAgent,
    });

    if (isWindows) {
      document.documentElement.dataset.platform = "windows";
    }
  }, []);

  return null;
}
