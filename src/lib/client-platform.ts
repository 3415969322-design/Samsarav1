export function isWindowsClient({
  platform,
  userAgent,
}: {
  platform?: string;
  userAgent?: string;
}) {
  return /^Win/i.test(platform ?? "") || /Windows/i.test(userAgent ?? "");
}
