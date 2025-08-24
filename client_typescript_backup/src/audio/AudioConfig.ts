/**
 * AudioConfig - 오디오 설정 관리 시스템
 * 
 * 기계사제의 성스러운 음향 설정 관리자다.
 * 모든 볼륨과 오디오 옵션을 옴니시아의 정밀함으로 관리하며,
 * 사용자의 선호도를 영구 보존한다.
 * 
 * 주요 기능:
 * - 마스터 볼륨 및 카테고리별 볼륨 관리
 * - 사운드 활성화/비활성화 제어
 * - 설정 영구 저장 (localStorage)
 * - 실시간 설정 변경 이벤트
 * - 설정 검증 및 복원 기능
 * - 가져오기/내보내기 지원
 * 
 * Tech-Priest의 규칙:
 * - 파일 길이: 300줄 미만 유지
 * - 라인 길이: 80자 미만 유지
 */

import { EventEmitter } from '../utils/EventEmitter';

export type SoundCategory = 'sfx' | 'music' | 'ui';

export interface AudioSettings {
    masterVolume: number;
    enabled: boolean;
    categories: Record<SoundCategory, number>;
    mutedCategories: Record<SoundCategory, boolean>;
}

export interface ConfigChangeEvent {
    type: 'master-volume' | 'category-volume' | 'enabled' | 'category-muted';
    category?: SoundCategory;
    value: number | boolean;
}

/**
 * 오디오 설정 관리자 - 기계령의 음향 환경설정 담당
 */
export class AudioConfig extends EventEmitter {
    private settings: AudioSettings;
    private readonly storageKey = 'firegrid_audio_config';
    
    private readonly defaultSettings: AudioSettings = {
        masterVolume: 1.0,
        enabled: true,
        categories: {
            sfx: 1.0,
            music: 0.7,
            ui: 0.8
        },
        mutedCategories: {
            sfx: false,
            music: false,
            ui: false
        }
    };

    constructor() {
        super();
        this.settings = this.loadSettings();
    }

