export type OS = "macOS" | "Windows" | "Linux" | "Desktop";
export type DownloadPlatform = Exclude<OS, "Desktop">;

export function detectOS(): OS {
  if (typeof navigator === "undefined") return "Desktop";
  const ua = navigator.userAgent;

  if (/Windows/i.test(ua)) return "Windows";
  if (/Macintosh|Mac OS X/i.test(ua)) return "macOS";
  if (/CrOS/i.test(ua)) return "Desktop";
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return "Linux";
  return "Desktop";
}

export function detectArch(): "x86_64" | "aarch64" {
  if (typeof navigator === "undefined") return "x86_64";
  const navigatorWithUserAgentData = navigator as Navigator & {
    userAgentData?: { architecture?: string };
  };
  const architecture =
    navigatorWithUserAgentData.userAgentData?.architecture ??
    navigator.platform ??
    navigator.userAgent;
  return /arm|aarch64/i.test(architecture) ? "aarch64" : "x86_64";
}
