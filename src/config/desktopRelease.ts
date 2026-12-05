/**
 * Production Openbentt Desktop (Sync client) release metadata.
 * Binaries ship on GitHub Releases; source lives in /desktop (AGPLv3).
 */

import { GITHUB_REPO } from "@/config/releaseDownloads";

/** Desktop product version (application.ini Version=). */
export const OPENBENTT_DESKTOP_VERSION = "11.0.6";

/** Browser extension version bundled with the desktop line. */
export const OPENBENTT_CONNECTOR_VERSION = "11.0.6";

/** Static path for the connector zip on the marketing site (served from public/). */
export function connectorZipSitePath(version = OPENBENTT_CONNECTOR_VERSION): string {
  return `/openbentt-connector-${version}.zip`;
}

/** Approximate download size shown on marketing/download UI. */
export const OPENBENTT_DESKTOP_DOWNLOAD_LABEL = "~130 MB compressed · ~370 MB installed";

export function desktopReleaseTag(version = OPENBENTT_DESKTOP_VERSION): string {
  return `desktop-v${version}`;
}

function desktopReleaseAssetUrl(filename: string, version = OPENBENTT_DESKTOP_VERSION): string | null {
  if (!GITHUB_REPO) return null;
  const tag = desktopReleaseTag(version);
  const file = encodeURIComponent(filename);
  return `https://github.com/${GITHUB_REPO}/releases/download/${tag}/${file}`;
}

function desktopSha256Url(baseUrl: string | null): string | null {
  return baseUrl ? `${baseUrl}.sha256` : null;
}

export function desktopLinuxArchiveUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopReleaseAssetUrl(`Openbentt-${version}-linux-x86_64.tar.zst`, version);
}

export function desktopLinuxSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopSha256Url(desktopLinuxArchiveUrl(version));
}

export function desktopWindowsZipUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopReleaseAssetUrl(`Openbentt-${version}-windows-x86_64.zip`, version);
}

export function desktopWindowsZipSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopSha256Url(desktopWindowsZipUrl(version));
}

export function desktopWindowsArchiveUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopReleaseAssetUrl(`Openbentt-${version}-windows-x86_64.tar.zst`, version);
}

export function desktopWindowsArchiveSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopSha256Url(desktopWindowsArchiveUrl(version));
}

export function desktopMacZipUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopReleaseAssetUrl(`Openbentt-${version}-macos.zip`, version);
}

export function desktopMacZipSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopSha256Url(desktopMacZipUrl(version));
}

export function desktopMacArchiveUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopReleaseAssetUrl(`Openbentt-${version}-macos.tar.zst`, version);
}

export function desktopMacArchiveSha256Url(version = OPENBENTT_DESKTOP_VERSION): string | null {
  return desktopSha256Url(desktopMacArchiveUrl(version));
}

export function desktopReleasePageUrl(version = OPENBENTT_DESKTOP_VERSION): string | null {
  if (!GITHUB_REPO) return null;
  return `https://github.com/${GITHUB_REPO}/releases/tag/${desktopReleaseTag(version)}`;
}

export function desktopSourceUrl(): string | null {
  if (!GITHUB_REPO) return null;
  return `https://github.com/${GITHUB_REPO}/tree/main/desktop`;
}