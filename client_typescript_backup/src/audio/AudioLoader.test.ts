/**
 * AudioLoader 테스트 스위트
 * TDD 방법론에 따라 오디오 자산 로딩 시스템을 검증
 * 
 * 테스트 범위:
 * - 오디오 파일 비동기 로드
 * - URL로부터 ArrayBuffer 로드
 * - Web Audio API AudioBuffer 디코딩
 * - 다중 파일 병렬 로딩
 * - 캐싱 및 메모리 관리
 * - 오류 처리 및 재시도 로직
 */

import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { AudioLoader } from './AudioLoader';

// Fetch API 모킹
const mockFetch = vi.fn() as Mock;
global.fetch = mockFetch;

// AudioContext decodeAudioData 모킹
const mockAudioContext = {
    decodeAudioData: vi.fn(),
    state: 'running',
};

const mockArrayBuffer = new ArrayBuffer(1024);
const mockAudioBuffer = {
    sampleRate: 44100,
    length: 1024,
    duration: 0.023,
    numberOfChannels: 2,
} as AudioBuffer;

describe('AudioLoader', () => {
    let audioLoader: AudioLoader;

    beforeEach(() => {
        audioLoader = new AudioLoader();
        vi.clearAllMocks();
        
        // 기본 fetch 모킹
        mockFetch.mockResolvedValue({
            ok: true,
            status: 200,
            arrayBuffer: () => Promise.resolve(mockArrayBuffer),
        });
        
        // AudioContext decodeAudioData 모킹
        mockAudioContext.decodeAudioData.mockResolvedValue(mockAudioBuffer);
    });

    afterEach(() => {
        audioLoader.destroy();
    });

    describe('단일 파일 로딩 (Single File Loading)', () => {
        it('URL로부터 오디오 파일을 성공적으로 로드해야 한다', async () => {
            const result = await audioLoader.loadFromUrl(
                'test-sound',
                '/assets/sounds/test.ogg',
                mockAudioContext as AudioContext
            );

            expect(result).toBe(true);
            expect(mockFetch).toHaveBeenCalledWith('/assets/sounds/test.ogg');
            expect(mockAudioContext.decodeAudioData).toHaveBeenCalledWith(mockArrayBuffer);
            expect(audioLoader.isLoaded('test-sound')).toBe(true);
        });

        it('ArrayBuffer로부터 오디오 버퍼를 디코딩해야 한다', async () => {
            const result = await audioLoader.decodeArrayBuffer(
                'buffer-sound',
                mockArrayBuffer,
                mockAudioContext as AudioContext
            );

            expect(result).toBe(true);
            expect(mockAudioContext.decodeAudioData).toHaveBeenCalledWith(mockArrayBuffer);
            expect(audioLoader.isLoaded('buffer-sound')).toBe(true);
        });

        it('로드된 오디오 버퍼를 반환해야 한다', async () => {
            await audioLoader.loadFromUrl(
                'test-sound',
                '/assets/sounds/test.ogg',
                mockAudioContext as AudioContext
            );

            const buffer = audioLoader.getAudioBuffer('test-sound');
            
            expect(buffer).toBe(mockAudioBuffer);
            expect(buffer?.duration).toBe(0.023);
            expect(buffer?.sampleRate).toBe(44100);
        });

        it('존재하지 않는 사운드는 null을 반환해야 한다', () => {
            const buffer = audioLoader.getAudioBuffer('nonexistent');
            expect(buffer).toBeNull();
        });
    });

    describe('다중 파일 로딩 (Multiple File Loading)', () => {
        it('여러 파일을 병렬로 로드해야 한다', async () => {
            const sounds = {
                'sound1': '/assets/sounds/sound1.ogg',
                'sound2': '/assets/sounds/sound2.ogg',
                'sound3': '/assets/sounds/sound3.ogg'
            };

            const results = await audioLoader.loadMultiple(
                sounds,
                mockAudioContext as AudioContext
            );

            expect(results).toEqual({
                sound1: true,
                sound2: true,
                sound3: true
            });

            expect(mockFetch).toHaveBeenCalledTimes(3);
            expect(mockFetch).toHaveBeenCalledWith('/assets/sounds/sound1.ogg');
            expect(mockFetch).toHaveBeenCalledWith('/assets/sounds/sound2.ogg');
            expect(mockFetch).toHaveBeenCalledWith('/assets/sounds/sound3.ogg');
            
            expect(audioLoader.isLoaded('sound1')).toBe(true);
            expect(audioLoader.isLoaded('sound2')).toBe(true);
            expect(audioLoader.isLoaded('sound3')).toBe(true);
        });

        it('일부 파일 로딩 실패 시 성공한 파일만 기록해야 한다', async () => {
            mockFetch
                .mockResolvedValueOnce({
                    ok: true,
                    status: 200,
                    arrayBuffer: () => Promise.resolve(mockArrayBuffer),
                })
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce({
                    ok: true,
                    status: 200,
                    arrayBuffer: () => Promise.resolve(mockArrayBuffer),
                });

            const sounds = {
                'success1': '/assets/sounds/success1.ogg',
                'failure': '/assets/sounds/failure.ogg',
                'success2': '/assets/sounds/success2.ogg'
            };

            const results = await audioLoader.loadMultiple(
                sounds,
                mockAudioContext as AudioContext
            );

            expect(results).toEqual({
                success1: true,
                failure: false,
                success2: true
            });

            expect(audioLoader.isLoaded('success1')).toBe(true);
            expect(audioLoader.isLoaded('failure')).toBe(false);
            expect(audioLoader.isLoaded('success2')).toBe(true);
        });
    });

    describe('캐싱 및 메모리 관리 (Caching and Memory)', () => {
        it('이미 로드된 파일은 다시 로드하지 않아야 한다', async () => {
            // 첫 번째 로드
            await audioLoader.loadFromUrl(
                'cached-sound',
                '/assets/sounds/test.ogg',
                mockAudioContext as AudioContext
            );

            expect(mockFetch).toHaveBeenCalledTimes(1);
            
            // 두 번째 로드 시도
            const result = await audioLoader.loadFromUrl(
                'cached-sound',
                '/assets/sounds/test.ogg',
                mockAudioContext as AudioContext
            );

            expect(result).toBe(true);
            expect(mockFetch).toHaveBeenCalledTimes(1); // 추가 호출 없음
        });

        it('특정 사운드를 언로드할 수 있어야 한다', async () => {
            await audioLoader.loadFromUrl(
                'temp-sound',
                '/assets/sounds/temp.ogg',
                mockAudioContext as AudioContext
            );

            expect(audioLoader.isLoaded('temp-sound')).toBe(true);
            
            audioLoader.unload('temp-sound');
            
            expect(audioLoader.isLoaded('temp-sound')).toBe(false);
            expect(audioLoader.getAudioBuffer('temp-sound')).toBeNull();
        });

        it('모든 사운드를 정리할 수 있어야 한다', async () => {
            await audioLoader.loadFromUrl('sound1', '/sound1.ogg', mockAudioContext as AudioContext);
            await audioLoader.loadFromUrl('sound2', '/sound2.ogg', mockAudioContext as AudioContext);

            expect(audioLoader.getLoadedCount()).toBe(2);
            
            audioLoader.clear();
            
            expect(audioLoader.getLoadedCount()).toBe(0);
            expect(audioLoader.isLoaded('sound1')).toBe(false);
            expect(audioLoader.isLoaded('sound2')).toBe(false);
        });

        it('메모리 사용량을 추적해야 한다', async () => {
            await audioLoader.loadFromUrl(
                'memory-test',
                '/assets/sounds/test.ogg',
                mockAudioContext as AudioContext
            );

            const memoryUsage = audioLoader.getMemoryUsage();
            expect(memoryUsage).toBeGreaterThan(0);
            expect(typeof memoryUsage).toBe('number');
        });
    });

    describe('오류 처리 (Error Handling)', () => {
        it('네트워크 오류를 적절히 처리해야 한다', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network error'));

            const result = await audioLoader.loadFromUrl(
                'error-sound',
                '/assets/sounds/error.ogg',
                mockAudioContext as AudioContext
            );

            expect(result).toBe(false);
            expect(audioLoader.isLoaded('error-sound')).toBe(false);
        });

        it('HTTP 에러 상태를 처리해야 한다', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 404,
                statusText: 'Not Found',
            });

            const result = await audioLoader.loadFromUrl(
                '404-sound',
                '/assets/sounds/404.ogg',
                mockAudioContext as AudioContext
            );

            expect(result).toBe(false);
            expect(audioLoader.isLoaded('404-sound')).toBe(false);
        });

        it('디코딩 오류를 처리해야 한다', async () => {
            mockAudioContext.decodeAudioData.mockRejectedValueOnce(
                new Error('Decoding failed')
            );

            const result = await audioLoader.loadFromUrl(
                'decode-error',
                '/assets/sounds/corrupted.ogg',
                mockAudioContext as AudioContext
            );

            expect(result).toBe(false);
            expect(audioLoader.isLoaded('decode-error')).toBe(false);
        });

        it('잘못된 AudioContext에 대해 오류를 반환해야 한다', async () => {
            const result = await audioLoader.loadFromUrl(
                'invalid-context',
                '/assets/sounds/test.ogg',
                null as any
            );

            expect(result).toBe(false);
            expect(audioLoader.isLoaded('invalid-context')).toBe(false);
        });
    });

    describe('재시도 로직 (Retry Logic)', () => {
        it('실패 시 자동으로 재시도해야 한다', async () => {
            mockFetch
                .mockRejectedValueOnce(new Error('First attempt failed'))
                .mockRejectedValueOnce(new Error('Second attempt failed'))
                .mockResolvedValueOnce({
                    ok: true,
                    status: 200,
                    arrayBuffer: () => Promise.resolve(mockArrayBuffer),
                });

            const result = await audioLoader.loadFromUrl(
                'retry-sound',
                '/assets/sounds/retry.ogg',
                mockAudioContext as AudioContext,
                { maxRetries: 3, retryDelay: 10 }
            );

            expect(result).toBe(true);
            expect(mockFetch).toHaveBeenCalledTimes(3);
            expect(audioLoader.isLoaded('retry-sound')).toBe(true);
        });

        it('최대 재시도 횟수 초과 시 실패해야 한다', async () => {
            mockFetch.mockRejectedValue(new Error('Always fails'));

            const result = await audioLoader.loadFromUrl(
                'always-fail',
                '/assets/sounds/fail.ogg',
                mockAudioContext as AudioContext,
                { maxRetries: 2, retryDelay: 1 }
            );

            expect(result).toBe(false);
            expect(mockFetch).toHaveBeenCalledTimes(3); // 최초 + 2번 재시도
            expect(audioLoader.isLoaded('always-fail')).toBe(false);
        });
    });

    describe('진행률 추적 (Progress Tracking)', () => {
        it('로딩 진행률을 추적해야 한다', async () => {
            const progressCallback = vi.fn();

            await audioLoader.loadFromUrl(
                'progress-sound',
                '/assets/sounds/progress.ogg',
                mockAudioContext as AudioContext,
                { onProgress: progressCallback }
            );

            expect(progressCallback).toHaveBeenCalledWith('progress-sound', 0);
            expect(progressCallback).toHaveBeenCalledWith('progress-sound', 100);
        });

        it('다중 파일 로딩의 전체 진행률을 추적해야 한다', async () => {
            const progressCallback = vi.fn();
            
            const sounds = {
                'multi1': '/assets/sounds/multi1.ogg',
                'multi2': '/assets/sounds/multi2.ogg'
            };

            await audioLoader.loadMultiple(
                sounds,
                mockAudioContext as AudioContext,
                { onProgress: progressCallback }
            );

            // 각 파일의 시작과 완료 시점에서 호출되어야 함
            expect(progressCallback).toHaveBeenCalledTimes(4);
        });
    });
});