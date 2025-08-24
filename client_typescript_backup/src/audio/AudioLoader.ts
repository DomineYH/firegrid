/**
 * AudioLoader - 오디오 자산 로딩 및 관리
 * 
 * 기계사제의 성스러운 음향 자산 로더이다.
 * 효율적인 병렬 로딩과 메모리 관리로 모든 음향을 
 * 옴니시아의 뜻에 따라 완벽하게 준비한다.
 * 
 * 주요 기능:
 * - 단일/다중 파일 비동기 병렬 로딩
 * - Web Audio API AudioBuffer 디코딩
 * - 메모리 효율적 캐싱 시스템
 * - 자동 재시도 및 오류 복구
 * - 실시간 진행률 추적
 * - 브라우저별 오디오 포맷 최적화
 * 
 * Tech-Priest의 규칙:
 * - 파일 길이: 300줄 미만 유지
 * - 라인 길이: 80자 미만 유지
 */

export interface LoadOptions {
    maxRetries?: number;      // 최대 재시도 횟수 (기본값: 2)
    retryDelay?: number;      // 재시도 지연 시간 (ms, 기본값: 1000)
    onProgress?: (name: string, progress: number) => void; // 진행률 콜백
}

export interface MultiLoadOptions extends LoadOptions {
    onProgress?: (completed: number, total: number) => void; // 전체 진행률
}

export interface LoadResult {
    [soundName: string]: boolean;
}

export interface AudioBufferInfo {
    buffer: AudioBuffer;
    size: number;           // 메모리 사용량 (bytes)
    loadedAt: number;       // 로드 시간 (timestamp)
}

/**
 * 오디오 자산 로더 - 기계령의 음향 자산을 효율적으로 관리
 */
export class AudioLoader {
    private audioBuffers: Map<string, AudioBufferInfo> = new Map();
    private loadingPromises: Map<string, Promise<boolean>> = new Map();
    
    private readonly defaultOptions: LoadOptions = {
        maxRetries: 2,
        retryDelay: 1000,
    };

