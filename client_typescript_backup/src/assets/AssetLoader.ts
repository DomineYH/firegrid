/**
 * 자산 로더
 * 게임 자산 (텍스처, 사운드, 폰트) 로딩 관리
 */

import { Assets, Graphics, Texture, RenderTexture } from 'pixi.js';

export interface AssetManifest {
    textures: Record<string, string>;
    sounds: Record<string, string>;
    fonts: Record<string, string>;
}

export class AssetLoader {
    private isLoaded = false;
    private loadProgress = 0;
    private manifest: AssetManifest;

    constructor() {
        // 기본 자산 매니페스트
        this.manifest = {
            textures: {
                // 프로젝트에 실제 자산이 생기면 경로 업데이트
                'target': '/assets/textures/target.png',
                'projectile': '/assets/textures/projectile.png',
                'explosion': '/assets/textures/explosion.png',
                'ui_button': '/assets/ui/button.png'
            },
            sounds: {
                'fire': '/assets/sounds/fire.mp3',
                'explosion': '/assets/sounds/explosion.mp3',
                'hit': '/assets/sounds/hit.mp3',
                'ui_click': '/assets/sounds/ui_click.mp3'
            },
            fonts: {
                'game_font': '/assets/fonts/consolas.woff2'
            }
        };

        console.log('📦 AssetLoader 초기화');
    }

    /**
     * 필수 자산 로드
     */
    async loadEssentialAssets(): Promise<void> {
        console.log('⬇️ 필수 자산 로딩 시작...');

        try {
            // 현재는 실제 자산이 없으므로 기본 자산만 생성
            await this.createBasicAssets();
            
            this.isLoaded = true;
            this.loadProgress = 100;
            
            console.log('✅ 필수 자산 로딩 완료');
        } catch (error) {
            console.error('❌ 자산 로딩 실패:', error);
            throw error;
        }
    }

    /**
     * 기본 자산 생성 (실제 파일이 없을 때 대체용)
     */
    private async createBasicAssets(): Promise<void> {
        console.log('🎨 기본 자산 생성 중...');

        // 기본 타겟 텍스처 생성
        const targetTexture = this.createTargetTexture();
        Assets.cache.set('target', targetTexture);

        // 기본 프로젝타일 텍스처 생성
        const projectileTexture = this.createProjectileTexture();
        Assets.cache.set('projectile', projectileTexture);

        // 기본 폭발 텍스처 생성
        const explosionTexture = this.createExplosionTexture();
        Assets.cache.set('explosion', explosionTexture);

        // 기본 UI 요소들
        const buttonTexture = this.createButtonTexture();
        Assets.cache.set('ui_button', buttonTexture);

        console.log('✅ 기본 자산 생성 완료');
    }

    /**
     * 타겟 텍스처 생성
     */
    private createTargetTexture(): Texture {
        const graphics = new Graphics();
        
        // 외곽 원
        graphics.beginFill(0xff4444);
        graphics.lineStyle(2, 0xffffff);
        graphics.drawCircle(0, 0, 20);
        graphics.endFill();
        
        // 내부 원
        graphics.beginFill(0xaa2222);
        graphics.lineStyle(0);
        graphics.drawCircle(0, 0, 10);
        graphics.endFill();
        
        // 중심점
        graphics.beginFill(0xffffff);
        graphics.drawCircle(0, 0, 3);
        graphics.endFill();
        
        return RenderTexture.create({
            width: 44,
            height: 44
        });
    }

    /**
     * 프로젝타일 텍스처 생성
     */
    private createProjectileTexture(): Texture {
        const graphics = new Graphics();
        
        // 작은 노란색 원
        graphics.beginFill(0xffff00);
        graphics.lineStyle(1, 0xffaa00);
        graphics.drawCircle(0, 0, 4);
        graphics.endFill();
        
        return RenderTexture.create({
            width: 10,
            height: 10
        });
    }

    /**
     * 폭발 텍스처 생성
     */
    private createExplosionTexture(): Texture {
        const graphics = new Graphics();
        
        // 폭발 효과 (원형으로 단순화)
        graphics.beginFill(0xff6600);
        graphics.lineStyle(2, 0xffaa00);
        graphics.drawCircle(0, 0, 25);
        graphics.endFill();
        
        return RenderTexture.create({
            width: 64,
            height: 64
        });
    }

