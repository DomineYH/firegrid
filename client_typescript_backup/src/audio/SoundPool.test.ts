/**
 * SoundPool 테스트 스위트
 * TDD 방법론에 따라 오디오 풀링 시스템을 검증
 * 
 * 테스트 범위:
 * - 사운드 인스턴스 풀링 및 재사용
 * - 동시 재생 제한 관리
 * - 메모리 효율적 BufferSource 관리
 * - 자동 정리 및 가비지 컬렉션
 * - 볼륨 및 피치 조절
 * - 페이드 인/아웃 효과
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { SoundPool } from './SoundPool';

// Web Audio API 모킹
const mockAudioContext = {
    createBufferSource: vi.fn(),
    createGain: vi.fn(),
    destination: {},
    currentTime: 0,
};

const mockGainNode = {
    connect: vi.fn(),
    gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
    },
};

const mockBufferSource = {
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    buffer: null,
    loop: false,
    onended: null as (() => void) | null,
};

const mockAudioBuffer = {
    sampleRate: 44100,
    length: 1024,
    duration: 0.5,
    numberOfChannels: 2,
} as AudioBuffer;

describe('SoundPool', () => {
    let soundPool: SoundPool;

    beforeEach(() => {
        soundPool = new SoundPool(mockAudioContext as AudioContext);
        vi.clearAllMocks();
        
        // Mock 기본 반환값 설정
        mockAudioContext.createGain.mockReturnValue(mockGainNode);
        mockAudioContext.createBufferSource.mockReturnValue(mockBufferSource);
        mockAudioContext.currentTime = 0;
    });

    afterEach(() => {
        soundPool.destroy();
    });

    describe('풀 초기화 및 관리 (Pool Initialization and Management)', () => {
        it('사운드 풀을 생성해야 한다', () => {
            const result = soundPool.createPool('test-sound', mockAudioBuffer, {
                poolSize: 5,
                maxConcurrent: 3
            });

            expect(result).toBe(true);
            expect(soundPool.hasPool('test-sound')).toBe(true);
            expect(soundPool.getPoolSize('test-sound')).toBe(5);
        });

        it('풀 크기를 동적으로 조정할 수 있어야 한다', () => {
            soundPool.createPool('test-sound', mockAudioBuffer, { poolSize: 3 });
            
            soundPool.resizePool('test-sound', 6);
            
            expect(soundPool.getPoolSize('test-sound')).toBe(6);
        });

        it('존재하지 않는 풀은 false를 반환해야 한다', () => {
            expect(soundPool.hasPool('nonexistent')).toBe(false);
            expect(soundPool.getPoolSize('nonexistent')).toBe(0);
        });

        it('풀을 제거할 수 있어야 한다', () => {
            soundPool.createPool('temp-pool', mockAudioBuffer);
            expect(soundPool.hasPool('temp-pool')).toBe(true);
            
            soundPool.removePool('temp-pool');
            expect(soundPool.hasPool('temp-pool')).toBe(false);
        });
    });

    describe('사운드 재생 (Sound Playback)', () => {
        beforeEach(() => {
            soundPool.createPool('test-sound', mockAudioBuffer, {
                poolSize: 3,
                maxConcurrent: 2
            });
        });

        it('사운드를 성공적으로 재생해야 한다', () => {
            const playId = soundPool.play('test-sound');

            expect(playId).toBeGreaterThan(0);
            expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
            expect(mockAudioContext.createGain).toHaveBeenCalled();
            expect(mockBufferSource.start).toHaveBeenCalled();
        });

        it('볼륨 설정으로 재생해야 한다', () => {
            const playId = soundPool.play('test-sound', { volume: 0.7 });

            expect(playId).toBeGreaterThan(0);
            expect(mockGainNode.gain.value).toBe(0.7);
        });

        it('루프 설정으로 재생해야 한다', () => {
            const playId = soundPool.play('test-sound', { loop: true });

            expect(playId).toBeGreaterThan(0);
            expect(mockBufferSource.loop).toBe(true);
        });

        it('존재하지 않는 사운드는 0을 반환해야 한다', () => {
            const playId = soundPool.play('nonexistent');
            expect(playId).toBe(0);
        });

        it('동시 재생 제한을 준수해야 한다', () => {
            const playId1 = soundPool.play('test-sound');
            const playId2 = soundPool.play('test-sound');
            const playId3 = soundPool.play('test-sound'); // 제한 초과

            expect(playId1).toBeGreaterThan(0);
            expect(playId2).toBeGreaterThan(0);
            expect(playId3).toBe(0); // 동시 재생 제한으로 실패
        });
    });

    describe('사운드 제어 (Sound Control)', () => {
        let playId: number;

        beforeEach(() => {
            soundPool.createPool('control-test', mockAudioBuffer);
            playId = soundPool.play('control-test');
        });

        it('재생 중인 사운드를 중단할 수 있어야 한다', () => {
            const result = soundPool.stop(playId);

            expect(result).toBe(true);
            expect(mockBufferSource.stop).toHaveBeenCalled();
        });

        it('존재하지 않는 playId는 false를 반환해야 한다', () => {
            const result = soundPool.stop(99999);
            expect(result).toBe(false);
        });

        it('재생 상태를 확인할 수 있어야 한다', () => {
            expect(soundPool.isPlaying(playId)).toBe(true);
            
            soundPool.stop(playId);
            expect(soundPool.isPlaying(playId)).toBe(false);
        });

        it('재생 중인 사운드의 볼륨을 조절할 수 있어야 한다', () => {
            const result = soundPool.setVolume(playId, 0.3);

            expect(result).toBe(true);
            expect(mockGainNode.gain.value).toBe(0.3);
        });

        it('특정 사운드의 모든 인스턴스를 중단할 수 있어야 한다', () => {
            const playId2 = soundPool.play('control-test');
            
            const stoppedCount = soundPool.stopAll('control-test');

            expect(stoppedCount).toBe(2);
            expect(mockBufferSource.stop).toHaveBeenCalledTimes(2);
        });
    });

    describe('페이드 효과 (Fade Effects)', () => {
        let playId: number;

        beforeEach(() => {
            soundPool.createPool('fade-test', mockAudioBuffer);
            playId = soundPool.play('fade-test', { volume: 0 }); // 무음으로 시작
            mockAudioContext.currentTime = 1.0; // 현재 시간 설정
        });

        it('페이드 인 효과를 적용해야 한다', () => {
            const result = soundPool.fadeIn(playId, 2.0, 0.8);

            expect(result).toBe(true);
            expect(mockGainNode.gain.setValueAtTime).toHaveBeenCalledWith(0, 1.0);
            expect(mockGainNode.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.8, 3.0);
        });

        it('페이드 아웃 효과를 적용해야 한다', () => {
            const result = soundPool.fadeOut(playId, 1.5);

            expect(result).toBe(true);
            expect(mockGainNode.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 2.5);
        });

        it('페이드 아웃 완료 후 자동 중단되어야 한다', async () => {
            soundPool.fadeOut(playId, 0.1); // 짧은 페이드 아웃
            
            // 페이드 완료까지 대기
            await new Promise(resolve => setTimeout(resolve, 150));
            
            expect(soundPool.isPlaying(playId)).toBe(false);
        });

        it('존재하지 않는 playId에 페이드를 적용하면 false를 반환해야 한다', () => {
            expect(soundPool.fadeIn(99999, 1.0, 1.0)).toBe(false);
            expect(soundPool.fadeOut(99999, 1.0)).toBe(false);
        });
    });

    describe('메모리 관리 (Memory Management)', () => {
        it('사용 가능한 인스턴스 수를 반환해야 한다', () => {
            soundPool.createPool('memory-test', mockAudioBuffer, { poolSize: 5 });
            
            expect(soundPool.getAvailableInstances('memory-test')).toBe(5);
            
            soundPool.play('memory-test');
            expect(soundPool.getAvailableInstances('memory-test')).toBe(4);
        });

        it('활성 인스턴스 수를 반환해야 한다', () => {
            soundPool.createPool('active-test', mockAudioBuffer, { poolSize: 3 });
            
            expect(soundPool.getActiveInstances('active-test')).toBe(0);
            
            soundPool.play('active-test');
            soundPool.play('active-test');
            
            expect(soundPool.getActiveInstances('active-test')).toBe(2);
        });

        it('풀 통계 정보를 반환해야 한다', () => {
            soundPool.createPool('stats-test', mockAudioBuffer, { 
                poolSize: 4, 
                maxConcurrent: 3 
            });
            
            soundPool.play('stats-test');
            
            const stats = soundPool.getPoolStats('stats-test');
            
            expect(stats).toEqual({
                poolSize: 4,
                maxConcurrent: 3,
                activeInstances: 1,
                availableInstances: 3
            });
        });

        it('재생 완료된 인스턴스를 자동으로 풀에 반환해야 한다', () => {
            soundPool.createPool('auto-return', mockAudioBuffer, { poolSize: 2 });
            
            const playId = soundPool.play('auto-return');
            expect(soundPool.getAvailableInstances('auto-return')).toBe(1);
            
            // onended 콜백 시뮬레이션
            if (mockBufferSource.onended) {
                mockBufferSource.onended();
            }
            
            expect(soundPool.getAvailableInstances('auto-return')).toBe(2);
        });

        it('모든 풀을 정리할 수 있어야 한다', () => {
            soundPool.createPool('pool1', mockAudioBuffer);
            soundPool.createPool('pool2', mockAudioBuffer);
            
            expect(soundPool.hasPool('pool1')).toBe(true);
            expect(soundPool.hasPool('pool2')).toBe(true);
            
            soundPool.clear();
            
            expect(soundPool.hasPool('pool1')).toBe(false);
            expect(soundPool.hasPool('pool2')).toBe(false);
        });
    });

    describe('오류 처리 (Error Handling)', () => {
        it('잘못된 AudioContext에 대해 오류를 처리해야 한다', () => {
            const invalidPool = new SoundPool(null as any);
            
            const result = invalidPool.createPool('invalid', mockAudioBuffer);
            expect(result).toBe(false);
            
            invalidPool.destroy();
        });

        it('null AudioBuffer에 대해 오류를 처리해야 한다', () => {
            const result = soundPool.createPool('null-buffer', null as any);
            expect(result).toBe(false);
        });

        it('Web Audio API 에러를 우아하게 처리해야 한다', () => {
            mockAudioContext.createBufferSource.mockImplementationOnce(() => {
                throw new Error('Web Audio API Error');
            });
            
            soundPool.createPool('error-test', mockAudioBuffer);
            const playId = soundPool.play('error-test');
            
            expect(playId).toBe(0); // 재생 실패
        });
    });

    describe('설정 옵션 (Configuration Options)', () => {
        it('기본 설정으로 풀을 생성해야 한다', () => {
            soundPool.createPool('default-config', mockAudioBuffer);
            
            const stats = soundPool.getPoolStats('default-config');
            
            expect(stats.poolSize).toBeGreaterThan(0);
            expect(stats.maxConcurrent).toBeGreaterThan(0);
        });

        it('사용자 정의 설정을 적용해야 한다', () => {
            const options = {
                poolSize: 8,
                maxConcurrent: 5,
                preloadInstances: 3
            };
            
            soundPool.createPool('custom-config', mockAudioBuffer, options);
            
            const stats = soundPool.getPoolStats('custom-config');
            
            expect(stats.poolSize).toBe(8);
            expect(stats.maxConcurrent).toBe(5);
        });
    });
});