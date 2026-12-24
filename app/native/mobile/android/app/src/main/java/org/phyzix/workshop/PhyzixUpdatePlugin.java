package org.phyzix.workshop;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

@CapacitorPlugin(name = "PhyzixUpdate")
public class PhyzixUpdatePlugin extends Plugin {
    private static final String MANIFEST = "https://daforlck.github.io/phyzix-downloads/android-update.json";
    private static final String RELEASES = "https://github.com/DaForLcK/phyzix-downloads/releases/download/";
    private static final int MAX_APK_BYTES = 100 * 1024 * 1024;
    private static final String PACKAGE_TYPE = "application/vnd.android.package-archive";
    private final AtomicBoolean running = new AtomicBoolean();

    @PluginMethod
    public void checkUpdate(PluginCall call) {
        execute(() -> {
            try {
                PackageManager manager = getContext().getPackageManager();
                int signingFlags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
                PackageInfo installed = manager.getPackageInfo(getContext().getPackageName(), signingFlags);
                JSONObject update = readManifest();
                long code = update.getLong("versionCode");
                String version = update.getString("versionName");
                String checksum = update.getString("sha256");
                if (!version.matches("[0-9]+\\.[0-9]+\\.[0-9]+") || !checksum.matches("[0-9a-f]{64}")) {
                    throw new UpdateError("Некорректные данные обновления.");
                }
                JSObject result = new JSObject()
                        .put("available", code > versionCode(installed))
                        .put("version", version)
                        .put("currentVersion", installed.versionName);
                call.resolve(result);
            } catch (UpdateError error) {
                call.reject(error.getMessage());
            } catch (Exception error) {
                call.reject("Не удалось проверить обновление.");
            }
        });
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        if (!running.compareAndSet(false, true)) {
            call.reject("Обновление уже выполняется.");
            return;
        }
        runUpdate(call);
    }

    private void runUpdate(PluginCall call) {
        execute(() -> {
            try {
                PackageManager manager = getContext().getPackageManager();
                int signingFlags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
                PackageInfo installed = manager.getPackageInfo(getContext().getPackageName(), signingFlags);
                JSONObject update = readManifest();
                long code = update.getLong("versionCode");
                String version = update.getString("versionName");
                String checksum = update.getString("sha256");
                if (!version.matches("[0-9]+\\.[0-9]+\\.[0-9]+") || !checksum.matches("[0-9a-f]{64}")) {
                    throw new UpdateError("Некорректные данные обновления.");
                }
                if (code <= versionCode(installed)) {
                    finish(call, "current", installed.versionName);
                    return;
                }
                if (Build.VERSION.SDK_INT >= 26 && !manager.canRequestPackageInstalls()) {
                    getActivity().runOnUiThread(() -> askForInstallPermission(call));
                    return;
                }
                File apk = download(version, checksum);
                PackageInfo candidate = manager.getPackageArchiveInfo(apk.getAbsolutePath(), signingFlags);
                if (candidate == null || !installed.packageName.equals(candidate.packageName)
                        || versionCode(candidate) != code || !Arrays.equals(signatures(installed), signatures(candidate))) {
                    apk.delete();
                    throw new UpdateError("Подпись или версия файла не совпадает. Установка остановлена.");
                }
                Uri uri = FileProvider.getUriForFile(getContext(), installed.packageName + ".fileprovider", apk);
                Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, PACKAGE_TYPE)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().runOnUiThread(() -> {
                    try {
                        getActivity().startActivity(intent);
                        finish(call, "installer", version);
                    } catch (RuntimeException error) {
                        fail(call, "Android не смог открыть установщик.");
                    }
                });
            } catch (UpdateError error) {
                fail(call, error.getMessage());
            } catch (IOException error) {
                fail(call, "Не удалось скачать обновление. Проверь подключение и попробуй ещё раз.");
            } catch (Exception error) {
                fail(call, "Не удалось проверить обновление. Попробуй ещё раз.");
            }
        });
    }

    private void askForInstallPermission(PluginCall call) {
        try {
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
            startActivityForResult(call, settings, "permissionResult");
        } catch (RuntimeException error) {
            fail(call, "Android не открыл настройки установки.");
        }
    }

    @ActivityCallback
    private void permissionResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            running.set(false);
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            fail(call, "Установка обновления требует разрешения для PHYZIX в настройках Android.");
            return;
        }
        runUpdate(call);
    }

    private JSONObject readManifest() throws Exception {
        HttpURLConnection connection = connect(MANIFEST);
        try (InputStream input = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            copy(input, output, null, 8192);
            return new JSONObject(new String(output.toByteArray(), StandardCharsets.UTF_8));
        } finally {
            connection.disconnect();
        }
    }

    private File download(String version, String checksum) throws Exception {
        File folder = new File(getContext().getCacheDir(), "updates");
        if (!folder.isDirectory() && !folder.mkdirs()) throw new UpdateError("Не удалось подготовить папку обновления.");
        File temporary = File.createTempFile("phyzix-", ".part", folder);
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            HttpURLConnection connection = connect(RELEASES + "android-v" + version + "/PHYZIX-" + version + "-android.apk");
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(temporary)) {
                copy(input, output, digest, MAX_APK_BYTES);
            } finally {
                connection.disconnect();
            }
            byte[] expected = new byte[32];
            for (int i = 0; i < expected.length; i++) {
                expected[i] = (byte) Integer.parseInt(checksum.substring(i * 2, i * 2 + 2), 16);
            }
            if (!MessageDigest.isEqual(expected, digest.digest())) {
                throw new UpdateError("Файл скачался с ошибкой. Попробуй ещё раз.");
            }
            File apk = new File(folder, "phyzix-update.apk");
            if (!temporary.renameTo(apk)) throw new UpdateError("Не удалось сохранить обновление.");
            return apk;
        } finally {
            temporary.delete();
        }
    }

    private static void copy(InputStream input, java.io.OutputStream output, MessageDigest digest, int limit) throws IOException {
        byte[] buffer = new byte[16384];
        int total = 0;
        int length;
        while ((length = input.read(buffer)) != -1) {
            total += length;
            if (total > limit) throw new UpdateError("Файл обновления слишком большой.");
            output.write(buffer, 0, length);
            if (digest != null) digest.update(buffer, 0, length);
        }
    }

    private static HttpURLConnection connect(String address) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setUseCaches(false);
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        return connection;
    }

    private static long versionCode(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    private static Signature[] signatures(PackageInfo info) throws IOException {
        Signature[] values = Build.VERSION.SDK_INT >= 28
                ? (info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners()) : info.signatures;
        if (values == null || values.length == 0) throw new UpdateError("Не удалось проверить подпись обновления.");
        return values;
    }

    private void finish(PluginCall call, String status, String version) {
        running.set(false);
        call.resolve(new JSObject().put("status", status).put("version", version));
    }

    private static class UpdateError extends IOException {
        UpdateError(String message) {
            super(message);
        }
    }

    private void fail(PluginCall call, String message) {
        running.set(false);
        call.reject(message);
    }
}
