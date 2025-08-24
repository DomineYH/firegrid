/**
 * Game 클래스 - 게임의 메인 컨트롤러 (리팩터링 버전)
 * PixiJS 렌더링, 게임 루프, 상태 관리
 */

import { Application } from 'pixi.js';
import { ConfigManager } from '@/core/ConfigManager';
import { Renderer } from '@/renderer/Renderer';
import { GameState } from '@/game/GameState';
import { SessionManager } from '@/game/SessionManager';
import { InputManager } from '@/game/InputManager';
import { AssetLoader } from '@/assets/AssetLoader';
import { GamePhaseManager, GamePhase } from '@/game/GamePhaseManager';
import { GameEventHandler } from '@/game/GameEventHandler';
import { FireControl } from '@/game/FireControl';
import { SoundManager } from '@/audio/SoundManager';
import { AudioLoader } from '@/audio/AudioLoader';
import { SoundPool } from '@/audio/SoundPool';
import { AudioConfig } from '@/audio/AudioConfig';

export class Game {
    private container: HTMLElement;
    private config: ConfigManager;
    private pixiApp?: Application;
    
    // 게임 시스템들
    private renderer?: Renderer;
    private gameState?: GameState;
    private sessionManager?: SessionManager;
    private inputManager?: InputManager;
    private assetLoader?: AssetLoader;
    private phaseManager?: GamePhaseManager;
    private eventHandler?: GameEventHandler;
    private fireControl?: FireControl;
    
    // 오디오 시스템들
    private soundManager?: SoundManager;
    private audioLoader?: AudioLoader;
    private soundPool?: SoundPool;
    private audioConfig?: AudioConfig;
    
    // 게임 루프
    private isInitialized = false;
    private gameLoop?: number;
    private lastFrameTime = 0;
    
    // 성능 모니터링 (개발 모드)
    private frameCount = 0;
    private fpsDisplay = 0;

    constructor(container: HTMLElement) {
        this.container = container;
        this.config = ConfigManager.getInstance();
        
        // 전역 콜백으로 등록 (Google Maps API 로드 후 호출됨)
        (window as any).fireGridApp = this;
        
        console.log('🎮 Game 인스턴스 생성');
    }

    /**
     * Google Maps API 로드 완료 콜백
     */
    onGoogleMapsReady(): void {
        console.log('🗺️ Google Maps API 로드 완료 - 게임에서 처리');
        // 이미 초기화된 경우 렌더러에서 지도 재활성화 시도
        if (this.renderer) {
            console.log('🔄 렌더러에 Google Maps 준비 상태 전달');
            this.renderer.reactivateGoogleMaps().catch(error => {
                console.warn('⚠️ Google Maps 재활성화 실패:', error);
            });
        }
    }

    /**
     * 게임 초기화
     */
    async initialize(): Promise<void> {
        try {
            console.log('🔧 게임 시스템 초기화 시작...');

            await this.initializePixi();
            await this.initializeAudio();
            await this.initializeAssets();
            await this.initializeSystems();
            this.setupEventListeners();

            this.isInitialized = true;
            console.log('✅ 게임 초기화 완료');

        } catch (error) {
            console.error('💥 게임 초기화 실패:', error);
            throw error;
        }
    }

    /**
     * PixiJS 초기화
     */
    private async initializePixi(): Promise<void> {
        const rendererConfig = this.config.get('renderer');

        this.pixiApp = new Application({
            width: rendererConfig.width,
            height: rendererConfig.height,
            backgroundColor: rendererConfig.backgroundColor,
            antialias: rendererConfig.antialias,
            resolution: rendererConfig.resolution,
            autoDensity: rendererConfig.autoDensity,
        });

        // 캔버스를 DOM에 추가
        this.container.appendChild(this.pixiApp.view as HTMLCanvasElement);
        this.setupCanvasStyles();

        console.log('✅ PixiJS 초기화 완료');
    }

