/**
 * Production Openbentt Desktop (Sync client) release metadata.
 * Binaries ship on GitHub Releases; source lives in /desktop (AGPLv3).
 */

import { GITHUB_REPO } from "@/config/releaseDownloads";

/** Desktop product version (application.ini Version=). */
export const OPENBENTT_DESKTOP_VERSION = "11.0.2";

/** Approximate download size shown on marketing/download UI. */
export const OPENBENTT_DESKTOP_DOWNLOAD_LABEL = "~120 MB compressed · ~370 MB installed";

const assetName = (version = OPENBENTT_DESKTOP_VERSION) =>
  `Openbentt-${version}-linux-x86_64.tar.zst`;

export function desktopReleaseTag(version = OPENBENTT_DESKTOP_VERSION): string {
  return `desktop-v${version}`;
}

export function desktopLinuxArchiveUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  if (!GITHUB_REPO) return null;
  const tag = desktopReleaseTag(version);
  const file = encodeURIComponent(assetName(version));
  return `https://github.com/${GITHUB_REPO}/releases/download/${tag}/${file}`;
}

export function desktopLinuxSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  const base = desktopLinuxArchiveUrl(version);
  return base ? `${base}.sha256` : null;
}

export function desktopReleasePageUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  if (!GITHUB_REPO) return null;
  return `https://github.com/${GITHUB_REPO}/releases/tag/${desktopReleaseTag(version)}`;
}

export function desktopSourceUrl(): string | null {
  if (!GITHUB_REPO) return null;
  return `https://github.com/${GITHUB_REPO}/tree/main/desktop`;
}