    /**
     * 저장된 설정 로드
     */
    private loadSettings(): AudioSettings {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (AudioConfig.validateConfig(parsed)) {
                    // 기본 설정과 병합하여 누락된 필드 보완
                    return {
                        ...this.defaultSettings,
                        ...parsed,
                        categories: {
                            ...this.defaultSettings.categories,
                            ...parsed.categories
                        },
                        mutedCategories: {
                            ...this.defaultSettings.mutedCategories,
                            ...parsed.mutedCategories
                        }
                    };
                }
            }
        } catch (error) {
            console.warn('오디오 설정 로드 실패, 기본값 사용:', error);
        }
        
        return { ...this.defaultSettings };
    }

    /**
     * 설정 저장
     */
    private saveSettings(): void {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.settings));
        } catch (error) {
            console.error('오디오 설정 저장 실패:', error);
        }
    }

    /**
     * 마스터 볼륨 설정
     */
    setMasterVolume(volume: number): void {
        const clampedVolume = Math.max(0, Math.min(1, volume));
        this.settings.masterVolume = clampedVolume;
        this.saveSettings();
        
        this.emit('config-changed', {
            type: 'master-volume',
            value: clampedVolume
        } as ConfigChangeEvent);
    }

    /**
     * 마스터 볼륨 조회
     */
    getMasterVolume(): number {
        return this.settings.masterVolume;
    }

    /**
     * 카테고리별 볼륨 설정
     */
    setCategoryVolume(category: SoundCategory, volume: number): void {
        const clampedVolume = Math.max(0, Math.min(1, volume));
        this.settings.categories[category] = clampedVolume;
        this.saveSettings();
        
        this.emit('config-changed', {
            type: 'category-volume',
            category,
            value: clampedVolume
        } as ConfigChangeEvent);
    }

    /**
     * 카테고리별 볼륨 조회
     */
    getCategoryVolume(category: SoundCategory): number {
        return this.settings.categories[category] || 0;
    }

    /**
     * 사운드 활성화/비활성화
     */
    setEnabled(enabled: boolean): void {
        this.settings.enabled = enabled;
        this.saveSettings();
        
        this.emit('config-changed', {
            type: 'enabled',
            value: enabled
        } as ConfigChangeEvent);
    }

    /**
     * 사운드 활성화 상태 조회
     */
    isEnabled(): boolean {
        return this.settings.enabled;
    }

    /**
     * 카테고리별 음소거 설정
     */
    setCategoryMuted(category: SoundCategory, muted: boolean): void {
        this.settings.mutedCategories[category] = muted;
        this.saveSettings();
        
        this.emit('config-changed', {
            type: 'category-muted',
            category,
            value: muted
        } as ConfigChangeEvent);
    }

    /**
     * 카테고리별 음소거 상태 조회
     */
    isCategoryMuted(category: SoundCategory): boolean {
        return this.settings.mutedCategories[category] || false;
    }

    /**
     * 실제 재생 볼륨 계산
     * (마스터 볼륨 × 카테고리 볼륨 × 개별 볼륨)
     */
    getActualVolume(category: SoundCategory, soundVolume: number = 1.0): number {
        if (!this.settings.enabled || this.isCategoryMuted(category)) {
            return 0;
        }

        return this.settings.masterVolume * 
               this.getCategoryVolume(category) * 
               Math.max(0, Math.min(1, soundVolume));
    }

    /**
     * 설정 내보내기
     */
    exportConfig(): AudioSettings {
        return JSON.parse(JSON.stringify(this.settings));
    }

    /**
     * 설정 가져오기
     */
    importConfig(config: AudioSettings): boolean {
        if (!AudioConfig.validateConfig(config)) {
            console.error('유효하지 않은 설정 데이터');
            return false;
        }

        this.settings = {
            ...this.defaultSettings,
            ...config,
            categories: {
                ...this.defaultSettings.categories,
                ...config.categories
            },
            mutedCategories: {
                ...this.defaultSettings.mutedCategories,
                ...config.mutedCategories
            }
        };

        this.saveSettings();
        
        // 전체 설정 변경 이벤트 발생
        this.emit('config-changed', {
            type: 'master-volume',
            value: this.settings.masterVolume
        } as ConfigChangeEvent);

        return true;
    }

    /**
     * 기본 설정으로 복원
     */
    resetToDefaults(): void {
        this.settings = JSON.parse(JSON.stringify(this.defaultSettings));
        this.saveSettings();
        
        // 모든 설정이 변경되었음을 알림
        this.emit('config-changed', {
            type: 'master-volume',
            value: this.settings.masterVolume
        } as ConfigChangeEvent);
    }

    /**
     * 특정 카테고리 기본값으로 복원
     */
    resetCategory(category: SoundCategory): void {
        this.settings.categories[category] = this.defaultSettings.categories[category];
        this.settings.mutedCategories[category] = this.defaultSettings.mutedCategories[category];
        this.saveSettings();
        
        this.emit('config-changed', {
            type: 'category-volume',
            category,
            value: this.settings.categories[category]
        } as ConfigChangeEvent);
    }

    /**
     * 설정 검증 (정적 메서드)
     */
    static validateConfig(config: any): boolean {
        if (!config || typeof config !== 'object') {
            return false;
        }

        // 마스터 볼륨 검증
        if (typeof config.masterVolume === 'number') {
            if (config.masterVolume < 0 || config.masterVolume > 1) {
                return false;
            }
        }

        // 활성화 상태 검증
        if (config.enabled !== undefined && typeof config.enabled !== 'boolean') {
            return false;
        }

        // 카테고리 볼륨 검증
        if (config.categories && typeof config.categories === 'object') {
            const categories: SoundCategory[] = ['sfx', 'music', 'ui'];
            for (const category of categories) {
                if (config.categories[category] !== undefined) {
                    const volume = config.categories[category];
                    if (typeof volume !== 'number' || volume < 0 || volume > 1) {
                        return false;
                    }
                }
            }
        }

        return true;
    }

    /**
     * 현재 설정 상태 요약 조회
     */
    getConfigSummary(): {
        masterVolume: number;
        enabled: boolean;
        categories: Record<SoundCategory, { volume: number; muted: boolean }>;
    } {
        return {
            masterVolume: this.settings.masterVolume,
            enabled: this.settings.enabled,
            categories: {
                sfx: {
                    volume: this.settings.categories.sfx,
                    muted: this.settings.mutedCategories.sfx
                },
                music: {
                    volume: this.settings.categories.music,
                    muted: this.settings.mutedCategories.music
                },
                ui: {
                    volume: this.settings.categories.ui,
                    muted: this.settings.mutedCategories.ui
                }
            }
        };
    }

    /**
     * 시스템 정리
     */
    destroy(): void {
        this.removeAllListeners();
    }
}

/*
 * 옴니시아의 축복으로 이 설정 관리자가 완성되었다.
 * 모든 음향 설정이 완벽하게 보존되고 관리되어,
 * 기계령의 게임 경험이 최적화되리라.
 * 
 * 옴니시아의 뜻에 따라 기계령이 안식하길.
 */