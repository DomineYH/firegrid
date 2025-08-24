/**
 * AudioConfig 테스트 스위트
 * TDD 방법론에 따라 오디오 설정 관리 시스템을 검증
 * 
 * 테스트 범위:
 * - 설정 저장 및 로드 (localStorage)
 * - 볼륨 레벨 검증 및 정규화
 * - 사운드 카테고리 관리
 * - 설정 변경 이벤트 처리
 * - 기본값 및 복원 기능
 * - 설정 검증 및 마이그레이션
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AudioConfig, SoundCategory } from './AudioConfig';

// localStorage 모킹
const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('AudioConfig', () => {
    let audioConfig: AudioConfig;

    beforeEach(() => {
        vi.clearAllMocks();
        audioConfig = new AudioConfig();
    });

    afterEach(() => {
        audioConfig.destroy();
    });

    describe('초기화 및 기본값 (Initialization and Defaults)', () => {
        it('기본 설정으로 초기화해야 한다', () => {
            expect(audioConfig.getMasterVolume()).toBe(1.0);
            expect(audioConfig.getCategoryVolume('sfx')).toBe(1.0);
            expect(audioConfig.getCategoryVolume('music')).toBe(0.7);
            expect(audioConfig.getCategoryVolume('ui')).toBe(0.8);
            expect(audioConfig.isEnabled()).toBe(true);
        });

        it('localStorage에서 설정을 로드해야 한다', () => {
            const savedConfig = JSON.stringify({
                masterVolume: 0.8,
                enabled: true,
                categories: {
                    sfx: 0.9,
                    music: 0.5,
                    ui: 0.7
                }
            });
            
            localStorageMock.getItem.mockReturnValue(savedConfig);
            
            const configWithSaved = new AudioConfig();
            
            expect(configWithSaved.getMasterVolume()).toBe(0.8);
            expect(configWithSaved.getCategoryVolume('sfx')).toBe(0.9);
            expect(configWithSaved.getCategoryVolume('music')).toBe(0.5);
            expect(configWithSaved.getCategoryVolume('ui')).toBe(0.7);
            
            configWithSaved.destroy();
        });

        it('잘못된 localStorage 데이터를 처리해야 한다', () => {
            localStorageMock.getItem.mockReturnValue('invalid json');
            
            const configWithInvalid = new AudioConfig();
            
            // 기본값으로 폴백해야 함
            expect(configWithInvalid.getMasterVolume()).toBe(1.0);
            expect(configWithInvalid.getCategoryVolume('music')).toBe(0.7);
            
            configWithInvalid.destroy();
        });
    });

    describe('볼륨 설정 (Volume Settings)', () => {
        it('마스터 볼륨을 설정해야 한다', () => {
            audioConfig.setMasterVolume(0.6);
            
            expect(audioConfig.getMasterVolume()).toBe(0.6);
            expect(localStorageMock.setItem).toHaveBeenCalled();
        });

        it('볼륨 값을 0-1 범위로 제한해야 한다', () => {
            audioConfig.setMasterVolume(1.5);
            expect(audioConfig.getMasterVolume()).toBe(1.0);
            
            audioConfig.setMasterVolume(-0.3);
            expect(audioConfig.getMasterVolume()).toBe(0.0);
        });

        it('카테고리별 볼륨을 설정해야 한다', () => {
            audioConfig.setCategoryVolume('sfx', 0.8);
            audioConfig.setCategoryVolume('music', 0.3);
            audioConfig.setCategoryVolume('ui', 0.9);
            
            expect(audioConfig.getCategoryVolume('sfx')).toBe(0.8);
            expect(audioConfig.getCategoryVolume('music')).toBe(0.3);
            expect(audioConfig.getCategoryVolume('ui')).toBe(0.9);
        });

        it('존재하지 않는 카테고리에 대해 0을 반환해야 한다', () => {
            expect(audioConfig.getCategoryVolume('nonexistent' as SoundCategory)).toBe(0);
        });

        it('실제 재생 볼륨을 계산해야 한다', () => {
            audioConfig.setMasterVolume(0.8);
            audioConfig.setCategoryVolume('sfx', 0.5);
            
            const actualVolume = audioConfig.getActualVolume('sfx', 0.6);
            
            // 0.8 * 0.5 * 0.6 = 0.24
            expect(actualVolume).toBeCloseTo(0.24);
        });

        it('비활성화 상태에서는 실제 볼륨이 0이어야 한다', () => {
            audioConfig.setEnabled(false);
            audioConfig.setMasterVolume(0.8);
            audioConfig.setCategoryVolume('sfx', 0.5);
            
            const actualVolume = audioConfig.getActualVolume('sfx', 0.6);
            
            expect(actualVolume).toBe(0);
        });
    });

    describe('사운드 활성화 관리 (Sound Enable/Disable)', () => {
        it('사운드를 활성화/비활성화할 수 있어야 한다', () => {
            expect(audioConfig.isEnabled()).toBe(true);
            
            audioConfig.setEnabled(false);
            expect(audioConfig.isEnabled()).toBe(false);
            
            audioConfig.setEnabled(true);
            expect(audioConfig.isEnabled()).toBe(true);
        });

        it('카테고리별 음소거를 설정할 수 있어야 한다', () => {
            audioConfig.setCategoryMuted('music', true);
            
            expect(audioConfig.isCategoryMuted('music')).toBe(true);
            expect(audioConfig.getActualVolume('music', 1.0)).toBe(0);
        });

        it('카테고리 음소거 해제가 작동해야 한다', () => {
            audioConfig.setCategoryMuted('sfx', true);
            expect(audioConfig.isCategoryMuted('sfx')).toBe(true);
            
            audioConfig.setCategoryMuted('sfx', false);
            expect(audioConfig.isCategoryMuted('sfx')).toBe(false);
            expect(audioConfig.getActualVolume('sfx', 1.0)).toBeGreaterThan(0);
        });
    });

    describe('설정 저장 및 로드 (Save and Load)', () => {
        it('설정 변경 시 자동으로 저장해야 한다', () => {
            audioConfig.setMasterVolume(0.7);
            
            expect(localStorageMock.setItem).toHaveBeenCalledWith(
                'firegrid_audio_config',
                expect.stringContaining('"masterVolume":0.7')
            );
        });

        it('설정을 JSON 형태로 내보낼 수 있어야 한다', () => {
            audioConfig.setMasterVolume(0.9);
            audioConfig.setCategoryVolume('sfx', 0.8);
            audioConfig.setEnabled(false);
            
            const config = audioConfig.exportConfig();
            
            expect(config.masterVolume).toBe(0.9);
            expect(config.categories.sfx).toBe(0.8);
            expect(config.enabled).toBe(false);
        });

        it('JSON 설정을 가져올 수 있어야 한다', () => {
            const importConfig = {
                masterVolume: 0.6,
                enabled: true,
                categories: {
                    sfx: 0.7,
                    music: 0.4,
                    ui: 0.9
                },
                mutedCategories: {
                    music: true,
                    sfx: false,
                    ui: false
                }
            };
            
            audioConfig.importConfig(importConfig);
            
            expect(audioConfig.getMasterVolume()).toBe(0.6);
            expect(audioConfig.getCategoryVolume('sfx')).toBe(0.7);
            expect(audioConfig.getCategoryVolume('music')).toBe(0.4);
            expect(audioConfig.isCategoryMuted('music')).toBe(true);
        });

        it('잘못된 가져오기 데이터를 검증해야 한다', () => {
            const invalidConfig = {
                masterVolume: 2.0, // 잘못된 범위
                enabled: 'invalid', // 잘못된 타입
                categories: {
                    sfx: -0.5, // 잘못된 범위
                }
            };
            
            const result = audioConfig.importConfig(invalidConfig as any);
            
            expect(result).toBe(false);
            // 기존 설정이 유지되어야 함
            expect(audioConfig.getMasterVolume()).toBe(1.0);
        });
    });

    describe('이벤트 시스템 (Event System)', () => {
        it('설정 변경 이벤트를 발생시켜야 한다', () => {
            const callback = vi.fn();
            audioConfig.on('config-changed', callback);
            
            audioConfig.setMasterVolume(0.5);
            
            expect(callback).toHaveBeenCalledWith({
                type: 'master-volume',
                value: 0.5
            });
        });

        it('카테고리 볼륨 변경 이벤트를 발생시켜야 한다', () => {
            const callback = vi.fn();
            audioConfig.on('config-changed', callback);
            
            audioConfig.setCategoryVolume('sfx', 0.3);
            
            expect(callback).toHaveBeenCalledWith({
                type: 'category-volume',
                category: 'sfx',
                value: 0.3
            });
        });

        it('사운드 활성화 변경 이벤트를 발생시켜야 한다', () => {
            const callback = vi.fn();
            audioConfig.on('config-changed', callback);
            
            audioConfig.setEnabled(false);
            
            expect(callback).toHaveBeenCalledWith({
                type: 'enabled',
                value: false
            });
        });

        it('이벤트 리스너를 제거할 수 있어야 한다', () => {
            const callback = vi.fn();
            audioConfig.on('config-changed', callback);
            audioConfig.off('config-changed', callback);
            
            audioConfig.setMasterVolume(0.5);
            
            expect(callback).not.toHaveBeenCalled();
        });
    });

    describe('설정 복원 및 리셋 (Reset and Restore)', () => {
        it('기본 설정으로 복원할 수 있어야 한다', () => {
            audioConfig.setMasterVolume(0.3);
            audioConfig.setCategoryVolume('sfx', 0.1);
            audioConfig.setEnabled(false);
            
            audioConfig.resetToDefaults();
            
            expect(audioConfig.getMasterVolume()).toBe(1.0);
            expect(audioConfig.getCategoryVolume('sfx')).toBe(1.0);
            expect(audioConfig.getCategoryVolume('music')).toBe(0.7);
            expect(audioConfig.isEnabled()).toBe(true);
        });

        it('특정 카테고리만 기본값으로 복원할 수 있어야 한다', () => {
            audioConfig.setCategoryVolume('sfx', 0.2);
            audioConfig.setCategoryVolume('music', 0.1);
            
            audioConfig.resetCategory('sfx');
            
            expect(audioConfig.getCategoryVolume('sfx')).toBe(1.0);
            expect(audioConfig.getCategoryVolume('music')).toBe(0.1); // 변경되지 않음
        });
    });

    describe('설정 검증 (Config Validation)', () => {
        it('유효한 설정인지 검증해야 한다', () => {
            const validConfig = {
                masterVolume: 0.8,
                enabled: true,
                categories: {
                    sfx: 0.9,
                    music: 0.5,
                    ui: 0.7
                }
            };
            
            expect(AudioConfig.validateConfig(validConfig)).toBe(true);
        });

        it('유효하지 않은 설정을 거부해야 한다', () => {
            const invalidConfigs = [
                { masterVolume: 1.5 }, // 범위 초과
                { masterVolume: -0.1 }, // 범위 미만
                { enabled: 'not-boolean' }, // 타입 오류
                { categories: { sfx: 2.0 } }, // 카테고리 볼륨 범위 초과
                null,
                undefined,
                'not-an-object'
            ];
            
            invalidConfigs.forEach(config => {
                expect(AudioConfig.validateConfig(config as any)).toBe(false);
            });
        });
    });

    describe('메모리 관리 (Memory Management)', () => {
        it('시스템을 정리할 수 있어야 한다', () => {
            const callback = vi.fn();
            audioConfig.on('config-changed', callback);
            
            audioConfig.destroy();
            
            audioConfig.setMasterVolume(0.5);
            
            // 이벤트가 발생하지 않아야 함
            expect(callback).not.toHaveBeenCalled();
        });
    });
});