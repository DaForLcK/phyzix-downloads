package org.phyzix.workshop;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.CapConfig;

public class MainActivity extends BridgeActivity {
    private static final String SITE = "phyzix-workshop.glacialeagle2.chatgpt.site";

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