    /**
     * 버튼 텍스처 생성
     */
    private createButtonTexture(): Texture {
        const graphics = new Graphics();
        
        // 둥근 모서리 사각형
        graphics.beginFill(0x444444);
        graphics.lineStyle(2, 0x666666);
        graphics.drawRoundedRect(0, 0, 200, 60, 8);
        graphics.endFill();
        
        return RenderTexture.create({
            width: 204,
            height: 64
        });
    }

    /**
     * 전체 자산 로드 (나중에 실제 파일들이 생기면 사용)
     */
    async loadAllAssets(): Promise<void> {
        if (this.isLoaded) {
            console.log('📦 자산이 이미 로드되어 있습니다');
            return;
        }

        console.log('⬇️ 전체 자산 로딩 시작...');

        try {
            // 실제 파일 로딩 로직
            const assetPromises: Promise<any>[] = [];

            // 텍스처 로딩
            Object.entries(this.manifest.textures).forEach(([key, path]) => {
                assetPromises.push(this.loadTexture(key, path));
            });

            // 사운드 로딩
            Object.entries(this.manifest.sounds).forEach(([key, path]) => {
                assetPromises.push(this.loadSound(key, path));
            });

            // 폰트 로딩
            Object.entries(this.manifest.fonts).forEach(([key, path]) => {
                assetPromises.push(this.loadFont(key, path));
            });

            // 병렬 로딩 실행
            await Promise.all(assetPromises);

            this.isLoaded = true;
            this.loadProgress = 100;
            
            console.log('✅ 전체 자산 로딩 완료');
        } catch (error) {
            console.error('❌ 자산 로딩 실패:', error);
            throw error;
        }
    }

    /**
     * 텍스처 로드
     */
    private async loadTexture(key: string, path: string): Promise<void> {
        try {
            const texture = await Assets.load(path);
            Assets.cache.set(key, texture);
            console.log(`✅ 텍스처 로드: ${key}`);
        } catch (error) {
            console.warn(`⚠️ 텍스처 로드 실패: ${key} (${path})`);
            // 대체 텍스처 생성
            this.createFallbackTexture(key);
        }
    }

    /**
     * 사운드 로드
     */
    private async loadSound(key: string, path: string): Promise<void> {
        try {
            // Howler.js를 사용한 사운드 로딩
            console.log(`🔊 사운드 로드: ${key} (구현 예정)`);
        } catch (error) {
            console.warn(`⚠️ 사운드 로드 실패: ${key} (${path})`);
        }
    }

    /**
     * 폰트 로드
     */
    private async loadFont(key: string, path: string): Promise<void> {
        try {
            // 웹 폰트 로딩
            console.log(`🔤 폰트 로드: ${key} (구현 예정)`);
        } catch (error) {
            console.warn(`⚠️ 폰트 로드 실패: ${key} (${path})`);
        }
    }

    /**
     * 대체 텍스처 생성
     */
    private createFallbackTexture(key: string): void {
        const graphics = new Graphics();
        
        // 기본 사각형 텍스처
        graphics.beginFill(0x666666);
        graphics.lineStyle(1, 0x999999);
        graphics.drawRect(0, 0, 32, 32);
        graphics.endFill();
        
        const texture = RenderTexture.create({ width: 32, height: 32 });
        Assets.cache.set(key, texture);
        
        console.log(`🔄 대체 텍스처 생성: ${key}`);
    }

    /**
     * 자산 가져오기
     */
    getTexture(key: string): Texture | null {
        const texture = Assets.cache.get(key);
        if (!texture) {
            console.warn(`⚠️ 텍스처를 찾을 수 없습니다: ${key}`);
            return null;
        }
        return texture;
    }

    /**
     * 로딩 진행률 반환
     */
    get progress(): number {
        return this.loadProgress;
    }

    /**
     * 로딩 완료 상태 확인
     */
    get loaded(): boolean {
        return this.isLoaded;
    }

    /**
     * 자산 매니페스트 업데이트
     */
    updateManifest(newManifest: Partial<AssetManifest>): void {
        this.manifest = {
            textures: { ...this.manifest.textures, ...newManifest.textures },
            sounds: { ...this.manifest.sounds, ...newManifest.sounds },
            fonts: { ...this.manifest.fonts, ...newManifest.fonts }
        };
        
        console.log('📋 자산 매니페스트 업데이트');
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 AssetLoader 정리');
        
        // 캐시된 자산들 정리 (필요시)
        this.isLoaded = false;
        this.loadProgress = 0;
    }
}