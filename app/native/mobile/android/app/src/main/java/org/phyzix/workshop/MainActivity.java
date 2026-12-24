package org.phyzix.workshop;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.CapConfig;

public class MainActivity extends BridgeActivity {
    private static final String SITE = "phyzix.tail67d4c3.ts.net";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = bridge != null ? bridge.getWebView() : null;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
            }
        });
    }

    @Override
    protected void load() {
        config = new CapConfig.Builder(this).setHostname(SITE).setAndroidScheme("https").create();
        registerPlugin(PhyzixUpdatePlugin.class);
        super.load();
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                // Let WebView perform these requests over HTTPS with the site's own session cookies.
                if (!request.isForMainFrame() && "https".equals(url.getScheme()) && SITE.equals(url.getAuthority())
                        && path != null && path.startsWith("/api/")) {
                    return null;
                }
                return super.shouldInterceptRequest(view, request);
            }
        });
    }
}
