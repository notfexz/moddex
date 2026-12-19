package com.fexzd.inject;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.BufferedReader;
import java.io.InputStreamReader;

public class MainActivity extends Activity {

    private static final String MENU_VERSION = "1.0.0";
    private static final String INJECT_COMMAND =
            "sh '/storage/emulated/0/Download/FexzdClient/run-android.sh'";

    private static final int COLOR_BG = Color.parseColor("#021408");
    private static final int COLOR_CARD = Color.parseColor("#062A12");
    private static final int COLOR_CARD_BORDER = Color.parseColor("#1F6B35");
    private static final int COLOR_RED = Color.parseColor("#8F0A12");
    private static final int COLOR_RED_BRIGHT = Color.parseColor("#C4121E");
    private static final int COLOR_WHITE = Color.parseColor("#FFFFFF");
    private static final int COLOR_GREEN = Color.parseColor("#59D97A");

    private Button injectButton;
    private TextView statusView;
    private TextView outputView;

    private int dp(int value) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value,
                getResources().getDisplayMetrics());
    }

    private GradientDrawable box(int fill, int stroke, int radiusDp) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fill);
        d.setCornerRadius(dp(radiusDp));
        if (stroke != 0) {
            d.setStroke(dp(2), stroke);
        }
        return d;
    }

    private TextView text(String value, float sizeSp, int color, boolean bold) {
        TextView tv = new TextView(this);
        tv.setText(value);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        tv.setTextColor(color);
        if (bold) {
            tv.setTypeface(Typeface.DEFAULT_BOLD);
        }
        return tv;
    }

    private Button button(String label, float sizeSp, int fill, View.OnClickListener listener) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        b.setTextColor(COLOR_WHITE);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setAllCaps(false);
        b.setBackground(box(fill, COLOR_RED_BRIGHT, 10));
        b.setPadding(dp(14), dp(10), dp(14), dp(10));
        b.setOnClickListener(listener);
        return b;
    }

    private void openUrl(String url) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            statusView.setText("No browser found to open " + url);
        } catch (Exception e) {
            statusView.setText("Could not open link: " + e.getMessage());
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(COLOR_BG);
        getWindow().setNavigationBarColor(COLOR_BG);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(COLOR_BG);
        scroll.setFillViewport(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(28), dp(22), dp(28), dp(22));
        scroll.addView(root);

        // Header
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        root.addView(header);

        TextView title = text("FexzdInject", 34f, COLOR_WHITE, true);
        header.addView(title);

        TextView subtitle = text("Scary Baboon  |  Rooted Android  |  Menu v" + MENU_VERSION,
                14f, COLOR_GREEN, false);
        header.addView(subtitle);

        View gap1 = new View(this);
        header.addView(gap1, new LinearLayout.LayoutParams(1, dp(14)));

        // Credits card
        LinearLayout credits = new LinearLayout(this);
        credits.setOrientation(LinearLayout.VERTICAL);
        credits.setBackground(box(COLOR_CARD, COLOR_CARD_BORDER, 14));
        credits.setPadding(dp(18), dp(16), dp(18), dp(16));
        root.addView(credits, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        TextView creditsTitle = text("CREDITS", 13f, COLOR_RED_BRIGHT, true);
        credits.addView(creditsTitle);

        credits.addView(text("Made with Freebuff", 16f, COLOR_WHITE, true));
        credits.addView(text("Owner / GitHub: notfexz.github.io", 14f, COLOR_GREEN, false));
        credits.addView(text("Stripes: stripes.lol/fexz", 14f, COLOR_GREEN, false));
        credits.addView(text("Based on the Stripes BWAH menu", 14f, COLOR_WHITE, false));
        credits.addView(text("FexzdClient menu version " + MENU_VERSION, 14f, COLOR_WHITE, false));

        LinearLayout links = new LinearLayout(this);
        links.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams linksLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        linksLp.topMargin = dp(10);
        credits.addView(links, linksLp);

        Button website = button("Website", 12f, COLOR_RED, new View.OnClickListener() {
            public void onClick(View v) { openUrl("https://notfexz.github.io/fexzdclient/"); }
        });
        Button freebuff = button("Freebuff", 12f, COLOR_RED, new View.OnClickListener() {
            public void onClick(View v) { openUrl("https://freebuff.com"); }
        });
        Button github = button("GitHub", 12f, COLOR_RED, new View.OnClickListener() {
            public void onClick(View v) { openUrl("https://notfexz.github.io"); }
        });
        Button stripes = button("stripes.lol", 12f, COLOR_RED, new View.OnClickListener() {
            public void onClick(View v) { openUrl("https://stripes.lol/fexz"); }
        });

        LinearLayout.LayoutParams linkLp = new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        linkLp.rightMargin = dp(6);
        links.addView(website, linkLp);
        LinearLayout.LayoutParams linkLp2 = new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        linkLp2.rightMargin = dp(6);
        links.addView(freebuff, linkLp2);
        LinearLayout.LayoutParams linkLp3 = new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        linkLp3.rightMargin = dp(6);
        links.addView(github, linkLp3);
        links.addView(stripes, new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        // Inject section
        View gap2 = new View(this);
        root.addView(gap2, new LinearLayout.LayoutParams(1, dp(18)));

        injectButton = button("INJECT", 22f, COLOR_RED_BRIGHT, new View.OnClickListener() {
            public void onClick(View v) { runInject(); }
        });
        injectButton.setPadding(dp(18), dp(16), dp(18), dp(16));
        root.addView(injectButton, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(68)));

        TextView cmdLabel = text("Command:", 12f, COLOR_GREEN, true);
        LinearLayout.LayoutParams cmdLabelLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        cmdLabelLp.topMargin = dp(14);
        root.addView(cmdLabel, cmdLabelLp);

        TextView cmdView = text("su -c \"" + INJECT_COMMAND + "\"", 12f, COLOR_WHITE, false);
        cmdView.setTypeface(Typeface.MONOSPACE);
        cmdView.setTextIsSelectable(true);
        cmdView.setBackground(box(COLOR_CARD, COLOR_CARD_BORDER, 8));
        cmdView.setPadding(dp(12), dp(8), dp(12), dp(8));
        LinearLayout.LayoutParams cmdLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        cmdLp.topMargin = dp(4);
        root.addView(cmdView, cmdLp);

        statusView = text("Ready. Start Scary Baboon first, then press INJECT.", 14f,
                COLOR_GREEN, false);
        LinearLayout.LayoutParams statusLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        statusLp.topMargin = dp(12);
        root.addView(statusView, statusLp);

        outputView = text("", 12f, COLOR_WHITE, false);
        outputView.setTypeface(Typeface.MONOSPACE);
        outputView.setTextIsSelectable(true);
        outputView.setBackground(box(COLOR_CARD, COLOR_CARD_BORDER, 8));
        outputView.setPadding(dp(12), dp(10), dp(12), dp(10));
        LinearLayout.LayoutParams outLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        outLp.topMargin = dp(10);
        root.addView(outputView, outLp);

        TextView footer = text("Root is required. This app runs the FexzdClient launcher command.",
                12f, COLOR_GREEN, false);
        LinearLayout.LayoutParams footerLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        footerLp.topMargin = dp(12);
        root.addView(footer, footerLp);

        setContentView(scroll);
    }

    private void runInject() {
        injectButton.setEnabled(false);
        statusView.setText("Running root command...");
        outputView.setText("");

        new Thread(new Runnable() {
            public void run() {
                final StringBuilder sb = new StringBuilder();
                int exitCode = -1;
                try {
                    Process process = new ProcessBuilder("su", "-c", INJECT_COMMAND)
                            .redirectErrorStream(true)
                            .start();
                    BufferedReader reader = new BufferedReader(
                            new InputStreamReader(process.getInputStream()));
                    String line;
                    while ((line = reader.readLine()) != null) {
                        sb.append(line).append('\n');
                    }
                    reader.close();
                    exitCode = process.waitFor();
                } catch (Exception e) {
                    sb.append("Error: ").append(e.getMessage()).append('\n');
                }

                final int code = exitCode;
                final String output = sb.toString().trim();
                runOnUiThread(new Runnable() {
                    public void run() {
                        if (code == 0) {
                            statusView.setText("Command finished with exit 0. Menu injected.");
                        } else {
                            statusView.setText("Command failed (exit " + code + "). Check root and that FexzdClient is in Downloads.");
                        }
                        outputView.setText(output.length() == 0 ? "(no output)" : output);
                        injectButton.setEnabled(true);
                    }
                });
            }
        }).start();
    }
}