    /**
     * 오디오 시스템 초기화
     */
    private async initializeAudio(): Promise<void> {
        try {
            // 오디오 설정 관리자 초기화
            this.audioConfig = new AudioConfig();
            
            // 사운드 매니저 초기화
            this.soundManager = new SoundManager();
            await this.soundManager.initialize();
            
            // 사용자 상호작용 대기를 위한 이벤트 리스너 설정
            const handleUserInteraction = () => {
                if (this.soundManager) {
                    this.soundManager.handleUserInteraction();
                    document.removeEventListener('click', handleUserInteraction);
                    document.removeEventListener('keydown', handleUserInteraction);
                    document.removeEventListener('touchstart', handleUserInteraction);
                }
            };
            
            document.addEventListener('click', handleUserInteraction);
            document.addEventListener('keydown', handleUserInteraction);
            document.addEventListener('touchstart', handleUserInteraction);
            
            // 오디오 설정 변경 이벤트 리스너
            this.audioConfig.on('config-changed', (event) => {
                this.handleAudioConfigChange(event);
            });
            
            console.log('🎵 오디오 시스템 초기화 완료');
            
        } catch (error) {
            console.warn('⚠️ 오디오 시스템 초기화 실패, 계속 진행:', error);
            // 오디오 없이도 게임은 진행 가능
        }
    }

    /**
     * 오디오 설정 변경 처리
     */
    private handleAudioConfigChange(event: any): void {
        if (!this.soundManager || !this.audioConfig) return;
        
        switch (event.type) {
            case 'master-volume':
                this.soundManager.setMasterVolume(event.value);
                break;
            case 'category-volume':
                this.soundManager.setCategoryVolume(event.category, event.value);
                break;
            case 'enabled':
                // 사운드 활성화/비활성화 처리는 AudioConfig에서 자동 처리
                break;
        }
    }

    /**
     * 캔버스 스타일 설정
     */
    private setupCanvasStyles(): void {
        if (!this.pixiApp?.view) return;
        
        const canvas = this.pixiApp.view as HTMLCanvasElement;
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.zIndex = '10'; // 지도 컨테이너보다 위에 표시
        canvas.style.position = 'relative'; // z-index 적용을 위한 position 설정
    }

    /**
     * 자산 로더 초기화
     */
    private async initializeAssets(): Promise<void> {
        if (!this.pixiApp) {
            throw new Error('PixiJS가 초기화되지 않았습니다');
        }

        this.assetLoader = new AssetLoader();
        await this.assetLoader.loadEssentialAssets();

        console.log('✅ 필수 자산 로드 완료');
    }

    /**
     * 게임 시스템들 초기화
     */
    private async initializeSystems(): Promise<void> {
        if (!this.pixiApp) {
            throw new Error('PixiJS가 초기화되지 않았습니다');
        }

        // 기본 시스템들 초기화 (지도 모드 활성화)
        this.renderer = new Renderer(this.pixiApp, true); // 지도 모드 활성화
        await this.renderer.initialize();

        this.gameState = new GameState();
        this.sessionManager = new SessionManager();
        
        this.inputManager = new InputManager(this.pixiApp.view as HTMLCanvasElement);
        this.inputManager.initialize();

        // 페이즈 매니저 초기화
        this.phaseManager = new GamePhaseManager(
            this.renderer,
            this.gameState,
            this.sessionManager
        );

        // 이벤트 핸들러 초기화
        this.eventHandler = new GameEventHandler(this.pixiApp, this.renderer);

        // FireControl 초기화
        this.fireControl = new FireControl(
            this.renderer,
            this.gameState,
            this.sessionManager
        );

        this.connectSystems();
        console.log('✅ 게임 시스템 초기화 완료');
    }

    /**
     * 시스템 간 이벤트 연결
     */
    private connectSystems(): void {
        if (!this.inputManager || !this.gameState || !this.renderer) {
            return;
        }

        // 입력 이벤트를 게임 상태로 전달
        this.inputManager.on('target-select', (position) => {
            this.handleTargetSelect(position);
        });

        this.inputManager.on('fire-request', (position) => {
            this.handleFireRequest(position);
        });

        // 게임 상태 변경을 렌더러로 전달
        this.gameState.on('state-changed', (newState) => {
            this.renderer?.updateGameState(newState);
        });

        // MainMenu 이벤트와 GamePhaseManager 연결
        const mainMenu = this.renderer.getMainMenu();
        if (mainMenu && this.phaseManager) {
            mainMenu.on('startGame', () => {
                console.log('🚀 게임 시작 이벤트 수신 -> PLAYING 페이즈로 전환');
                this.phaseManager?.setPhase(GamePhase.PLAYING);
            });

            mainMenu.on('showTutorial', () => {
                console.log('📖 튜토리얼 이벤트 수신 -> TUTORIAL 페이즈로 전환');
                this.phaseManager?.setPhase(GamePhase.TUTORIAL);
            });

            // '설정' 및 '크레딧' 버튼 이벤트도 연결 (향후 구현용)
            mainMenu.on('showSettings', () => {
                console.log('⚙️ 설정 이벤트 수신 (구현 예정)');
            });

            mainMenu.on('showCredits', () => {
                console.log('📜 크레딧 이벤트 수신 (구현 예정)');
            });
        }
    }

