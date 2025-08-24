/**
 * 렌더링 시스템
 * PixiJS 기반 2D 렌더링 관리 (Google Maps 오버레이 지원)
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import { IGameState, ITarget, IProjectile } from '@/core/types';
import { HUD } from '@/ui/HUD';
import { MainMenu } from '@/ui/MainMenu';
import { FDCAssist } from '@/ui/FDCAssist';
import { Crosshair } from '@/ui/Crosshair';
import { EffectSystem } from '@/effects/EffectSystem';
import { MapRenderer } from './MapRenderer';
import { CoordinateSystem } from '@/core/CoordinateSystem';

export class Renderer {
    private app: Application;
    
    // 렌더링 컨테이너들
    private gameContainer?: Container;
    private uiContainer?: Container;
    private effectsContainer?: Container;
    
    // UI 컴포넌트들
    private hud?: HUD;
    private mainMenu?: MainMenu;
    private fdcAssist?: FDCAssist;
    private crosshair?: Crosshair;
    private effectSystem?: EffectSystem;
    
    // 지도 관련
    private mapRenderer?: MapRenderer;
    private coordinateSystem?: CoordinateSystem;
    private mapMode: boolean = true; // 기본값: 지도 모드 활성화
    
    // 현재 게임 상태
    private currentGameState?: IGameState;
    private isInitialized = false;

    constructor(pixiApp: Application, mapMode: boolean = true) {
        this.app = pixiApp;
        this.mapMode = mapMode;
        
        // 지도 로드 실패 이벤트 리스너 등록
        this.setupMapFailureListener();
        
        console.log(`🎨 Renderer 초기화 (지도 모드: ${mapMode ? '활성' : '비활성'})`);
    }

    /**
     * 렌더러 초기화
     */
    async initialize(): Promise<void> {
        try {
            console.log('🔧 렌더링 시스템 설정 중...');

            // 지도 렌더러 초기화 (지도 모드인 경우)
            if (this.mapMode) {
                await this.initializeMapRenderer();
            }

            // 컨테이너 구조 생성
            this.createContainers();

            // 기본 스타일 설정
            this.setupBasicStyles();

            // UI 컴포넌트 초기화
            this.initializeUIComponents();

            this.isInitialized = true;
            console.log('✅ 렌더링 시스템 초기화 완료');

        } catch (error) {
            console.error('💥 렌더링 시스템 초기화 실패:', error);
            // 초기화 실패 시에도 기본적인 시스템은 구동되도록 복구 시도
            await this.emergencyRecovery();
            throw error;
        }
    }

    /**
     * 지도 로드 실패 이벤트 리스너 설정
     */
    private setupMapFailureListener(): void {
        document.addEventListener('mapLoadFailure', (event) => {
            console.log('🔄 지도 로드 실패 이벤트 수신:', event);
            if (this.mapMode) {
                this.handleMapLoadFailure();
            }
        });
    }

    /**
     * 지도 로드 실패 처리
     */
    private handleMapLoadFailure(): void {
        console.log('🔧 런타임 지도 실패 처리 시작');
        
        // 지도 컨테이너 정리
        this.cleanupFailedMapContainer();
        
        // 캔버스 가시성 보장
        this.ensureCanvasVisibility();
        
        // 일반 모드로 전환
        this.mapMode = false;
        
        // UI 복원
        this.restoreUIVisibility();
        
        // 배경 재생성
        this.recreateBackgroundForFallback();
        
        // 메인 메뉴 강제 표시 (화면이 보이지 않는 경우 대비)
        if (this.isInitialized) {
            this.showMainMenu();
        }
    }

    /**
     * Google Maps API 로드 완료 후 지도 재활성화
     */
    public async reactivateGoogleMaps(): Promise<void> {
        try {
            console.log('🔄 Google Maps 재활성화 시도...');
            
            // Google Maps API가 사용 가능한지 확인
            if (typeof google === 'undefined' || !google.maps) {
                console.warn('⚠️ Google Maps API가 아직 로드되지 않음');
                return;
            }
            
            // 이미 지도 모드인 경우 무시
            if (this.mapMode && this.mapRenderer) {
                console.log('✅ 지도가 이미 활성화됨');
                return;
            }
            
            console.log('🗺️ 지도 모드로 전환 시작...');
            
            // 지도 모드 활성화
            this.mapMode = true;
            
            // 지도 렌더러 초기화
            await this.initializeMapRenderer();
            
            // 현재 게임 상태에 맞게 렌더링 업데이트
            if (this.currentGameState) {
                this.render(this.currentGameState);
            }
            
            console.log('✅ Google Maps 재활성화 완료');
            
        } catch (error) {
            console.error('💥 Google Maps 재활성화 실패:', error);
            // 실패해도 게임은 계속 진행되도록 지도 모드만 비활성화
            this.mapMode = false;
        }
    }

    /**
     * 응급 복구 (초기화 실패 시)
     */
    private async emergencyRecovery(): Promise<void> {
        try {
            console.log('🚨 응급 복구 시작...');
            
            // 지도 모드 강제 비활성화
            this.mapMode = false;
            
            // 최소한의 컨테이너 생성
            if (!this.gameContainer || !this.uiContainer) {
                this.createContainers();
            }
            
            // 기본 배경 생성
            this.setupBasicStyles();
            
            // 캔버스 가시성 보장
            this.ensureCanvasVisibility();
            
            console.log('✅ 응급 복구 완료');
            
        } catch (error) {
            console.error('💥 응급 복구도 실패:', error);
        }
    }

    /**
     * 지도 렌더러 초기화
     */
    private async initializeMapRenderer(): Promise<void> {
        try {
            console.log('🗺️ Google Maps 렌더러 초기화 중...');
            
            // 지도 컨테이너 생성 또는 확인
            let mapContainer = document.getElementById('map-container');
            if (!mapContainer) {
                mapContainer = document.createElement('div');
                mapContainer.id = 'map-container';
                mapContainer.style.position = 'absolute';
                mapContainer.style.top = '0';
                mapContainer.style.left = '0';
                mapContainer.style.width = '100vw';
                mapContainer.style.height = '100vh';
                mapContainer.style.zIndex = '1'; // PixiJS보다 아래
                mapContainer.style.pointerEvents = 'none'; // 방어적 설정: 클릭 차단
                
                document.body.appendChild(mapContainer);
            }
            
            // 좌표 시스템 초기화
            this.coordinateSystem = new CoordinateSystem({
                gameWidthPixels: this.app.renderer.width,
                gameHeightPixels: this.app.renderer.height
            });
            
            // 지도 렌더러 생성
            this.mapRenderer = new MapRenderer('#map-container', {
                mapWidthPixels: this.app.renderer.width,
                mapHeightPixels: this.app.renderer.height,
                gameWidthPixels: this.app.renderer.width,
                gameHeightPixels: this.app.renderer.height
            });
            
            // Google Maps API 로드 대기
            await this.waitForGoogleMaps();
            
            // 지도 초기화
            await this.mapRenderer.initialize();
            
            // PixiJS 캔버스를 오버레이로 설정
            const pixiCanvas = this.app.view as HTMLCanvasElement;
            this.mapRenderer.setupPixiOverlay(pixiCanvas);
            
            console.log('✅ Google Maps 렌더러 초기화 완료');
            
        } catch (error) {
            console.error('💥 Google Maps 렌더러 초기화 실패:', error);
            console.log('🔄 일반 렌더링 모드로 전환합니다');
            
            // 지도 컨테이너 완전 제거 (블랙스크린 방지)
            this.cleanupFailedMapContainer();
            
            // PixiJS 캔버스 위치 및 가시성 보장
            this.ensureCanvasVisibility();
            
            // 일반 모드로 전환
            this.mapMode = false;
            
            // UI 시스템 완전 복원
            this.restoreUIVisibility();
            
            // 배경 재생성 (지도 모드 -> 일반 모드)
            this.recreateBackgroundForFallback();
        }
    }
    
    /**
     * Google Maps API 로드 대기
     */
    private async waitForGoogleMaps(): Promise<void> {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 50; // 5초 대기
            
            const checkGoogleMaps = () => {
                attempts++;
                
                if (window.google?.maps) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    reject(new Error('Google Maps API 로드 시간 초과'));
                } else {
                    setTimeout(checkGoogleMaps, 100);
                }
            };
            
            checkGoogleMaps();
        });
    }

    /**
     * 실패한 지도 컨테이너 완전 정리
     */
    private cleanupFailedMapContainer(): void {
        const mapContainer = document.getElementById('map-container');
        if (mapContainer) {
            console.log('🧹 실패한 지도 컨테이너 제거');
            mapContainer.remove();
        }
        
        // 혹시 남은 지도 관련 DOM 요소들도 정리
        const mapElements = document.querySelectorAll('[id*="map"], [class*="gm-"]');
        mapElements.forEach(element => {
            if (element.id !== 'game-container') {
                element.remove();
            }
        });
    }

    /**
     * PixiJS 캔버스 가시성과 위치 보장
     */
    private ensureCanvasVisibility(): void {
        const pixiCanvas = this.app.view as HTMLCanvasElement;
        if (pixiCanvas) {
            // 절대 위치 지정으로 확실한 배치
            pixiCanvas.style.position = 'absolute';
            pixiCanvas.style.top = '0';
            pixiCanvas.style.left = '0';
            pixiCanvas.style.zIndex = '15';
            pixiCanvas.style.width = '100vw';
            pixiCanvas.style.height = '100vh';
            pixiCanvas.style.pointerEvents = 'auto';
            
            // 게임 컨테이너에 확실히 부착
            const gameContainer = document.getElementById('game-container');
            if (gameContainer && !gameContainer.contains(pixiCanvas)) {
                gameContainer.appendChild(pixiCanvas);
            }
            
            console.log('🎨 PixiJS 캔버스 위치/가시성 복원 완료');
        }
    }

    /**
     * UI 시스템 가시성 복원
     */
    private restoreUIVisibility(): void {
        // 모든 UI 컨테이너 가시성 보장
        if (this.uiContainer) {
            this.uiContainer.visible = true;
            this.uiContainer.alpha = 1.0;
        }
        
        if (this.gameContainer) {
            this.gameContainer.visible = true;
            this.gameContainer.alpha = 1.0;
        }
        
        if (this.effectsContainer) {
            this.effectsContainer.visible = true;
            this.effectsContainer.alpha = 1.0;
        }
        
        console.log('👁️ UI 컨테이너 가시성 복원 완료');
    }

    /**
     * 폴백 모드를 위한 배경 재생성
     */
    private recreateBackgroundForFallback(): void {
        if (this.gameContainer) {
            // 기존 배경 제거
            const existingBg = this.gameContainer.children.find(
                child => (child as any).label === 'background'
            );
            if (existingBg) {
                this.gameContainer.removeChild(existingBg);
            }
            
            // 새 배경 생성 (일반 모드용)
            const newBackground = this.createBackground();
            (newBackground as any).label = 'background';
            this.gameContainer.addChildAt(newBackground, 0);
            
            console.log('🖼️ 폴백 모드 배경 재생성 완료');
        }
    }

    /**
     * 컨테이너 구조 생성
     */
    private createContainers(): void {
        // 게임 오브젝트 컨테이너 (배경, 타겟, 프로젝타일)
        this.gameContainer = new Container();
        (this.gameContainer as any).label = 'GameContainer';
        this.app.stage.addChild(this.gameContainer);

        // 이펙트 컨테이너 (폭발, 파티클 등)
        this.effectsContainer = new Container();
        (this.effectsContainer as any).label = 'EffectsContainer';
        this.app.stage.addChild(this.effectsContainer);

        // UI 컨테이너 (HUD, 메뉴 등)
        this.uiContainer = new Container();
        (this.uiContainer as any).label = 'UIContainer';
        this.app.stage.addChild(this.uiContainer);

        console.log('📦 렌더링 컨테이너 생성 완료');
    }

    /**
     * 기본 스타일 설정
     */
    private setupBasicStyles(): void {
        // 배경 그라디언트 생성
        const background = this.createBackground();
        this.gameContainer?.addChild(background);
    }

    /**
     * 배경 생성
     */
    private createBackground(): Graphics {
        const bg = new Graphics();
        const { width, height } = this.app.renderer;

        if (this.mapMode) {
            // 지도 모드: 완전히 투명한 배경
            bg.beginFill(0x000000, 0.0); // 완전 투명
            bg.drawRect(0, 0, width, height);
            bg.endFill();
        } else {
            // 일반 모드: 검은 그라디언트 배경
            bg.beginFill(0x0a0a0a);
            bg.drawRect(0, 0, width, height);
            bg.endFill();
        }

        return bg;
    }

    /**
     * UI 컴포넌트 초기화
     */
    private initializeUIComponents(): void {
        const { width, height } = this.app.renderer;

        // HUD 초기화
        this.hud = new HUD(width, height);
        this.hud.visible = false;
        this.uiContainer?.addChild(this.hud);

        // 메인 메뉴 초기화
        this.mainMenu = new MainMenu(width, height);
        this.mainMenu.onMenuEvent('startGame', () => {
            console.log('🎮 게임 시작 요청');
            this.showGameplay();
        });
        this.mainMenu.onMenuEvent('showTutorial', () => {
            console.log('📖 튜토리얼 요청');
            this.showTutorial();
        });
        this.uiContainer?.addChild(this.mainMenu);

        // FDC-Assist 초기화
        this.fdcAssist = new FDCAssist(width, height);
        this.fdcAssist.visible = false;
        this.uiContainer?.addChild(this.fdcAssist);

        // 조준선 초기화
        this.crosshair = new Crosshair();
        this.crosshair.visible = false;
        this.uiContainer?.addChild(this.crosshair);

        // 이펙트 시스템 초기화
        this.effectSystem = new EffectSystem();
        this.effectsContainer?.addChild(this.effectSystem);

        console.log('🎨 UI 컴포넌트 초기화 완료');
    }

    /**
     * 게임 상태 업데이트
     */
    updateGameState(gameState: IGameState): void {
        this.currentGameState = gameState;
        
        if (!this.isInitialized) return;

        // 타겟 렌더링
        this.renderTargets(gameState.targets);

        // 프로젝타일 렌더링
        this.renderProjectiles(gameState.projectiles);

        // UI 업데이트
        this.updateUI(gameState);

        // HUD 업데이트
        if (this.hud && this.hud.visible) {
            this.hud.updateHUD(gameState);
        }
    }

    /**
     * 타겟 렌더링
     */
    private renderTargets(targets: ITarget[]): void {
        // 기존 타겟 스프라이트 제거
        this.gameContainer?.children.forEach(child => {
            if ((child as any).label?.startsWith('target_')) {
                this.gameContainer?.removeChild(child);
            }
        });

        // 새 타겟들 렌더링
        targets.forEach(target => {
            if (!target.isActive) return;

            const targetSprite = this.createTargetSprite(target);
            (targetSprite as any).label = `target_${target.id}`;
            this.gameContainer?.addChild(targetSprite);
        });
    }

    /**
     * 타겟 스프라이트 생성
     */
    private createTargetSprite(target: ITarget): Graphics {
        const sprite = new Graphics();
        
        // 타겟 타입에 따른 색상
        let color = 0xff4444; // 기본 빨간색
        if (target.targetType === 'high_value') color = 0xffaa00;
        if (target.targetType === 'armored') color = 0x444444;

        // 원형 타겟 (지도 모드에서 더 뚜렷하게)
        const radius = this.mapMode ? 20 : 15; // 지도 모드에서 더 크게
        const lineWidth = this.mapMode ? 3 : 2; // 지도 모드에서 더 두껍게
        
        sprite.beginFill(color, this.mapMode ? 0.8 : 1.0); // 지도 모드에서 약간 투명
        sprite.lineStyle(lineWidth, 0xffffff);
        sprite.drawCircle(0, 0, radius);
        sprite.endFill();

        // 위치 설정 (지도 모드에서 좌표 변환 적용)
        if (this.mapMode && this.coordinateSystem) {
            // 게임 좌표를 지리 좌표로 변환 후 다시 픽셀로 변환
            const geoCoord = this.coordinateSystem.pixelToGeo(target.position);
            const pixelPos = this.coordinateSystem.geoToPixel(geoCoord);
            sprite.x = pixelPos[0];
            sprite.y = pixelPos[1];
        } else {
            sprite.x = target.position[0];
            sprite.y = target.position[1];
        }

        // 체력 표시 (간단한 스케일링)
        const healthRatio = target.health / target.maxHealth;
        sprite.scale.set(healthRatio);

        return sprite;
    }

    /**
     * 프로젝타일 렌더링
     */
    private renderProjectiles(projectiles: IProjectile[]): void {
        // 기존 프로젝타일 스프라이트 제거
        this.gameContainer?.children.forEach(child => {
            if ((child as any).label?.startsWith('projectile_')) {
                this.gameContainer?.removeChild(child);
            }
        });

        // 새 프로젝타일들 렌더링
        projectiles.forEach(projectile => {
            const projSprite = this.createProjectileSprite(projectile);
            (projSprite as any).label = `projectile_${projectile.id}`;
            this.gameContainer?.addChild(projSprite);
        });
    }

    /**
     * 프로젝타일 스프라이트 생성
     */
    private createProjectileSprite(projectile: IProjectile): Graphics {
        const sprite = new Graphics();
        
        // 작은 원형 프로젝타일 (지도 모드에서 더 뚜렷하게)
        const radius = this.mapMode ? 5 : 3; // 지도 모드에서 더 크게
        sprite.beginFill(0xffff00, this.mapMode ? 0.9 : 1.0);
        sprite.lineStyle(this.mapMode ? 1 : 0, 0xffffff);
        sprite.drawCircle(0, 0, radius);
        sprite.endFill();

        // TODO: 실제 탄도 계산 위치 사용
        // 현재는 간단한 선형 보간
        const flightTime = (Date.now() - projectile.launchTime) / 1000;
        const progress = Math.min(flightTime / 3.0, 1.0);
        
        const currentX = projectile.startPosition[0] + 
                        (projectile.targetPosition[0] - projectile.startPosition[0]) * progress;
        const currentY = projectile.startPosition[1] + 
                        (projectile.targetPosition[1] - projectile.startPosition[1]) * progress;

        // 위치 설정 (지도 모드에서 좌표 변환 적용)
        if (this.mapMode && this.coordinateSystem) {
            const geoCoord = this.coordinateSystem.pixelToGeo([currentX, currentY]);
            const pixelPos = this.coordinateSystem.geoToPixel(geoCoord);
            sprite.x = pixelPos[0];
            sprite.y = pixelPos[1];
        } else {
            sprite.x = currentX;
            sprite.y = currentY;
        }

        return sprite;
    }

    /**
     * UI 업데이트
     */
    private updateUI(gameState: IGameState): void {
        // FDC-Assist 업데이트
        if (this.fdcAssist && this.fdcAssist.visible && gameState.assistCandidates) {
            this.fdcAssist.updateCandidates(gameState.assistCandidates);
            
            // 풍향 정보 업데이트 (예시)
            this.fdcAssist.updateWind(gameState.windDirection || 0, gameState.windSpeed || 0);
        }

        // 조준선 위치 업데이트
        if (this.crosshair && this.crosshair.visible) {
            // 마우스 위치는 Game.ts에서 관리
        }
    }

    /**
     * 메인 메뉴 표시 (강화된 안정성)
     */
    showMainMenu(): void {
        console.log('📋 메인 메뉴 렌더링 (강화된 안정성)');
        
        // 캔버스 가시성 보장 (블랙스크린 방지)
        this.ensureCanvasVisibility();
        
        // UI 컨테이너 가시성 보장
        this.restoreUIVisibility();
        
        // 화면 정리
        this.clearAll();
        
        // 메인 메뉴 표시
        if (this.mainMenu) {
            // MainMenu가 uiContainer에 없으면 추가
            if (!this.uiContainer?.children.includes(this.mainMenu)) {
                this.uiContainer?.addChild(this.mainMenu);
            }
            this.mainMenu.visible = true;
            this.mainMenu.show();
            
            // 메인 메뉴가 화면 중앙에 보이는지 확인
            const { width, height } = this.app.renderer;
            this.mainMenu.x = width / 2 - this.mainMenu.width / 2;
            this.mainMenu.y = height / 2 - this.mainMenu.height / 2;
            
        } else {
            console.error('❌ MainMenu가 초기화되지 않았습니다 - 응급 메뉴 생성');
            this.createEmergencyMenu();
        }

        // 다른 UI 숨기기
        if (this.hud) this.hud.visible = false;
        if (this.fdcAssist) this.fdcAssist.visible = false;
        if (this.crosshair) this.crosshair.visible = false;
        
        console.log('✅ 메인 메뉴 표시 완료');
    }

    /**
     * 튜토리얼 표시
     */
    showTutorial(): void {
        console.log('📖 튜토리얼 렌더링');
        this.clearAll();
        
        // TODO: 튜토리얼 UI 생성
        const tutorialStyle = new TextStyle({
            fontSize: 24,
            fill: 0xffaa00,
            align: 'center'
        });
        const tutorialText = new Text('좌클릭: 타겟 선택\n우클릭: 사격\nSpace: 게임 시작', tutorialStyle);
        
        tutorialText.x = this.app.renderer.width / 2 - tutorialText.width / 2;
        tutorialText.y = this.app.renderer.height / 2 - tutorialText.height / 2;
        
        this.uiContainer?.addChild(tutorialText);
    }

    /**
     * 게임플레이 화면 표시
     */
    showGameplay(): void {
        console.log('🎮 게임플레이 렌더링');
        this.clearAll();
        
        // 배경 다시 생성
        const background = this.createBackground();
        this.gameContainer?.addChild(background);

        // 게임 UI 표시
        if (this.mainMenu) this.mainMenu.hide();
        if (this.hud) this.hud.visible = true;
        if (this.fdcAssist) this.fdcAssist.setVisible(true);
        if (this.crosshair) this.crosshair.setVisible(true);
    }

    /**
     * 일시정지 메뉴 표시
     */
    showPauseMenu(): void {
        console.log('⏸️ 일시정지 메뉴 렌더링');
        
        const pauseStyle = new TextStyle({
            fontSize: 28,
            fill: 0xffffff,
            align: 'center'
        });
        const pauseText = new Text('일시정지\n\nESC: 계속하기', pauseStyle);
        
        pauseText.x = this.app.renderer.width / 2 - pauseText.width / 2;
        pauseText.y = this.app.renderer.height / 2 - pauseText.height / 2;
        
        this.uiContainer?.addChild(pauseText);
    }

    /**
     * 게임 오버 화면 표시
     */
    showGameOver(): void {
        console.log('💀 게임 오버 렌더링');
        this.clearAll();
        
        const finalScore = this.currentGameState?.score || 0;
        
        const gameOverStyle = new TextStyle({
            fontSize: 32,
            fill: 0xff4444,
            align: 'center'
        });
        const gameOverText = new Text(`게임 오버\n\n최종 점수: ${finalScore}\n\nEnter: 메인 메뉴`, gameOverStyle);
        
        gameOverText.x = this.app.renderer.width / 2 - gameOverText.width / 2;
        gameOverText.y = this.app.renderer.height / 2 - gameOverText.height / 2;
        
        this.uiContainer?.addChild(gameOverText);
    }

    /**
     * 매 프레임 업데이트
     */
    update(deltaTime: number): void {
        // 이펙트 시스템 업데이트
        if (this.effectSystem) {
            this.effectSystem.update();
        }

        // FPS 업데이트 (개발 모드)
        if (this.hud && __DEV__) {
            const fps = Math.round(1000 / deltaTime);
            this.hud.updateFPS(fps);
        }
    }
    
    /**
     * 화면 크기 반환
     */
    getWidth(): number {
        return this.app.renderer.width;
    }
    
    getHeight(): number {
        return this.app.renderer.height;
    }

    /**
     * 마우스 위치 업데이트
     */
    updateMousePosition(x: number, y: number): void {
        if (this.crosshair && this.crosshair.visible) {
            this.crosshair.updatePosition(x, y);
        }
    }

    /**
     * 발사 효과 생성
     */
    createFireEffect(startX: number, startY: number, endX: number, endY: number): void {
        if (this.effectSystem) {
            // 탄도 궤적
            this.effectSystem.createTrail(startX, startY, endX, endY);
            
            // 조준선 애니메이션
            if (this.crosshair) {
                this.crosshair.animateFire();
            }
        }
    }

    /**
     * 충격 효과 생성
     */
    createImpactEffect(x: number, y: number, hitType: string): void {
        if (this.effectSystem) {
            // 충격 효과
            if (hitType === 'CRITICAL_HIT' || hitType === 'PERFECT_HIT') {
                this.effectSystem.createExplosion(x, y, 1.5);
                this.effectSystem.createImpact(x, y, 'critical');
            } else if (hitType === 'HIT') {
                this.effectSystem.createExplosion(x, y, 1.0);
                this.effectSystem.createImpact(x, y, 'hit');
            } else {
                this.effectSystem.createImpact(x, y, 'miss');
            }

            // 조준선 히트 표시
            if (this.crosshair) {
                this.crosshair.showHit(hitType !== 'MISS');
            }
        }
    }
    
    /**
     * 조준선 타겟 락
     */
    updateCrosshairLock(target: { x: number; y: number } | null): void {
        if (this.crosshair) {
            this.crosshair.setTargetLock(target);
        }
    }
    
    /**
     * 프로젝타일 위치 업데이트
     */
    updateProjectile(x: number, y: number, z: number): void {
        // 임시 프로젝타일 표시 (추후 개선)
        if (this.effectSystem) {
            // 작은 원으로 프로젝타일 표시
            const projectile = new Graphics();
            projectile.beginFill(0xffff00);
            projectile.drawCircle(0, 0, 3 + z / 50); // 높이에 따라 크기 변화
            projectile.endFill();
            projectile.x = x;
            projectile.y = y - z; // z축을 y축에 투영
            
            this.effectsContainer?.addChild(projectile);
            
            // 0.1초 후 제거
            setTimeout(() => {
                this.effectsContainer?.removeChild(projectile);
            }, 100);
        }
    }
    
    /**
     * 알림 표시
     */
    showNotification(message: string, duration: number = 2000): void {
        if (this.hud) {
            this.hud.showNotification(message, duration);
        }
    }
    
    /**
     * FDC-Assist 업데이트
     */
    updateFDCAssist(candidates: any[]): void {
        if (this.fdcAssist) {
            this.fdcAssist.updateCandidates(candidates);
        }
    }

    /**
     * 화면 크기 변경 처리
     */
    handleResize(newWidth: number, newHeight: number): void {
        console.log(`📐 화면 크기 변경: ${newWidth}x${newHeight}`);
        
        // 배경 다시 생성
        if (this.gameContainer) {
            this.gameContainer.removeChildren();
            const newBackground = this.createBackground();
            this.gameContainer.addChild(newBackground);
        }

        // UI 컴포넌트 리사이즈
        if (this.hud) this.hud.resize(newWidth, newHeight);
        if (this.mainMenu) this.mainMenu.resize(newWidth, newHeight);
        if (this.fdcAssist) this.fdcAssist.resize(newWidth, newHeight);
    }

    /**
     * 모든 컨테이너 정리
     */
    private clearAll(): void {
        // 게임 컨테이너 정리
        this.gameContainer?.removeChildren();
        
        // 배경 다시 생성
        const background = this.createBackground();
        (background as any).label = 'background';
        this.gameContainer?.addChild(background);
        
        // 이펙트 정리
        if (this.effectSystem) {
            this.effectSystem.clearAll();
        }
    }

    /**
     * MainMenu 인스턴스 반환 (Game 클래스에서 이벤트 연결용)
     */
    getMainMenu(): MainMenu | undefined {
        return this.mainMenu;
    }

    /**
     * 응급 메뉴 생성 (MainMenu 초기화 실패 시)
     */
    private createEmergencyMenu(): void {
        const { width, height } = this.app.renderer;
        
        // 응급 메뉴 텍스트 생성
        const emergencyText = new Text(
            'FireGrid\n\n게임 로드 중 오류 발생\n새로고침하여 재시도하세요\n\nF5 또는 Ctrl+R',
            new TextStyle({
                fontSize: 24,
                fill: 0xff4444,
                align: 'center',
                fontFamily: 'Consolas, Monaco, monospace'
            })
        );
        
        emergencyText.x = width / 2 - emergencyText.width / 2;
        emergencyText.y = height / 2 - emergencyText.height / 2;
        
        this.uiContainer?.addChild(emergencyText);
        
        console.log('🚨 응급 메뉴 생성 완료');
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 Renderer 정리');
        
        // 이벤트 리스너 제거
        document.removeEventListener('mapLoadFailure', this.handleMapLoadFailure);
        
        this.clearAll();
        this.isInitialized = false;
    }
}