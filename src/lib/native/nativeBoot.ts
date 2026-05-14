import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

let isBootstrapped = false;

export async function setupNativeShell() {
    if (!Capacitor.isNativePlatform() || isBootstrapped) {
        return;
    }

    isBootstrapped = true;

    try {
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#0f172a' });
    } catch {
        // Ignore status bar errors on unsupported devices.
    }

    try {
        await SplashScreen.hide();
    } catch {
        // Splash may already be hidden.
    }

    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) {
            window.history.back();
        } else {
            CapacitorApp.exitApp();
        }
    });
}