    /**
     * 이벤트 리스너 설정
     */
    private setupEventListeners(): void {
        this.eventHandler?.setupEventListeners(
            () => this.handleResize(),
            () => this.handleFocusLost(),
            () => this.handleFocusGained(),
            (event) => this.handleKeyDown(event)
        );
    }

    /**
     * 게임 시작
     */
    async start(): Promise<void> {
        if (!this.isInitialized || !this.phaseManager) {
            throw new Error('게임이 초기화되지 않았습니다');
        }

        console.log('🚀 게임 시작');
        
        // 메뉴 화면으로 전환
        await this.phaseManager.setPhase(GamePhase.MENU);
        
        // 게임 루프 시작
        this.startGameLoop();
    }

    /**
     * 게임 루프 시작
     */
    private startGameLoop(): void {
        const gameLoop = (currentTime: number) => {
            const deltaTime = currentTime - this.lastFrameTime;
            this.lastFrameTime = currentTime;

            // 게임 업데이트
            this.update(deltaTime);

            // FPS 모니터링 (개발 모드)
            if (__DEV__) {
                this.updateFPS(currentTime);
            }

            // 다음 프레임 예약
            this.gameLoop = requestAnimationFrame(gameLoop);
        };

        this.gameLoop = requestAnimationFrame(gameLoop);
        console.log('🔄 게임 루프 시작');
    }

    /**
     * 게임 업데이트
     */
    private update(deltaTime: number): void {
        if (!this.isInitialized || this.phaseManager?.phase === GamePhase.PAUSED) {
            return;
        }

        // 게임 상태 업데이트
        this.gameState?.update(deltaTime);

        // 렌더링 업데이트
        this.renderer?.update(deltaTime);
    }

    /**
     * FPS 업데이트 (개발 모드)
     */
    private updateFPS(currentTime: number): void {
        this.frameCount++;
        
        if (this.frameCount >= 60) { // 매 60프레임마다 업데이트
            this.fpsDisplay = Math.round(60000 / (currentTime - this.lastFrameTime));
            this.frameCount = 0;

            // 낮은 FPS 경고
            if (this.fpsDisplay < 30) {
                console.warn(`⚠️ 낮은 FPS: ${this.fpsDisplay}`);
            }
        }
    }

    // 이벤트 핸들러들
    private handleTargetSelect(position: [number, number]): void {
        if (this.phaseManager?.phase === GamePhase.PLAYING && this.fireControl) {
            this.fireControl.selectTarget(position[0], position[1]);
            this.playSoundEffect('target-select');
        }
    }

    private handleFireRequest(_position: [number, number]): void {
        if (this.phaseManager?.phase === GamePhase.PLAYING && this.fireControl) {
            this.playSoundEffect('cannon-fire');
            this.fireControl.fire().catch(error => {
                console.error('💥 발사 실패:', error);
            });
        }
    }

    private handleResize(): void {
        if (!this.pixiApp) return;

        const newWidth = window.innerWidth;
        const newHeight = window.innerHeight;
        
        this.eventHandler?.handleResize(newWidth, newHeight);
    }

    private handleFocusLost(): void {
        this.phaseManager?.handleFocusLost();
    }

    private handleFocusGained(): void {
        this.phaseManager?.handleFocusGained();
    }

