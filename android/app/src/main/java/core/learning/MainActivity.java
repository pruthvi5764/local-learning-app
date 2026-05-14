package core.learning;

import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String TAG = "LearnEngPerf";
    private long startupStartedAtMs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        startupStartedAtMs = SystemClock.elapsedRealtime();
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void load() {
        super.load();
        configureWebViewForPerformance();
        setupStartupProfiling();
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);

        if (level >= TRIM_MEMORY_RUNNING_LOW) {
            WebView webView = getWebViewOrNull();
            if (webView == null) {
                return;
            }

            webView.getSettings().setOffscreenPreRaster(false);
            webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new Event('app-memory-pressure'));",
                null
            ));

            Log.w(TAG, "Memory pressure detected (level=" + level + ")");
        }
    }

    private void configureWebViewForPerformance() {
        WebView webView = getWebViewOrNull();
        if (webView == null) {
            return;
        }

        WebSettings settings = webView.getSettings();
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setDatabaseEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setOffscreenPreRaster(true);

        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        }
    }

    private void setupStartupProfiling() {
        WebView webView = getWebViewOrNull();
        if (webView == null) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            webView.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long requestId) {
                    long startupDurationMs = SystemClock.elapsedRealtime() - startupStartedAtMs;
                    Log.i(TAG, "First frame committed in " + startupDurationMs + "ms");
                    dispatchNativeStartupMetric(startupDurationMs);
                    reportFullyDrawn();
                }
            });
            return;
        }

        webView.post(() -> {
            long startupDurationMs = SystemClock.elapsedRealtime() - startupStartedAtMs;
            Log.i(TAG, "First frame callback in " + startupDurationMs + "ms");
            dispatchNativeStartupMetric(startupDurationMs);
            reportFullyDrawn();
        });
    }

    private void dispatchNativeStartupMetric(long startupDurationMs) {
        WebView webView = getWebViewOrNull();
        if (webView == null) {
            return;
        }

        String metricScript = "window.dispatchEvent(new CustomEvent('native-startup-metric',{detail:{firstFrameMs:" +
            startupDurationMs +
            "}}));";
        webView.post(() -> webView.evaluateJavascript(metricScript, null));
    }

    private WebView getWebViewOrNull() {
        return getBridge() != null ? getBridge().getWebView() : null;
    }
}
