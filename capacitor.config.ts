import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'core.learning',
    appName: 'CORE',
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
            backgroundColor: '#000000',
            androidSplashResourceName: 'splash',
            androidScaleType: 'CENTER_CROP',
            showSpinner: false,
            splashFullScreen: true,
            splashImmersive: true,
        },
        StatusBar: {
            style: 'DARK',
            backgroundColor: '#000000',
        },
        Keyboard: {
            resize: 'body',
            style: 'DARK',
            resizeOnFullScreen: true,
        },
        GoogleAuth: {
            scopes: ['profile', 'email'],
            serverClientId: '363077965220-lcgqpijo865olq9o9fbmp8ls8vbjq47q.apps.googleusercontent.com',
            forceCodeForRefreshToken: true,
        },
    },
    android: {
        allowMixedContent: false,    // Security: no http in https
        captureInput: true,          // Needed for voice/mic features
        webContentsDebuggingEnabled: false, // Set true only during dev
    },
};

export default config;