    private handleKeyDown(event: KeyboardEvent): void {
        // FDC-Assist 요청 (A 키)
        if (event.key === 'a' || event.key === 'A') {
            if (this.phaseManager?.phase === GamePhase.PLAYING && this.fireControl) {
                this.playSoundEffect('fdc-assist');
                this.fireControl.requestAssist().catch(error => {
                    console.error('📡 FDC-Assist 요청 실패:', error);
                });
                event.preventDefault();
                return;
            }
        }
        
        // 파워 조정 (Q/E 키)
        if (event.key === 'q' || event.key === 'Q') {
            if (this.phaseManager?.phase === GamePhase.PLAYING && this.fireControl) {
                this.playSoundEffect('power-adjust');
                this.fireControl.adjustPower(-5);
                event.preventDefault();
                return;
            }
        }
        if (event.key === 'e' || event.key === 'E') {
            if (this.phaseManager?.phase === GamePhase.PLAYING && this.fireControl) {
                this.playSoundEffect('power-adjust');
                this.fireControl.adjustPower(5);
                event.preventDefault();
                return;
            }
        }

        const handled = this.phaseManager?.handleKeyInput(event);
        if (handled) {
            event.preventDefault();
        }
    }

    /**
     * 사운드 효과 재생 헬퍼 메소드
     */
    private playSoundEffect(soundName: string): void {
        if (!this.soundManager || !this.audioConfig?.isEnabled()) {
            return;
        }

        // 사운드 카테고리별 분류
        let category: 'sfx' | 'music' | 'ui' = 'sfx';
        if (soundName.includes('ui') || soundName.includes('menu')) {
            category = 'ui';
        } else if (soundName.includes('bgm') || soundName.includes('music')) {
            category = 'music';
        }

        // 실제 볼륨 계산
        const volume = this.audioConfig.getActualVolume(category);
        
        this.soundManager.play(soundName, {
            volume,
            category
        }).catch(error => {
            console.warn(`사운드 재생 실패: ${soundName}`, error);
        });
    }

    /**
     * 배경음악 재생
     */
    private playBackgroundMusic(musicName: string): void {
        if (!this.soundManager || !this.audioConfig?.isEnabled()) {
            return;
        }

        const volume = this.audioConfig.getActualVolume('music');
        
        this.soundManager.play(musicName, {
            volume,
            category: 'music',
            loop: true
        }).catch(error => {
            console.warn(`배경음악 재생 실패: ${musicName}`, error);
        });
    }

    /**
     * 배경음악 중단
     */
    private stopBackgroundMusic(): void {
        if (!this.soundManager) return;
        
        // 배경음악은 보통 루프로 재생되므로 모든 음악 카테고리 사운드 중단
        // 실제 구현에서는 현재 재생 중인 BGM ID를 추적하여 정확히 중단
        console.log('배경음악 중단 (구현 예정)');
    }

    /**
     * 게임 종료 및 정리
     */
    destroy(): void {
        console.log('🛑 게임 정리 시작...');

        // 게임 루프 중지
        if (this.gameLoop) {
            cancelAnimationFrame(this.gameLoop);
            this.gameLoop = undefined;
        }

        // 시스템 정리
        this.phaseManager?.destroy();
        this.inputManager?.destroy();
        this.renderer?.destroy();
        this.gameState?.destroy();
        this.sessionManager?.destroy();
        this.eventHandler?.destroy();

        // 오디오 시스템 정리
        this.soundManager?.destroy();
        this.audioLoader?.destroy();
        this.soundPool?.destroy();
        this.audioConfig?.destroy();

        // PixiJS 정리
        if (this.pixiApp) {
            this.pixiApp.destroy(true, { children: true, texture: true });
            this.pixiApp = undefined;
        }

        // 이벤트 리스너 제거
        this.removeEventListeners();

        this.isInitialized = false;
        console.log('✅ 게임 정리 완료');
    }

    /**
     * 이벤트 리스너 제거
     */
    private removeEventListeners(): void {
        this.eventHandler?.removeEventListeners(
            () => this.handleResize(),
            () => this.handleFocusLost(),
            () => this.handleFocusGained(),
            (event) => this.handleKeyDown(event)
        );
    }

    // 게터들
    get phase(): GamePhase | undefined {
        return this.phaseManager?.phase;
    }

    get fps(): number {
        return this.fpsDisplay;
    }

    get initialized(): boolean {
        return this.isInitialized;
    }
}