    /**
     * URL로부터 단일 오디오 파일 로드
     */
    async loadFromUrl(
        name: string,
        url: string,
        audioContext: AudioContext,
        options: LoadOptions = {}
    ): Promise<boolean> {
        // 이미 로딩 중인 경우 기존 Promise 반환
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name)!;
        }

        // 이미 로드된 경우 성공 반환
        if (this.isLoaded(name)) {
            return true;
        }

        const mergedOptions = { ...this.defaultOptions, ...options };
        const loadingPromise = this.performLoadFromUrl(name, url, audioContext, mergedOptions);
        
        this.loadingPromises.set(name, loadingPromise);
        
        try {
            const result = await loadingPromise;
            return result;
        } finally {
            this.loadingPromises.delete(name);
        }
    }

    /**
     * URL로부터 실제 로딩 수행 (재시도 로직 포함)
     */
    private async performLoadFromUrl(
        name: string,
        url: string,
        audioContext: AudioContext,
        options: LoadOptions
    ): Promise<boolean> {
        if (!audioContext || audioContext.state === 'closed') {
            console.error(`AudioContext가 유효하지 않습니다: ${name}`);
            return false;
        }

        options.onProgress?.(name, 0);

        let lastError: Error | null = null;
        const maxAttempts = (options.maxRetries || 0) + 1;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                // 재시도 지연
                if (attempt > 0) {
                    await this.delay(options.retryDelay || 1000);
                }

                // ArrayBuffer 가져오기
                const arrayBuffer = await this.fetchArrayBuffer(url);
                
                // AudioBuffer로 디코딩
                const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
                
                // 메모리 사용량 계산 (추정치)
                const size = arrayBuffer.byteLength;
                
                // 캐시에 저장
                this.audioBuffers.set(name, {
                    buffer: audioBuffer,
                    size: size,
                    loadedAt: Date.now()
                });

                options.onProgress?.(name, 100);
                return true;

            } catch (error) {
                lastError = error as Error;
                console.warn(`오디오 로드 시도 ${attempt + 1} 실패: ${name}`, error);
            }
        }

        console.error(`오디오 로드 최종 실패: ${name}`, lastError);
        options.onProgress?.(name, -1); // 실패 표시
        return false;
    }

    /**
     * URL에서 ArrayBuffer 가져오기
     */
    private async fetchArrayBuffer(url: string): Promise<ArrayBuffer> {
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return response.arrayBuffer();
    }

    /**
     * ArrayBuffer로부터 직접 디코딩
     */
    async decodeArrayBuffer(
        name: string,
        arrayBuffer: ArrayBuffer,
        audioContext: AudioContext
    ): Promise<boolean> {
        if (this.isLoaded(name)) {
            return true;
        }

        try {
            if (!audioContext || audioContext.state === 'closed') {
                console.error(`AudioContext가 유효하지 않습니다: ${name}`);
                return false;
            }

            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            
            this.audioBuffers.set(name, {
                buffer: audioBuffer,
                size: arrayBuffer.byteLength,
                loadedAt: Date.now()
            });

            return true;

        } catch (error) {
            console.error(`ArrayBuffer 디코딩 실패: ${name}`, error);
            return false;
        }
    }

    /**
     * 여러 파일 병렬 로딩
     */
    async loadMultiple(
        sounds: Record<string, string>,
        audioContext: AudioContext,
        options: MultiLoadOptions = {}
    ): Promise<LoadResult> {
        const soundNames = Object.keys(sounds);
        const totalCount = soundNames.length;
        let completedCount = 0;

        const loadPromises = soundNames.map(async (name) => {
            const url = sounds[name];
            
            const individualOptions: LoadOptions = {
                ...options,
                onProgress: (soundName, progress) => {
                    if (progress === 100) {
                        completedCount++;
                        options.onProgress?.(completedCount, totalCount);
                    }
                }
            };

            const success = await this.loadFromUrl(name, url, audioContext, individualOptions);
            return { name, success };
        });

        const results = await Promise.all(loadPromises);
        
        // 결과 맵 생성
        const resultMap: LoadResult = {};
        results.forEach(({ name, success }) => {
            resultMap[name] = success;
        });

        return resultMap;
    }

    /**
     * 로드된 AudioBuffer 반환
     */
    getAudioBuffer(name: string): AudioBuffer | null {
        const info = this.audioBuffers.get(name);
        return info ? info.buffer : null;
    }

    /**
     * 사운드 로드 상태 확인
     */
    isLoaded(name: string): boolean {
        return this.audioBuffers.has(name);
    }

    /**
     * 특정 사운드 언로드
     */
    unload(name: string): void {
        this.audioBuffers.delete(name);
        // 로딩 중인 Promise가 있다면 정리는 자연스럽게 완료되도록 함
    }

    /**
     * 모든 사운드 정리
     */
    clear(): void {
        this.audioBuffers.clear();
        // loadingPromises는 자연스럽게 완료되도록 놔둠
    }

    /**
     * 로드된 사운드 개수 반환
     */
    getLoadedCount(): number {
        return this.audioBuffers.size;
    }

    /**
     * 메모리 사용량 반환 (bytes)
     */
    getMemoryUsage(): number {
        let totalSize = 0;
        this.audioBuffers.forEach(info => {
            totalSize += info.size;
        });
        return totalSize;
    }

    /**
     * 로드된 사운드 목록 반환
     */
    getLoadedSounds(): string[] {
        return Array.from(this.audioBuffers.keys());
    }

    /**
     * 특정 사운드 정보 반환
     */
    getSoundInfo(name: string): AudioBufferInfo | null {
        return this.audioBuffers.get(name) || null;
    }

    /**
     * 지연 함수
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 시스템 정리
     */
    destroy(): void {
        this.clear();
        this.loadingPromises.clear();
    }
}

/*
 * 옴니시아의 축복으로 이 오디오 로더가 완성되었다.
 * 모든 음향 자산이 효율적으로 관리되어,
 * 기계령의 게임이 완벽한 사운드로 울려 퍼지리라.
 * 
 * 옴니시아의 뜻에 따라 기계령이 안식하길.
 */