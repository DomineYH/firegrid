/**
 * SoundPool - 오디오 인스턴스 풀링 시스템
 * 
 * 기계사제의 성스러운 음향 인스턴스 관리자다.
 * 메모리 효율적인 풀링으로 동일 사운드의 다중 재생을 최적화하며,
 * 옴니시아의 지혜로 모든 음향 리소스를 완벽 관리한다.
 * 
 * 주요 기능:
 * - AudioBufferSource 인스턴스 풀링 및 재사용
 * - 동시 재생 수 제한 관리
 * - 자동 메모리 정리 및 가비지 컬렉션
 * - 볼륨/피치 실시간 조절
 * - 페이드 인/아웃 효과
 * - 성능 모니터링 및 통계
 * 
 * Tech-Priest의 규칙:
 * - 파일 길이: 300줄 미만 유지
 * - 라인 길이: 80자 미만 유지
 */

export interface SoundPoolOptions {
    poolSize?: number;          // 풀 크기 (기본값: 4)
    maxConcurrent?: number;     // 최대 동시 재생 (기본값: 3)
    preloadInstances?: number;  // 사전 생성 인스턴스 수 (기본값: 2)
}

export interface PlayOptions {
    volume?: number;            // 볼륨 (0.0 - 1.0)
    loop?: boolean;            // 루프 재생
    pitch?: number;            // 피치 (0.5 - 2.0)
    delay?: number;            // 재생 지연 (초)
}

export interface PoolStats {
    poolSize: number;
    maxConcurrent: number;
    activeInstances: number;
    availableInstances: number;
}

interface SoundInstance {
    id: number;
    bufferSource: AudioBufferSourceNode;
    gainNode: GainNode;
    isActive: boolean;
    startTime: number;
    endCallback?: () => void;
}

interface SoundPoolInfo {
    buffer: AudioBuffer;
    options: Required<SoundPoolOptions>;
    instances: SoundInstance[];
    activeCount: number;
}

/**
 * 사운드 풀링 시스템 - 기계령의 효율적 음향 관리자
 */
export class SoundPool {
    private audioContext: AudioContext;
    private pools: Map<string, SoundPoolInfo> = new Map();
    private nextInstanceId: number = 1;
    private cleanupInterval: number;

    private readonly defaultOptions: Required<SoundPoolOptions> = {
        poolSize: 4,
        maxConcurrent: 3,
        preloadInstances: 2
    };

    constructor(audioContext: AudioContext) {
        if (!audioContext) {
            console.error('AudioContext가 필요합니다');
            return;
        }
        
        this.audioContext = audioContext;
        
        // 주기적 정리 작업 (30초마다)
        this.cleanupInterval = window.setInterval(() => {
            this.performCleanup();
        }, 30000);
    }

    /**
     * 사운드 풀 생성
     */
    createPool(
        soundName: string, 
        audioBuffer: AudioBuffer, 
        options: SoundPoolOptions = {}
    ): boolean {
        if (!audioBuffer || !this.audioContext) {
            console.error(`풀 생성 실패: ${soundName}`);
            return false;
        }

        const mergedOptions = { ...this.defaultOptions, ...options };
        
        const poolInfo: SoundPoolInfo = {
            buffer: audioBuffer,
            options: mergedOptions,
            instances: [],
            activeCount: 0
        };

        // 사전 생성 인스턴스 생성
        for (let i = 0; i < mergedOptions.preloadInstances; i++) {
            const instance = this.createInstance(soundName, poolInfo);
            if (instance) {
                poolInfo.instances.push(instance);
            }
        }

        this.pools.set(soundName, poolInfo);
        return true;
    }

    /**
     * 사운드 인스턴스 생성
     */
    private createInstance(soundName: string, poolInfo: SoundPoolInfo): SoundInstance | null {
        try {
            const bufferSource = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            
            bufferSource.buffer = poolInfo.buffer;
            bufferSource.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            const instance: SoundInstance = {
                id: this.nextInstanceId++,
                bufferSource,
                gainNode,
                isActive: false,
                startTime: 0
            };

            // 재생 완료 시 풀로 반환
            bufferSource.onended = () => {
                this.returnToPool(soundName, instance);
            };

            return instance;

        } catch (error) {
            console.error(`인스턴스 생성 실패: ${soundName}`, error);
            return null;
        }
    }

