import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'com.learneng.app',
    appName: 'LearnEng',
    webDir: 'dist',
    server: {
        // Required for Firebase Google Auth redirect flow on Android
        androidScheme: 'https',
        cleartext: false,
    },
    plugins: {
        SplashScreen: {
            launchShowDuration: 2500,
            launchAutoHide: true,
            backgroundColor: '#0f172a',
            androidSplashResourceName: 'splash',
            androidScaleType: 'CENTER_CROP',
            showSpinner: false,
            splashFullScreen: true,
            splashImmersive: true,
        },
        StatusBar: {
            style: 'DARK',
            backgroundColor: '#0f172a',
        },
        Keyboard: {
            resize: 'body',
            style: 'DARK',
            resizeOnFullScreen: true,
        },
    },
    android: {
        allowMixedContent: false,    // Security: no http in https
        captureInput: true,          // Needed for voice/mic features
        webContentsDebuggingEnabled: false, // Set true only during dev
    },
};

export default config;
