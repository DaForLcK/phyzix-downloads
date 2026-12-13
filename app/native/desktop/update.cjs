function createUpdateAction(updater, showMessage) {
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = false;
  updater.allowDowngrade = false;

  let busy = false;

  return async function update(window) {
    if (busy) {
      await showMessage(window, 'PHYZIX уже проверяет или скачивает обновление.');
      return;
    }

    busy = true;
    const setProgress = (value) => {
      if (window && !window.isDestroyed()) window.setProgressBar(value);
    };
    const downloadProgress = ({ percent }) => setProgress(percent / 100);
    const installError = (error) => {
      console.error('PHYZIX could not start the update installer:', error);
      void showMessage(window, 'Не удалось запустить установщик. Попробуй ещё раз через меню «Справка».', 'error');
    };

    updater.on('download-progress', downloadProgress);
    try {
      setProgress(2);
      const result = await updater.checkForUpdates();
      if (!result?.isUpdateAvailable) {
        setProgress(-1);
        await showMessage(window, 'У тебя уже последняя версия PHYZIX.');
        return;
      }

      await updater.downloadUpdate();
      updater.once('error', installError);
      try {
        updater.quitAndInstall(true, true);
      } finally {
        updater.removeListener('error', installError);
      }
    } catch (error) {
      console.error('PHYZIX update failed:', error);
      setProgress(-1);
      await showMessage(window, 'Не удалось обновить PHYZIX. Проверь интернет и попробуй ещё раз.', 'error');
    } finally {
      updater.removeListener('download-progress', downloadProgress);
      setProgress(-1);
      busy = false;
    }
  };
}

module.exports = { createUpdateAction };