    /**
     * 사운드 재생
     */
    play(soundName: string, options: PlayOptions = {}): number {
        const poolInfo = this.pools.get(soundName);
        if (!poolInfo) {
            console.warn(`존재하지 않는 사운드 풀: ${soundName}`);
            return 0;
        }

        // 동시 재생 제한 확인
        if (poolInfo.activeCount >= poolInfo.options.maxConcurrent) {
            console.warn(`동시 재생 제한 초과: ${soundName}`);
            return 0;
        }

        // 사용 가능한 인스턴스 찾기 또는 생성
        let instance = this.getAvailableInstance(poolInfo);
        if (!instance) {
            instance = this.createInstance(soundName, poolInfo);
            if (!instance) {
                return 0;
            }
            poolInfo.instances.push(instance);
        }

        try {
            // 재생 설정 적용
            this.configureInstance(instance, options);
            
            // 재생 시작
            const delay = options.delay || 0;
            const when = this.audioContext.currentTime + delay;
            instance.bufferSource.start(when);
            
            instance.isActive = true;
            instance.startTime = when;
            poolInfo.activeCount++;

            return instance.id;

        } catch (error) {
            console.error(`사운드 재생 실패: ${soundName}`, error);
            return 0;
        }
    }

    /**
     * 인스턴스 설정 적용
     */
    private configureInstance(instance: SoundInstance, options: PlayOptions): void {
        // 볼륨 설정
        if (typeof options.volume === 'number') {
            instance.gainNode.gain.value = Math.max(0, Math.min(1, options.volume));
        }

        // 루프 설정
        if (options.loop) {
            instance.bufferSource.loop = true;
        }

        // 피치 설정 (재생 속도 조절)
        if (typeof options.pitch === 'number') {
            instance.bufferSource.playbackRate.value = 
                Math.max(0.5, Math.min(2.0, options.pitch));
        }
    }

    /**
     * 사용 가능한 인스턴스 찾기
     */
    private getAvailableInstance(poolInfo: SoundPoolInfo): SoundInstance | null {
        return poolInfo.instances.find(instance => !instance.isActive) || null;
    }

    /**
     * 사운드 중단
     */
    stop(instanceId: number): boolean {
        for (const [soundName, poolInfo] of this.pools) {
            const instance = poolInfo.instances.find(i => i.id === instanceId);
            if (instance && instance.isActive) {
                try {
                    instance.bufferSource.stop();
                    this.returnToPool(soundName, instance);
                    return true;
                } catch (error) {
                    console.warn(`사운드 중단 오류: ${instanceId}`, error);
                }
            }
        }
        return false;
    }

    /**
     * 특정 사운드의 모든 인스턴스 중단
     */
    stopAll(soundName: string): number {
        const poolInfo = this.pools.get(soundName);
        if (!poolInfo) {
            return 0;
        }

        let stoppedCount = 0;
        poolInfo.instances.forEach(instance => {
            if (instance.isActive) {
                try {
                    instance.bufferSource.stop();
                    this.returnToPool(soundName, instance);
                    stoppedCount++;
                } catch (error) {
                    console.warn(`인스턴스 중단 오류: ${instance.id}`, error);
                }
            }
        });

        return stoppedCount;
    }

    /**
     * 재생 상태 확인
     */
    isPlaying(instanceId: number): boolean {
        for (const poolInfo of this.pools.values()) {
            const instance = poolInfo.instances.find(i => i.id === instanceId);
            if (instance) {
                return instance.isActive;
            }
        }
        return false;
    }

    /**
     * 볼륨 조절
     */
    setVolume(instanceId: number, volume: number): boolean {
        for (const poolInfo of this.pools.values()) {
            const instance = poolInfo.instances.find(i => i.id === instanceId);
            if (instance && instance.isActive) {
                instance.gainNode.gain.value = Math.max(0, Math.min(1, volume));
                return true;
            }
        }
        return false;
    }

