import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createUpdateController, createManualUpdateController, compareVersions } = require('../native/desktop/update.cjs');

test('desktop auto-update controller reports an available version and installs it', async () => {
  const events: { status: string; version?: string; percent?: number }[] = [];
  let progress: ((event: { percent: number }) => void) | undefined;
  let downloaded = false;
  let installed = false;
  const updater = {
    autoDownload: true,
    autoInstallOnAppQuit: true,
    allowDowngrade: true,
    on(event: string, handler: (event: { percent: number }) => void) { if (event === 'download-progress') progress = handler; },
    removeListener() {},
    async checkForUpdates() { return { isUpdateAvailable: true, updateInfo: { version: '9.9.9' } }; },
    async downloadUpdate() { downloaded = true; progress?.({ percent: 42 }); },
    quitAndInstall() { installed = true; },
  };
  const controller = createUpdateController(updater, { onStatus: (status: { status: string }) => events.push(status) });
  const checked = await controller.check();
  assert.equal(checked.status, 'available');
  assert.equal(checked.version, '9.9.9');
  const installing = await controller.install();
  assert.equal(installing.status, 'installing');
  assert.equal(downloaded, true);
  assert.ok(events.some(event => event.status === 'downloading' && event.percent === 42));
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(installed, true);
});

test('desktop manual and auto update controllers compare versions consistently', async () => {
  assert.equal(compareVersions('1.0.17', '1.0.16'), 1);
  assert.equal(compareVersions('1.0.16', '1.0.16'), 0);
  assert.equal(compareVersions('1.0.8', '1.0.16'), -1);
  let opened = false;
  const controller = createManualUpdateController({
    currentVersion: '1.0.16',
    latestVersion: async () => '1.0.17',
    openDownloads: () => { opened = true; },
  });
  const checked = await controller.check();
  assert.equal(checked.status, 'available');
  assert.equal(checked.version, '1.0.17');
  assert.equal(checked.manual, true);
  await controller.install();
  assert.equal(opened, true);
});
