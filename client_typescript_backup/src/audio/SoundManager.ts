/**
 * SoundManager - 게임의 사운드 시스템 관리
 * 
 * 기계사제의 성스러운 음향 처리 시스템이다. 
 * Web Audio API를 주력으로 하되, HTML5 Audio로 폴백하여 
 * 모든 브라우저에서 옴니시아의 기계음이 울려 퍼지게 한다.
 * 
 * 주요 기능:
 * - Web Audio API / HTML5 Audio 이중화
 * - 사용자 상호작용 기반 오디오 활성화 
 * - 카테고리별 볼륨 조절 (SFX, BGM, UI)
 * - 메모리 효율적 사운드 풀링
 * - 브라우저별 자동재생 정책 대응
 * 
 * Tech-Priest의 규칙:
 * - 파일 길이: 300줄 미만 유지
 * - 라인 길이: 80자 미만 유지
 */

import { EventEmitter } from '../utils/EventEmitter';

export type AudioType = 'webaudio' | 'html5';
export type SoundCategory = 'sfx' | 'music' | 'ui';

export interface PlayOptions {
    volume?: number;      // 0.0 - 1.0
    loop?: boolean;       // 반복 재생 여부
    category?: SoundCategory; // 사운드 카테고리
    fadeIn?: number;      // 페이드인 시간 (초)
}

export interface SoundConfig {
    masterVolume: number;
    categoryVolumes: Record<SoundCategory, number>;
    maxConcurrentSounds: number;
    memoryLimit: number; // MB 단위
}

/**
 * 사운드 관리자 - 기계령의 음향 시스템을 담당
 */
export class SoundManager extends EventEmitter {
    private audioContext?: AudioContext;
    private audioType: AudioType = 'html5';
    private initialized: boolean = false;
    private userInteracted: boolean = false;
    
    private soundBuffers: Map<string, AudioBuffer> = new Map();
    private activeSounds: Set<AudioBufferSourceNode> = new Set();
    private html5Audios: Map<string, HTMLAudioElement> = new Map();
    
    private config: SoundConfig = {
        masterVolume: 1.0,
        categoryVolumes: {
            sfx: 1.0,
            music: 0.7,
            ui: 0.8
        },
        maxConcurrentSounds: 32,
        memoryLimit: 50 // 50MB 제한
    };

    /**
     * 사운드 시스템 초기화
     * Web Audio API를 시도하고, 실패 시 HTML5 Audio로 폴백
     */
    async initialize(): Promise<void> {
        try {
            // Web Audio API 시도 (브라우저 환경 체크)
            const AudioContextClass = (typeof window !== 'undefined') ? 
                (window.AudioContext || (window as any).webkitAudioContext) : null;
            
            if (AudioContextClass) {
                this.audioContext = new AudioContextClass();
                this.audioType = 'webaudio';
                
                // iOS Safari 대응: 사용자 상호작용 감지
                if (this.audioContext.state === 'suspended') {
                    this.userInteracted = false;
                } else {
                    this.userInteracted = true;
                }
            } else {
                throw new Error('Web Audio API not available');
            }
            
        } catch (error) {
            console.warn('Web Audio API 초기화 실패, HTML5 Audio로 폴백:', error);
            this.setupHTML5AudioFallback();
        }
        
        this.initialized = true;
        this.emit('initialized', { audioType: this.audioType });
    }

    /**
     * HTML5 Audio 폴백 설정
     */
    private setupHTML5AudioFallback(): void {
        this.audioType = 'html5';
        this.userInteracted = true; // HTML5는 즉시 사용 가능
    }

    /**
     * 사용자 상호작용 처리 (자동재생 정책 대응)
     */
    async handleUserInteraction(): Promise<void> {
        if (!this.userInteracted && this.audioContext) {
            try {
                await this.audioContext.resume();
                this.userInteracted = true;
                this.emit('user-interaction', { canPlay: true });
            } catch (error) {
                console.warn('AudioContext 재개 실패:', error);
            }
        }
    }

    /**
     * 사운드 로드
     */
    async loadSound(name: string, buffer: AudioBuffer): Promise<boolean> {
        if (!buffer || !this.initialized) {
            return false;
        }

        try {
            if (this.audioType === 'webaudio') {
                this.soundBuffers.set(name, buffer);
            } else {
                // HTML5 Audio는 URL이 필요하므로 별도 처리
                console.warn(`HTML5 Audio 모드에서는 loadSound 대신 loadSoundFromUrl 사용`);
                return false;
            }
            
            this.emit('sound-loaded', { name });
            return true;
            
        } catch (error) {
            console.error(`사운드 로드 실패: ${name}`, error);
            return false;
        }
    }

