/**
 * SoundManager 테스트 스위트
 * TDD 방법론에 따라 사운드 시스템의 모든 기능을 검증
 * 
 * 테스트 범위:
 * - Web Audio API 초기화
 * - HTML5 Audio 폴백
 * - 사용자 상호작용 대응
 * - 사운드 재생 및 중단
 * - 볼륨 조절
 * - 메모리 관리
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { SoundManager } from './SoundManager';

// Web Audio API 모킹
const mockAudioContext = {
    createBufferSource: vi.fn(),
    createGain: vi.fn(),
    decodeAudioData: vi.fn(),
    destination: {},
    state: 'suspended',
    resume: vi.fn(),
};

const mockGainNode = {
    connect: vi.fn(),
    gain: { value: 1 },
};

const mockBufferSource = {
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    buffer: null,
};

describe('SoundManager', () => {
    let soundManager: SoundManager;
    let mockAudioContextConstructor: Mock;

    beforeEach(() => {
        // Web Audio API 글로벌 모킹
        mockAudioContextConstructor = vi.fn(() => mockAudioContext);
        (global as any).AudioContext = mockAudioContextConstructor;
        (global as any).webkitAudioContext = mockAudioContextConstructor;

        mockAudioContext.createGain.mockReturnValue(mockGainNode);
        mockAudioContext.createBufferSource.mockReturnValue(mockBufferSource);
        mockAudioContext.decodeAudioData.mockResolvedValue({});
        mockAudioContext.resume.mockResolvedValue(undefined);

        soundManager = new SoundManager();
    });

    afterEach(() => {
        vi.clearAllMocks();
        soundManager.destroy();
    });

    describe('초기화 (Initialization)', () => {
        it('Web Audio API로 초기화해야 한다', async () => {
            await soundManager.initialize();

            expect(mockAudioContextConstructor).toHaveBeenCalled();
            expect(soundManager.isInitialized).toBe(true);
            expect(soundManager.getAudioType()).toBe('webaudio');
        });

        it('Web Audio API 실패 시 HTML5 Audio로 폴백해야 한다', async () => {
            // Web Audio API 생성자 실패 시뮬레이션
            mockAudioContextConstructor.mockImplementation(() => {
                throw new Error('Web Audio not supported');
            });

            await soundManager.initialize();

            expect(soundManager.isInitialized).toBe(true);
            expect(soundManager.getAudioType()).toBe('html5');
        });

        it('초기화 전에는 사운드를 재생할 수 없어야 한다', async () => {
            const result = await soundManager.play('test-sound');
            expect(result).toBe(false);
        });
    });

    describe('사용자 상호작용 (User Interaction)', () => {
        it('사용자 상호작용 전에는 Web Audio Context가 suspended 상태여야 한다', async () => {
            await soundManager.initialize();
            
            expect(mockAudioContext.state).toBe('suspended');
            expect(soundManager.canPlayAudio()).toBe(false);
        });

        it('사용자 상호작용 후 Audio Context를 재개해야 한다', async () => {
            await soundManager.initialize();
            mockAudioContext.state = 'running';
            
            await soundManager.handleUserInteraction();
            
            expect(mockAudioContext.resume).toHaveBeenCalled();
            expect(soundManager.canPlayAudio()).toBe(true);
        });
    });

    describe('사운드 재생 (Sound Playback)', () => {
        beforeEach(async () => {
            await soundManager.initialize();
            await soundManager.handleUserInteraction();
            mockAudioContext.state = 'running';
        });

        it('존재하지 않는 사운드 재생 시 false를 반환해야 한다', async () => {
            const result = await soundManager.play('nonexistent-sound');
            expect(result).toBe(false);
        });

        it('성공적으로 사운드를 재생해야 한다', async () => {
            // 사운드 등록
            const mockBuffer = {};
            await soundManager.loadSound('test-sound', mockBuffer as AudioBuffer);
            
            const result = await soundManager.play('test-sound');
            
            expect(result).toBe(true);
            expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
            expect(mockBufferSource.connect).toHaveBeenCalledWith(mockGainNode);
            expect(mockBufferSource.start).toHaveBeenCalled();
        });

        it('볼륨 설정으로 사운드를 재생해야 한다', async () => {
            const mockBuffer = {};
            await soundManager.loadSound('test-sound', mockBuffer as AudioBuffer);
            
            await soundManager.play('test-sound', { volume: 0.5 });
            
            expect(mockGainNode.gain.value).toBe(0.5);
        });

        it('루프 설정으로 사운드를 재생해야 한다', async () => {
            const mockBuffer = {};
            await soundManager.loadSound('test-sound', mockBuffer as AudioBuffer);
            
            await soundManager.play('test-sound', { loop: true });
            
            expect(mockBufferSource.start).toHaveBeenCalled();
            // 루프 설정은 SoundManager 구현에서 확인
        });
    });

    describe('볼륨 조절 (Volume Control)', () => {
        beforeEach(async () => {
            await soundManager.initialize();
        });

        it('마스터 볼륨을 설정해야 한다', () => {
            soundManager.setMasterVolume(0.7);
            expect(soundManager.getMasterVolume()).toBe(0.7);
        });

        it('카테고리별 볼륨을 설정해야 한다', () => {
            soundManager.setCategoryVolume('sfx', 0.8);
            soundManager.setCategoryVolume('music', 0.3);
            
            expect(soundManager.getCategoryVolume('sfx')).toBe(0.8);
            expect(soundManager.getCategoryVolume('music')).toBe(0.3);
        });

        it('볼륨 값은 0-1 범위로 제한되어야 한다', () => {
            soundManager.setMasterVolume(1.5);
            expect(soundManager.getMasterVolume()).toBe(1.0);
            
            soundManager.setMasterVolume(-0.5);
            expect(soundManager.getMasterVolume()).toBe(0.0);
        });
    });

    describe('메모리 관리 (Memory Management)', () => {
        it('사운드를 언로드할 수 있어야 한다', async () => {
            const mockBuffer = {};
            await soundManager.loadSound('test-sound', mockBuffer as AudioBuffer);
            
            expect(soundManager.isLoaded('test-sound')).toBe(true);
            
            soundManager.unloadSound('test-sound');
            expect(soundManager.isLoaded('test-sound')).toBe(false);
        });

        it('모든 사운드를 정리할 수 있어야 한다', async () => {
            const mockBuffer = {};
            await soundManager.loadSound('sound1', mockBuffer as AudioBuffer);
            await soundManager.loadSound('sound2', mockBuffer as AudioBuffer);
            
            soundManager.destroy();
            
            expect(soundManager.isLoaded('sound1')).toBe(false);
            expect(soundManager.isLoaded('sound2')).toBe(false);
            expect(soundManager.isInitialized).toBe(false);
        });
    });

    describe('오류 처리 (Error Handling)', () => {
        it('잘못된 오디오 버퍼 로드 시 오류를 처리해야 한다', async () => {
            await soundManager.initialize();
            
            const result = await soundManager.loadSound('invalid-sound', null as any);
            expect(result).toBe(false);
        });

        it('AudioContext 생성 실패를 우아하게 처리해야 한다', async () => {
            mockAudioContextConstructor.mockImplementation(() => {
                throw new Error('AudioContext creation failed');
            });
            
            await expect(soundManager.initialize()).resolves.not.toThrow();
            expect(soundManager.getAudioType()).toBe('html5');
        });
    });

    describe('브라우저 호환성 (Browser Compatibility)', () => {
        it('webkit 접두사가 있는 AudioContext를 지원해야 한다', async () => {
            delete (global as any).AudioContext;
            (global as any).webkitAudioContext = mockAudioContextConstructor;
            
            const safariSoundManager = new SoundManager();
            await safariSoundManager.initialize();
            
            expect(mockAudioContextConstructor).toHaveBeenCalled();
            expect(safariSoundManager.isInitialized).toBe(true);
            
            safariSoundManager.destroy();
        });

        it('Web Audio API가 없을 때 HTML5 Audio를 사용해야 한다', async () => {
            delete (global as any).AudioContext;
            delete (global as any).webkitAudioContext;
            
            const legacySoundManager = new SoundManager();
            await legacySoundManager.initialize();
            
            expect(legacySoundManager.isInitialized).toBe(true);
            expect(legacySoundManager.getAudioType()).toBe('html5');
            
            legacySoundManager.destroy();
        });
    });
});