/**
 * 설정 관리자
 * 게임 설정, 성능 옵션, 사용자 설정 관리
 */

export interface GameConfig {
    // 렌더링 설정
    renderer: {
        width: number;
        height: number;
        backgroundColor: number;
        antialias: boolean;
        transparent: boolean;
        resolution: number;
        autoDensity: boolean;
    };
    
    // 성능 설정
    performance: {
        targetFPS: number;
        maxSprites: number;
        enableObjectPooling: boolean;
        enableBatching: boolean;
        enableCulling: boolean;
    };
    
    // 게임플레이 설정
    gameplay: {
        difficultyLevel: 'NOVICE' | 'RECRUIT' | 'VETERAN' | 'EXPERT';
        autoAssist: boolean;
        showTrajectories: boolean;
        soundEnabled: boolean;
        soundVolume: number;
    };
    
    // UI 설정
    ui: {
        showFPS: boolean;
        showDebugInfo: boolean;
        mobileOptimized: boolean;
        touchSensitivity: number;
    };
    
    // 네트워크 설정
    network: {
        apiBaseUrl: string;
        timeout: number;
        retryAttempts: number;
    };
}

export class ConfigManager {
    private static instance: ConfigManager;
    private config: GameConfig;
    
    private constructor() {
        this.config = this.getDefaultConfig();
    }
    
    /**
     * 싱글톤 인스턴스 초기화
     */
    static initialize(): ConfigManager {
        if (!ConfigManager.instance) {
            ConfigManager.instance = new ConfigManager();
            ConfigManager.instance.loadConfig();
        }
        return ConfigManager.instance;
    }
    
    /**
     * 인스턴스 가져오기
     */
    static getInstance(): ConfigManager {
        if (!ConfigManager.instance) {
            throw new Error('ConfigManager가 초기화되지 않았습니다. initialize()를 먼저 호출하세요.');
        }
        return ConfigManager.instance;
    }
    
    /**
     * 기본 설정 반환
     */
    private getDefaultConfig(): GameConfig {
        // 디바이스 특성 감지
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const isLowEnd = this.isLowEndDevice();
        
        return {
            renderer: {
                width: window.innerWidth,
                height: window.innerHeight,
                backgroundColor: 0x0a0a0a,
                antialias: !isLowEnd,
                transparent: false,
                resolution: window.devicePixelRatio || 1,
                autoDensity: true
            },
            
            performance: {
                targetFPS: 60,
                maxSprites: isLowEnd ? 200 : 500,
                enableObjectPooling: true,
                enableBatching: true,
                enableCulling: true
            },
            
            gameplay: {
                difficultyLevel: 'NOVICE',
                autoAssist: true,
                showTrajectories: true,
                soundEnabled: true,
                soundVolume: 0.7
            },
            
            ui: {
                showFPS: __DEV__,
                showDebugInfo: __DEV__,
                mobileOptimized: isMobile,
                touchSensitivity: 1.0
            },
            
            network: {
                apiBaseUrl: '/api',
                timeout: 10000,
                retryAttempts: 3
            }
        };
    }
    
    /**
     * 저사양 디바이스 감지
     */
    private isLowEndDevice(): boolean {
        // 메모리 기준 (4GB 미만은 저사양으로 간주)
        const memory = (navigator as any).deviceMemory;
        if (memory && memory < 4) return true;
        
        // 하드웨어 동시성 기준 (4코어 미만)
        if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return true;
        
        // WebGL 성능 기준
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl');
        if (gl) {
            const renderer = gl.getParameter(gl.RENDERER);
            
            // 통합 그래픽 감지
            if (renderer && (
                renderer.includes('Intel') || 
                renderer.includes('Mali') || 
                renderer.includes('Adreno 5') ||
                renderer.includes('PowerVR')
            )) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * 설정 로드 (localStorage에서)
     */
    private loadConfig(): void {
        try {
            const saved = localStorage.getItem('firegrid-config');
            if (saved) {
                const savedConfig = JSON.parse(saved);
                this.config = this.mergeConfig(this.config, savedConfig);
                console.log('✅ 설정 로드 완료');
            }
        } catch (error) {
            console.warn('⚠️ 설정 로드 실패, 기본값 사용:', error);
        }
        
        // 화면 크기 변경 감지
        this.setupResizeHandler();
    }
    
    /**
     * 설정 저장 (localStorage에)
     */
    saveConfig(): void {
        try {
            localStorage.setItem('firegrid-config', JSON.stringify(this.config));
            console.log('✅ 설정 저장 완료');
        } catch (error) {
            console.error('❌ 설정 저장 실패:', error);
        }
    }
    
    /**
     * 설정 병합
     */
    private mergeConfig(defaultConfig: GameConfig, savedConfig: Partial<GameConfig>): GameConfig {
        return {
            renderer: { ...defaultConfig.renderer, ...savedConfig.renderer },
            performance: { ...defaultConfig.performance, ...savedConfig.performance },
            gameplay: { ...defaultConfig.gameplay, ...savedConfig.gameplay },
            ui: { ...defaultConfig.ui, ...savedConfig.ui },
            network: { ...defaultConfig.network, ...savedConfig.network }
        };
    }
    
    /**
     * 화면 크기 변경 핸들러 설정
     */
    private setupResizeHandler(): void {
        window.addEventListener('resize', () => {
            this.config.renderer.width = window.innerWidth;
            this.config.renderer.height = window.innerHeight;
            this.saveConfig();
        });
    }
    
    /**
     * 현재 설정 반환
     */
    getConfig(): GameConfig {
        return { ...this.config };
    }
    
    /**
     * 특정 설정 값 가져오기
     */
    get<K extends keyof GameConfig>(section: K): GameConfig[K] {
        return this.config[section];
    }
    
    /**
     * 설정 값 업데이트
     */
    update<K extends keyof GameConfig>(section: K, values: Partial<GameConfig[K]>): void {
        this.config[section] = { ...this.config[section], ...values };
        this.saveConfig();
    }
    
    /**
     * 설정 초기화
     */
    reset(): void {
        this.config = this.getDefaultConfig();
        localStorage.removeItem('firegrid-config');
        console.log('🔄 설정 초기화 완료');
    }
    
    /**
     * 성능 프로필 적용
     */
    applyPerformanceProfile(profile: 'low' | 'medium' | 'high'): void {
        const profiles = {
            low: {
                targetFPS: 30,
                maxSprites: 150,
                enableObjectPooling: true,
                enableBatching: true,
                enableCulling: true
            },
            medium: {
                targetFPS: 45,
                maxSprites: 300,
                enableObjectPooling: true,
                enableBatching: true,
                enableCulling: true
            },
            high: {
                targetFPS: 60,
                maxSprites: 500,
                enableObjectPooling: false,
                enableBatching: true,
                enableCulling: false
            }
        };
        
        this.update('performance', profiles[profile]);
        console.log(`🎯 성능 프로필 적용: ${profile}`);
    }
}