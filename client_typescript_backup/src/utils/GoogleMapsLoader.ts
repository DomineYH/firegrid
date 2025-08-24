/**
 * Google Maps API 동적 로더
 * 환경 변수에서 API 키를 가져와 Google Maps API를 로드
 */

/**
 * Google Maps API 로드 상태 관리
 */
class GoogleMapsLoader {
    private static instance: GoogleMapsLoader;
    private loadPromise?: Promise<void>;
    private isLoaded = false;
    private isLoading = false;

    private constructor() {}

    public static getInstance(): GoogleMapsLoader {
        if (!GoogleMapsLoader.instance) {
            GoogleMapsLoader.instance = new GoogleMapsLoader();
        }
        return GoogleMapsLoader.instance;
    }

    /**
     * Google Maps API 로드
     */
    public async load(): Promise<void> {
        // 이미 로드된 경우
        if (this.isLoaded) {
            return Promise.resolve();
        }

        // 로딩 중인 경우 기존 Promise 반환
        if (this.loadPromise) {
            return this.loadPromise;
        }

        // 새로운 로딩 시작
        this.loadPromise = this.loadGoogleMapsScript();
        return this.loadPromise;
    }

    /**
     * Google Maps API 스크립트 로드
     */
    private async loadGoogleMapsScript(): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                this.isLoading = true;

                // API 키 확인 (Vite define 방식으로 통일)
                const apiKey = __GOOGLE_MAPS_API_KEY__;
                if (!apiKey) {
                    throw new Error('Google Maps API 키가 설정되지 않았습니다. VITE_GOOGLE_MAPS_API_KEY 환경변수를 확인하세요.');
                }

                console.log('🗺️ Google Maps API 로드 시작...');

                // 전역 콜백 등록
                (window as any).initGoogleMaps = () => {
                    console.log('✅ Google Maps API 로드 완료');
                    this.isLoaded = true;
                    this.isLoading = false;
                    
                    // 게임에 알림 (있는 경우)
                    if ((window as any).fireGridApp?.onGoogleMapsReady) {
                        (window as any).fireGridApp.onGoogleMapsReady();
                    }
                    
                    resolve();
                };

                // 스크립트 태그 생성
                const script = document.createElement('script');
                script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=initGoogleMaps&libraries=geometry`;
                script.async = true;
                script.defer = true;

                // 에러 핸들링
                script.onerror = (error) => {
                    console.error('💥 Google Maps API 로드 실패:', error);
                    this.isLoading = false;
                    reject(new Error('Google Maps API 스크립트 로드 실패'));
                };

                // 스크립트 추가
                document.head.appendChild(script);

                // 타임아웃 설정 (8초 - main.ts와 통일)
                setTimeout(() => {
                    if (this.isLoading) {
                        console.error('💥 Google Maps API 로드 시간 초과 (8초)');
                        this.isLoading = false;
                        reject(new Error('Google Maps API 로드 시간 초과 (8초)'));
                    }
                }, 8000);

            } catch (error) {
                console.error('💥 Google Maps API 로드 중 오류:', error);
                this.isLoading = false;
                reject(error);
            }
        });
    }

    /**
     * Google Maps API 로드 상태 확인
     */
    public get loaded(): boolean {
        return this.isLoaded;
    }

    /**
     * Google Maps API 로딩 상태 확인
     */
    public get loading(): boolean {
        return this.isLoading;
    }
}

export default GoogleMapsLoader;