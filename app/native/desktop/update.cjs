function createUpdateController(updater, options = {}) {
  const onStatus = typeof options.onStatus === 'function' ? options.onStatus : () => {};
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = false;
  updater.allowDowngrade = false;

  let state = { status: 'idle' };
  let checking = false;

  const publish = (next) => {
    state = next;
    onStatus(state);
  };

  const onProgress = ({ percent }) => {
    if (state.status === 'downloading') {
      publish({ ...state, percent: Math.max(0, Math.min(100, Math.round(percent))) });
    }
  };
  updater.on('download-progress', onProgress);

  async function check() {
    if (checking || state.status === 'downloading' || state.status === 'installing') return state;
    checking = true;
    publish({ status: 'checking' });
    try {
      const result = await updater.checkForUpdates();
      if (result?.isUpdateAvailable) {
        const version = typeof result.updateInfo?.version === 'string' ? result.updateInfo.version : '';
        publish({ status: 'available', version, percent: 0 });
      } else {
        const version = typeof result?.updateInfo?.version === 'string' ? result.updateInfo.version : '';
        publish({ status: 'current', version });
      }
    } catch (error) {
      console.error('PHYZIX could not check for updates:', error);
      publish({ status: 'error', message: 'Не удалось проверить обновление. Проверь интернет и попробуй ещё раз.' });
    } finally {
      checking = false;
    }
    return state;
  }

  async function install() {
    if (state.status === 'downloading' || state.status === 'installing') return state;
    if (state.status !== 'available') {
      await check();
      if (state.status !== 'available') return state;
    }
    publish({ status: 'downloading', version: state.version, percent: 0 });
    try {
      await updater.downloadUpdate();
      publish({ status: 'installing', version: state.version, percent: 100 });
      setTimeout(() => {
        try {
          updater.quitAndInstall(true, true);
        } catch (error) {
          console.error('PHYZIX could not start the update installer:', error);
          publish({ status: 'error', message: 'Не удалось запустить установщик. Попробуй ещё раз через меню «Справка».' });
        }
      }, 400);
      return state;
    } catch (error) {
      console.error('PHYZIX could not download update:', error);
      publish({ status: 'error', message: 'Не удалось скачать обновление. Проверь интернет и попробуй ещё раз.' });
      return state;
    }
  }

  return {
    check,
    install,
    getState: () => state,
    dispose: () => updater.removeListener('download-progress', onProgress),
  };
}

function compareVersions(a, b) {
  const left = String(a).split('.').map(Number);
  const right = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function createManualUpdateController(options) {
  const { currentVersion, latestVersion, openDownloads } = options;
  const onStatus = typeof options.onStatus === 'function' ? options.onStatus : () => {};
  let state = { status: 'idle' };
  let checking = false;
  const publish = (next) => { state = next; onStatus(state); };

  async function check() {
    if (checking || state.status === 'downloading' || state.status === 'installing') return state;
    checking = true;
    publish({ status: 'checking' });
    try {
      const latest = await latestVersion();
      if (latest && compareVersions(latest, currentVersion) > 0) {
        publish({ status: 'available', version: latest, manual: true, percent: 0 });
      } else {
        publish({ status: 'current', version: latest || currentVersion });
      }
    } catch (error) {
      console.error('PHYZIX could not check the latest release:', error);
      publish({ status: 'error', message: 'Не удалось проверить обновление. Проверь интернет и попробуй ещё раз.' });
    } finally { checking = false; }
    return state;
  }

  async function install() {
    if (state.status !== 'available') {
      await check();
      if (state.status !== 'available') return state;
    }
    openDownloads();
    return state;
  }

  return { check, install, getState: () => state, dispose: () => {} };
}

module.exports = { createUpdateController, createManualUpdateController, compareVersions };
