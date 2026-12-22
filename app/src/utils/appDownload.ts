export const appDownloadLinks = {
  windows: 'https://github.com/DaForLcK/phyzix-downloads/releases/download/v1.0.12/PHYZIX-1.0.12-win-x64.exe',
  android: 'https://github.com/DaForLcK/phyzix-downloads/releases/download/android-v1.0.22/PHYZIX-1.0.22-android.apk',
  linux: 'https://github.com/DaForLcK/phyzix-downloads/releases/download/v1.0.12/PHYZIX-1.0.12-linux-x86_64.AppImage',
  macArm64: 'https://github.com/DaForLcK/phyzix-downloads/releases/download/v1.0.12/PHYZIX-1.0.12-mac-arm64.dmg',
  macX64: 'https://github.com/DaForLcK/phyzix-downloads/releases/download/v1.0.12/PHYZIX-1.0.12-mac-x64.dmg',
  downloadsPage: 'https://phyzix.tail67d4c3.ts.net/',
} as const;

export type AppDownload = { href: string; label: string; file: boolean };

export function appDownloadFor(userAgent: string, platform = ''): AppDownload {
  if (/android/i.test(userAgent)) return { href: appDownloadLinks.android, label: 'Скачать для Android', file: true };
  if (/windows/i.test(userAgent)) return { href: appDownloadLinks.windows, label: 'Скачать для Windows', file: true };
  if (/iphone|ipad|ipod/i.test(userAgent)) return { href: appDownloadLinks.downloadsPage, label: 'Скачать приложение', file: false };
  if (/mac/i.test(userAgent) || /mac/i.test(platform)) return { href: appDownloadLinks.macX64, label: 'Скачать для macOS (Intel)', file: true };
  if (/linux/i.test(userAgent) || /linux/i.test(platform)) return { href: appDownloadLinks.linux, label: 'Скачать для Linux', file: true };
  return { href: appDownloadLinks.downloadsPage, label: 'Скачать приложение', file: false };
}
