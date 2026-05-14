import { Camera, CameraResultType, CameraSource, type Photo } from '@capacitor/camera';
import { Geolocation, type Position } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';

export async function getCurrentLocation(): Promise<Position | null> {
    try {
        const permission = await Geolocation.checkPermissions();
        if (permission.location !== 'granted') {
            await Geolocation.requestPermissions();
        }

        return await Geolocation.getCurrentPosition({
            enableHighAccuracy: false,
            timeout: 10000,
        });
    } catch (error) {
        console.warn('Location unavailable:', error);
        return null;
    }
}

export async function capturePhoto(): Promise<Photo | null> {
    try {
        const permission = await Camera.checkPermissions();
        if (permission.camera !== 'granted' && permission.photos !== 'granted') {
            await Camera.requestPermissions();
        }

        return await Camera.getPhoto({
            quality: 80,
            allowEditing: false,
            source: CameraSource.Prompt,
            resultType: CameraResultType.Uri,
        });
    } catch (error) {
        console.warn('Camera unavailable:', error);
        return null;
    }
}

type ReminderOptions = {
    id: number;
    title: string;
    body: string;
    afterMinutes: number;
};

export async function scheduleReminder(options: ReminderOptions): Promise<boolean> {
    try {
        const permission = await LocalNotifications.checkPermissions();
        if (permission.display !== 'granted') {
            await LocalNotifications.requestPermissions();
        }

        await LocalNotifications.schedule({
            notifications: [
                {
                    id: options.id,
                    title: options.title,
                    body: options.body,
                    schedule: {
                        at: new Date(Date.now() + options.afterMinutes * 60_000),
                        allowWhileIdle: true,
                    },
                },
            ],
        });

        return true;
    } catch (error) {
        console.warn('Local notification unavailable:', error);
        return false;
    }
}
