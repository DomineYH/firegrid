/**
 * Vitest 테스트 환경 설정
 * 
 * 브라우저 API 모킹 및 테스트 환경 초기화
 * jsdom 환경에서 Web Audio API 및 기타 브라우저 API 모킹
 */

import { vi } from 'vitest';

// Web Audio API 모킹
const mockAudioContext = {
    createBufferSource: vi.fn(),
    createGain: vi.fn(),
    decodeAudioData: vi.fn(),
    destination: {},
    state: 'suspended',
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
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
    loop: false,
    onended: null as (() => void) | null,
};

// 글로벌 AudioContext 모킹
Object.defineProperty(window, 'AudioContext', {
    value: vi.fn(() => mockAudioContext),
    configurable: true,
});

Object.defineProperty(window, 'webkitAudioContext', {
    value: vi.fn(() => mockAudioContext),
    configurable: true,
});

// 기본 반환값 설정
mockAudioContext.createGain.mockReturnValue(mockGainNode);
mockAudioContext.createBufferSource.mockReturnValue(mockBufferSource);
mockAudioContext.decodeAudioData.mockResolvedValue({});

// HTMLAudioElement 모킹
Object.defineProperty(window, 'HTMLAudioElement', {
    value: vi.fn().mockImplementation(() => ({
        play: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
        load: vi.fn(),
        volume: 1,
        loop: false,
        src: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    })),
    configurable: true,
});

// Performance API 모킹 (필요한 경우)
Object.defineProperty(window, 'performance', {
    value: {
        now: vi.fn(() => Date.now()),
        mark: vi.fn(),
        measure: vi.fn(),
    },
    configurable: true,
});

// requestAnimationFrame 모킹 (이미 jsdom에서 제공하지만 명시적으로)
global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = vi.fn();

// 각 테스트 후 모든 mock 초기화
beforeEach(() => {
    vi.clearAllMocks();
    
    // AudioContext 상태 초기화
    mockAudioContext.state = 'suspended';
    mockGainNode.gain.value = 1;
    mockBufferSource.buffer = null;
    mockBufferSource.loop = false;
    mockBufferSource.onended = null;
});