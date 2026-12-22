import assert from 'node:assert/strict';
import test from 'node:test';
import { appDownloadFor, appDownloadLinks } from '../src/utils/appDownload';

test('download buttons point to native installer files instead of a website shortcut', () => {
  const windows = appDownloadFor('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32');
  assert.equal(windows.file, true);
  assert.equal(windows.href, appDownloadLinks.windows);
  assert.match(windows.href, /\.exe$/);

  const android = appDownloadFor('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36', 'Linux armv81');
  assert.equal(android.file, true);
  assert.equal(android.href, appDownloadLinks.android);
  assert.match(android.href, /\.apk$/);

  const linux = appDownloadFor('Mozilla/5.0 (X11; Linux x86_64)', 'Linux x86_64');
  assert.equal(linux.file, true);
  assert.equal(linux.href, appDownloadLinks.linux);
  assert.match(linux.href, /\.AppImage$/);

  const mac = appDownloadFor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel');
  assert.equal(mac.file, true);
  assert.match(mac.href, /\.dmg$/);

  const ios = appDownloadFor('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone');
  assert.equal(ios.file, false);
  assert.equal(ios.href, appDownloadLinks.downloadsPage);
});
