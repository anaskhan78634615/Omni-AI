package com.omni.ai;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Button;
import android.util.Log;

public class MainActivity extends Activity {

    private WebView web;
    private ProgressBar progress;
    private LinearLayout errorPanel;
    private TextView errorText;
    private ValueCallback<Uri[]> files;

    private boolean pageFailed = false;

    private final android.os.Handler handler =
        new android.os.Handler(android.os.Looper.getMainLooper());

    private final Runnable timeout = () -> {
        if (!pageFailed) {
            showError("Page loading timed out. Check your connection and retry.");
        }
    };

    private static final String HOME =
        "https://omni-ai-neon.vercel.app/";

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);

        progress = new ProgressBar(
            this,
            null,
            android.R.attr.progressBarStyleHorizontal
        );

        progress.setMax(100);

        root.addView(progress,
            new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                8
            )
        );

        web = new WebView(this);
        web.setBackgroundColor(Color.WHITE);

        root.addView(web,
            new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1
            )
        );

        errorPanel = new LinearLayout(this);
        errorPanel.setOrientation(LinearLayout.VERTICAL);
        errorPanel.setPadding(32, 32, 32, 32);
        errorPanel.setVisibility(View.GONE);

        errorText = new TextView(this);
        errorText.setTextColor(Color.BLACK);
        errorText.setTextSize(16);

        Button retry = new Button(this);
        retry.setText("Retry");
        retry.setOnClickListener(v -> loadHome());

        errorPanel.addView(errorText);
        errorPanel.addView(retry);

        root.addView(errorPanel);

        setContentView(root);

        // WebView settings
        WebSettings s = web.getSettings();

        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);

        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);

        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);

        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        s.setMixedContentMode(
            WebSettings.MIXED_CONTENT_NEVER_ALLOW
        );

        s.setSupportZoom(false);

        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebViewClient(new WebViewClient() {

            @Override
            public boolean shouldOverrideUrlLoading(
                WebView v,
                WebResourceRequest r
            ) {
                Uri u = r.getUrl();

                return !(
                    "https".equals(u.getScheme()) &&
                    "omni-ai-neon.vercel.app".equals(u.getHost())
                );
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                WebView v,
                String url
            ) {
                Uri u = Uri.parse(url);

                return !(
                    "https".equals(u.getScheme()) &&
                    "omni-ai-neon.vercel.app".equals(u.getHost())
                );
            }

            @Override
            public void onPageStarted(
                WebView view,
                String url,
                android.graphics.Bitmap favicon
            ) {
                pageFailed = false;

                handler.removeCallbacks(timeout);
                handler.postDelayed(timeout, 30000);

                progress.setVisibility(View.VISIBLE);
                errorPanel.setVisibility(View.GONE);
            }

            // FIXED: Display loaded webpage without
            // incorrect HTML element detection.
            @Override
            public void onPageFinished(
                WebView view,
                String url
            ) {
                super.onPageFinished(view, url);

                handler.removeCallbacks(timeout);
                progress.setVisibility(View.GONE);

                if (!pageFailed) {
                    errorPanel.setVisibility(View.GONE);
                    web.setVisibility(View.VISIBLE);

                    web.requestLayout();
                    web.invalidate();
                }
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
            ) {
                if (request.isForMainFrame()) {
                    showError(
                        "Unable to load Omni AI.\n\n" +
                        error.getDescription()
                    );
                }
            }

            @Override
            public void onReceivedHttpError(
                WebView view,
                WebResourceRequest request,
                WebResourceResponse response
            ) {
                if (request.isForMainFrame()) {
                    showError(
                        "Server error: " +
                        response.getStatusCode()
                    );
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {

            @Override
            public void onProgressChanged(
                WebView view,
                int newProgress
            ) {
                progress.setProgress(newProgress);

                if (newProgress == 100) {
                    progress.setVisibility(View.GONE);
                }
            }

            @Override
            public boolean onConsoleMessage(
                ConsoleMessage message
            ) {
                Log.d(
                    "OmniAI-WebView",
                    message.messageLevel().name() +
                    " | Line: " + message.lineNumber()
                );

                return true;
            }

            @Override
            public boolean onShowFileChooser(
                WebView v,
                ValueCallback<Uri[]> cb,
                FileChooserParams p
            ) {
                if (files != null) {
                    files.onReceiveValue(null);
                }

                files = cb;

                try {
                    startActivityForResult(
                        p.createIntent(),
                        42
                    );
                } catch (Exception e) {
                    files.onReceiveValue(null);
                    files = null;
                }

                return true;
            }

            @Override
            public void onPermissionRequest(
                PermissionRequest request
            ) {
                request.deny();
            }
        });

        loadHome();
    }

    private void loadHome() {
        pageFailed = false;

        handler.removeCallbacks(timeout);

        errorPanel.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);

        progress.setProgress(0);
        progress.setVisibility(View.VISIBLE);

        web.stopLoading();
        web.loadUrl(HOME);
    }

    private void showError(String message) {
        pageFailed = true;

        handler.removeCallbacks(timeout);

        progress.setVisibility(View.GONE);
        web.setVisibility(View.GONE);

        errorText.setText(message);
        errorPanel.setVisibility(View.VISIBLE);
    }

    @Override
    protected void onActivityResult(
        int req,
        int result,
        Intent data
    ) {
        super.onActivityResult(req, result, data);

        if (req == 42 && files != null) {

            files.onReceiveValue(
                WebChromeClient.FileChooserParams
                    .parseResult(result, data)
            );

            files = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {

        handler.removeCallbacks(timeout);

        if (files != null) {
            files.onReceiveValue(null);
            files = null;
        }

        if (web != null) {
            web.stopLoading();
            web.destroy();
        }

        super.onDestroy();
    }
}
