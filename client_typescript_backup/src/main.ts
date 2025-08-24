/**
 * FireGrid 메인 엔트리포인트
 * PixiJS 기반 2D Wave Defense 게임
 */

import { Game } from '@/game/Game';
import { ConfigManager } from '@/core/ConfigManager';
import GoogleMapsLoader from '@/utils/GoogleMapsLoader';

// 전역 타입 선언
declare global {
    const __DEV__: boolean;
    const __VERSION__: string;
}

/**
 * 애플리케이션 초기화
 */
class FireGridApp {
    private game?: Game;
    private isInitialized = false;

    /**
     * 앱 시작
     */
    async start(): Promise<void> {
        try {
            console.log('🚀 FireGrid 시작 중...');
            console.log(`📝 버전: ${__VERSION__}`);
            console.log(`🔧 개발 모드: ${__DEV__}`);

            // 환경 초기화
            await this.initializeEnvironment();

            // 게임 인스턴스 생성
            await this.initializeGame();

            // 게임 시작
            await this.startGame();

            console.log('✅ FireGrid 초기화 완료');
        } catch (error) {
            console.error('💥 FireGrid 초기화 실패:', error);
            this.showErrorMessage(error as Error);
        }
    }

    /**
     * 환경 초기화 (개선된 순서 제어)
     */
    private async initializeEnvironment(): Promise<void> {
        // 설정 관리자 초기화
        ConfigManager.initialize();

        // 브라우저 호환성 검사
        this.checkBrowserCompatibility();

        // Google Maps API 로드 (블로킹하지 않고 병렬 실행)
        // 게임 초기화와 동시에 진행하되, 실패해도 게임 진행에 영향 없음
        const mapLoadPromise = this.loadGoogleMapsAPI();

        // 성능 모니터링 시작
        if (__DEV__) {
            this.startPerformanceMonitoring();
        }

        // 지도 로드 상태를 기다리지 않고 게임 초기화로 진행
        // 단, 지도 로드가 완료되면 결과를 처리
        mapLoadPromise.catch(error => {
            console.log('🔄 지도 없이 게임 계속 진행:', error.message);
        });
    }

    /**
     * 게임 초기화
     */
    private async initializeGame(): Promise<void> {
        const gameContainer = document.getElementById('game-container');
        if (!gameContainer) {
            throw new Error('게임 컨테이너를 찾을 수 없습니다');
        }

        // 로딩 메시지 업데이트
        this.updateLoadingMessage('게임 엔진 초기화 중...');

        // Game 인스턴스 생성
        this.game = new Game(gameContainer);
        
        // 게임 초기화
        await this.game.initialize();
        
        this.isInitialized = true;
    }

    /**
     * 게임 시작
     */
    private async startGame(): Promise<void> {
        if (!this.game || !this.isInitialized) {
            throw new Error('게임이 초기화되지 않았습니다');
        }

        // 로딩 화면 제거
        this.hideLoadingScreen();

        // 게임 루프 시작
        await this.game.start();
    }

    /**
     * 브라우저 호환성 검사
     */
    private checkBrowserCompatibility(): void {
        const missing: string[] = [];

        // WebGL 지원 확인
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) missing.push('WebGL');

        // WebGL2 지원 확인 (선택사항)
        const gl2 = canvas.getContext('webgl2');
        if (!gl2) console.warn('⚠️ WebGL2 미지원 - 성능이 제한될 수 있습니다');

        // AudioContext 확인
        if (!window.AudioContext && !(window as any).webkitAudioContext) {
            missing.push('AudioContext');
        }

        // 기타 필수 기능
        if (!window.requestAnimationFrame) missing.push('requestAnimationFrame');
        if (!window.localStorage) missing.push('localStorage');

        if (missing.length > 0) {
            throw new Error(`브라우저에서 다음 기능을 지원하지 않습니다: ${missing.join(', ')}`);
        }