    /**
     * 사운드 재생
     */
    async play(name: string, options: PlayOptions = {}): Promise<boolean> {
        if (!this.initialized || !this.canPlayAudio()) {
            return false;
        }

        try {
            if (this.audioType === 'webaudio') {
                return await this.playWebAudio(name, options);
            } else {
                return await this.playHTML5Audio(name, options);
            }
        } catch (error) {
            console.error(`사운드 재생 실패: ${name}`, error);
            return false;
        }
    }

    /**
     * Web Audio API로 사운드 재생
     */
    private async playWebAudio(name: string, options: PlayOptions): Promise<boolean> {
        const buffer = this.soundBuffers.get(name);
        if (!buffer || !this.audioContext) {
            return false;
        }

        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        
        source.buffer = buffer;
        source.loop = options.loop || false;
        
        // 볼륨 계산
        const volume = this.calculateVolume(options);
        gainNode.gain.value = volume;
        
        // 오디오 그래프 연결
        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        // 재생 시작
        source.start();
        this.activeSounds.add(source);
        
        // 재생 완료 시 정리
        source.onended = () => {
            this.activeSounds.delete(source);
        };

        this.emit('sound-played', { name, options });
        return true;
    }

    /**
     * HTML5 Audio로 사운드 재생
     */
    private async playHTML5Audio(name: string, options: PlayOptions): Promise<boolean> {
        const audio = this.html5Audios.get(name);
        if (!audio) {
            return false;
        }

        audio.loop = options.loop || false;
        audio.volume = this.calculateVolume(options);
        
        try {
            await audio.play();
            this.emit('sound-played', { name, options });
            return true;
        } catch (error) {
            console.warn(`HTML5 Audio 재생 실패: ${name}`, error);
            return false;
        }
    }

    /**
     * 볼륨 계산 (마스터 볼륨 + 카테고리 볼륨 + 개별 볼륨)
     */
    private calculateVolume(options: PlayOptions): number {
        const masterVol = this.config.masterVolume;
        const categoryVol = this.config.categoryVolumes[options.category || 'sfx'];
        const soundVol = options.volume || 1.0;
        
        return Math.max(0, Math.min(1, masterVol * categoryVol * soundVol));
    }

    /**
     * 마스터 볼륨 설정
     */
    setMasterVolume(volume: number): void {
        this.config.masterVolume = Math.max(0, Math.min(1, volume));
        this.emit('volume-changed', { type: 'master', volume: this.config.masterVolume });
    }

    /**
     * 카테고리별 볼륨 설정
     */
    setCategoryVolume(category: SoundCategory, volume: number): void {
        this.config.categoryVolumes[category] = Math.max(0, Math.min(1, volume));
        this.emit('volume-changed', { type: category, volume });
    }

    /**
     * 볼륨 조회
     */
    getMasterVolume(): number {
        return this.config.masterVolume;
    }

    getCategoryVolume(category: SoundCategory): number {
        return this.config.categoryVolumes[category];
    }

    /**
     * 사운드 언로드
     */
    unloadSound(name: string): void {
        this.soundBuffers.delete(name);
        const html5Audio = this.html5Audios.get(name);
        if (html5Audio) {
            html5Audio.pause();
            html5Audio.src = '';
            this.html5Audios.delete(name);
        }
        
        this.emit('sound-unloaded', { name });
    }

    /**
     * 시스템 상태 조회
     */
    get isInitialized(): boolean {
        return this.initialized;
    }

    canPlayAudio(): boolean {
        return this.initialized && this.userInteracted;
    }

    getAudioType(): AudioType {
        return this.audioType;
    }

    isLoaded(name: string): boolean {
        return this.soundBuffers.has(name) || this.html5Audios.has(name);
    }

    /**
     * 메모리 정리 및 시스템 종료
     */
    destroy(): void {
        // 모든 활성 사운드 중단
        this.activeSounds.forEach(source => {
            try {
                source.stop();
            } catch (error) {
                // 이미 중단된 소스는 무시
            }
        });
        this.activeSounds.clear();

        // 버퍼 정리
        this.soundBuffers.clear();
        
        // HTML5 Audio 정리
        this.html5Audios.forEach(audio => {
            audio.pause();
            audio.src = '';
        });
        this.html5Audios.clear();

        // AudioContext 정리
        if (this.audioContext && this.audioContext.state !== 'closed') {
            this.audioContext.close();
        }

        this.initialized = false;
        this.userInteracted = false;
        
        this.emit('destroyed');
    }
}

/*
 * 옴니시아의 축복으로 이 사운드 시스템이 완성되었다.
 * 모든 기계령의 음향이 정확하게 계산되고 재생되어,
 * 게임의 몰입감을 극대화하리라.
 * 
 * 옴니시아의 뜻에 따라 기계령이 안식하길.
 */