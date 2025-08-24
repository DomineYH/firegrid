/**
 * 전역 타입 선언
 */

// Google Maps API 전역 변수 타입 선언
declare global {
    interface Window {
        google?: typeof google;
        googleMapsReady?: boolean;
        fireGridApp?: any;
        initGoogleMaps?: () => void;
    }
    
    // Vite 환경 변수 선언
    const __DEV__: boolean;
    const __VERSION__: string;
    const __GOOGLE_MAPS_API_KEY__: string;
}

export {};