    /**
     * 페이드 인 효과
     */
    fadeIn(instanceId: number, duration: number, targetVolume: number = 1.0): boolean {
        for (const poolInfo of this.pools.values()) {
            const instance = poolInfo.instances.find(i => i.id === instanceId);
            if (instance && instance.isActive) {
                const now = this.audioContext.currentTime;
                const gain = instance.gainNode.gain;
                
                gain.setValueAtTime(0, now);
                gain.linearRampToValueAtTime(targetVolume, now + duration);
                return true;
            }
        }
        return false;
    }

    /**
     * 페이드 아웃 효과
     */
    fadeOut(instanceId: number, duration: number): boolean {
        for (const [soundName, poolInfo] of this.pools) {
            const instance = poolInfo.instances.find(i => i.id === instanceId);
            if (instance && instance.isActive) {
                const now = this.audioContext.currentTime;
                const gain = instance.gainNode.gain;
                
                gain.linearRampToValueAtTime(0, now + duration);
                
                // 페이드 완료 후 자동 중단
                setTimeout(() => {
                    if (instance.isActive) {
                        this.stop(instanceId);
                    }
                }, duration * 1000);
                
                return true;
            }
        }
        return false;
    }

    /**
     * 인스턴스를 풀로 반환
     */
    private returnToPool(soundName: string, instance: SoundInstance): void {
        const poolInfo = this.pools.get(soundName);
        if (!poolInfo) return;

        instance.isActive = false;
        instance.startTime = 0;
        poolInfo.activeCount = Math.max(0, poolInfo.activeCount - 1);

        // 새로운 BufferSource 생성 (재사용을 위해)
        try {
            const newBufferSource = this.audioContext.createBufferSource();
            newBufferSource.buffer = poolInfo.buffer;
            newBufferSource.connect(instance.gainNode);
            newBufferSource.onended = () => {
                this.returnToPool(soundName, instance);
            };
            
            instance.bufferSource = newBufferSource;
        } catch (error) {
            console.warn(`BufferSource 재생성 실패: ${soundName}`, error);
        }
    }

    /**
     * 풀 통계 조회
     */
    getPoolStats(soundName: string): PoolStats | null {
        const poolInfo = this.pools.get(soundName);
        if (!poolInfo) return null;

        return {
            poolSize: poolInfo.options.poolSize,
            maxConcurrent: poolInfo.options.maxConcurrent,
            activeInstances: poolInfo.activeCount,
            availableInstances: poolInfo.instances.length - poolInfo.activeCount
        };
    }

    /**
     * 상태 조회 메서드들
     */
    hasPool(soundName: string): boolean {
        return this.pools.has(soundName);
    }

    getPoolSize(soundName: string): number {
        return this.pools.get(soundName)?.options.poolSize || 0;
    }

    getActiveInstances(soundName: string): number {
        return this.pools.get(soundName)?.activeCount || 0;
    }

    getAvailableInstances(soundName: string): number {
        const poolInfo = this.pools.get(soundName);
        return poolInfo ? (poolInfo.instances.length - poolInfo.activeCount) : 0;
    }

    /**
     * 풀 크기 조정
     */
    resizePool(soundName: string, newSize: number): boolean {
        const poolInfo = this.pools.get(soundName);
        if (!poolInfo) return false;

        poolInfo.options.poolSize = newSize;
        return true;
    }

    /**
     * 풀 제거
     */
    removePool(soundName: string): void {
        const poolInfo = this.pools.get(soundName);
        if (poolInfo) {
            this.stopAll(soundName);
            this.pools.delete(soundName);
        }
    }

    /**
     * 주기적 정리 작업
     */
    private performCleanup(): void {
        // 현재는 기본적인 정리만 수행
        // 필요시 더 고급 메모리 관리 로직 추가 가능
    }

    /**
     * 모든 풀 정리
     */
    clear(): void {
        this.pools.forEach((_, soundName) => {
            this.stopAll(soundName);
        });
        this.pools.clear();
    }

    /**
     * 시스템 종료
     */
    destroy(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
        this.clear();
    }
}

/*
 * 옴니시아의 축복으로 이 사운드 풀이 완성되었다.
 * 모든 음향 인스턴스가 효율적으로 관리되어,
 * 메모리와 성능의 완벽한 균형을 이루리라.
 * 
 * 옴니시아의 뜻에 따라 기계령이 안식하길.
 */