        console.log('✅ 브라우저 호환성 검사 통과');
    }

    /**
     * 성능 모니터링 시작 (개발 모드)
     */
    private startPerformanceMonitoring(): void {
        // FPS 모니터링
        let lastTime = performance.now();
        let frameCount = 0;
        let fpsDisplay = 0;

        const measureFPS = (currentTime: number) => {
            frameCount++;
            
            if (currentTime - lastTime >= 1000) {
                fpsDisplay = Math.round((frameCount * 1000) / (currentTime - lastTime));
                frameCount = 0;
                lastTime = currentTime;

                // 콘솔에 FPS 출력 (낮은 FPS 경고)
                if (fpsDisplay < 30) {
                    console.warn(`⚠️ 낮은 FPS: ${fpsDisplay}`);
                }
            }

            requestAnimationFrame(measureFPS);
        };

        requestAnimationFrame(measureFPS);
        console.log('📊 성능 모니터링 활성화');
    }

    /**
     * 로딩 메시지 업데이트
     */
    private updateLoadingMessage(message: string): void {
        const loadingElement = document.querySelector('#loading p');
        if (loadingElement) {
            loadingElement.textContent = message;
        }
    }

    /**
     * 로딩 화면 숨기기
     */
    private hideLoadingScreen(): void {
        const loadingElement = document.getElementById('loading');
        if (loadingElement) {
            loadingElement.style.opacity = '0';
            loadingElement.style.transition = 'opacity 0.5s ease-out';
            
            setTimeout(() => {
                loadingElement.style.display = 'none';
            }, 500);
        }
    }

    /**
     * 오류 메시지 표시
     */
    private showErrorMessage(error: Error): void {
        const container = document.getElementById('game-container');
        if (container) {
            container.innerHTML = `
                <div style="text-align: center; color: #ff4444; padding: 40px;">
                    <h2>💥 게임 초기화 실패</h2>
                    <p style="margin: 20px 0; font-family: monospace;">
                        ${error.message}
                    </p>
                    <button onclick="location.reload()" 
                            style="padding: 10px 20px; background: #444; color: #fff; border: none; border-radius: 4px; cursor: pointer;">
                        다시 시도
                    </button>
                </div>
            `;
        }
    }

    /**
     * Google Maps API 로드 (개선된 타이밍 제어)
     */
    private async loadGoogleMapsAPI(): Promise<void> {
        try {
            this.updateLoadingMessage('Google Maps API 로드 중...');
            
            const loader = GoogleMapsLoader.getInstance();
            
            // 타임아웃과 함께 로드 시도
            const loadPromise = loader.load();
            const timeoutPromise = new Promise<void>((_, reject) => {
                setTimeout(() => {
                    reject(new Error('Google Maps API 로드 타임아웃 (8초)'));
                }, 8000);
            });
            
            await Promise.race([loadPromise, timeoutPromise]);
            console.log('✅ Google Maps API 로드 완료');
            
        } catch (error) {
            console.warn('⚠️ Google Maps API 로드 실패, 일반 모드로 진행:', error);
            // 게임에 지도 비활성화 신호 전송
            this.notifyMapLoadFailure();
        }
    }

    /**
     * 지도 로드 실패 알림 (게임이 이미 시작된 경우)
     */
    private notifyMapLoadFailure(): void {
        if (this.game && this.isInitialized) {
            // 게임이 이미 실행 중이면 지도 모드 비활성화 신호 전송
            const customEvent = new CustomEvent('mapLoadFailure', {
                detail: { fallbackMode: true }
            });
            document.dispatchEvent(customEvent);
        }
    }

    /**
     * 앱 종료
     */
    stop(): void {
        if (this.game) {
            this.game.destroy();
            this.game = undefined;
        }
        this.isInitialized = false;
        console.log('🛑 FireGrid 종료');
    }
}

// 앱 인스턴스 생성 및 시작
const app = new FireGridApp();

// DOM 로드 완료 후 시작
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.start());
} else {
    app.start();
}

// 에러 핸들링
window.addEventListener('error', (event) => {
    console.error('전역 오류:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('처리되지 않은 Promise 거부:', event.reason);
    event.preventDefault();
});

// 개발 모드에서 전역 접근 허용
if (__DEV__) {
    (window as any).fireGridApp = app;
}

export default app;