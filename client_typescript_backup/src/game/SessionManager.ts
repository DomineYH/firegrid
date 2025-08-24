/**
 * 세션 관리자
 * 서버 통신, API 호출, 세션 상태 관리
 */

import { ConfigManager } from '@/core/ConfigManager';
import { SessionMock } from '@/game/SessionMock';
import { 
    ISessionCreateResponse, 
    IWaveGenerateResponse, 
    IAssistResponse, 
    IFireResponse,
    IGameState,
    AssistLevel
} from '@/core/types';

export class SessionManager {
    private config: ConfigManager;
    private currentSessionId?: string;
    private baseUrl: string;
    private timeout: number;
    private retryAttempts: number;

    constructor() {
        this.config = ConfigManager.getInstance();
        
        const networkConfig = this.config.get('network');
        this.baseUrl = networkConfig.apiBaseUrl;
        this.timeout = networkConfig.timeout;
        this.retryAttempts = networkConfig.retryAttempts;

        console.log('🌐 SessionManager 초기화');
        console.log(`📡 API 기준 URL: ${this.baseUrl}`);
    }

    /**
     * 새 게임 세션 생성
     */
    async createSession(): Promise<ISessionCreateResponse> {
        console.log('🎮 새 게임 세션 생성 중...');

        try {
            const response = await this.makeRequest<ISessionCreateResponse>(
                'POST', 
                '/session/create'
            );
            if (!response || !response.sessionId || !response.gameState) {
                console.warn('⚠️ 세션 응답이 유효하지 않음. 모의 세션으로 폴백.');
                const mock = SessionMock.createSession();
                this.currentSessionId = mock.sessionId;
                console.log(`✅ 세션 생성(모의): ${this.currentSessionId}`);
                return mock;
            }

            this.currentSessionId = response.sessionId;
            console.log(`✅ 세션 생성 완료: ${this.currentSessionId}`);
            return response;
        } catch (error) {
            console.error('❌ 세션 생성 실패:', error);
            // 개발 환경에서는 모의 세션으로 폴백
            if (typeof __DEV__ !== 'undefined' && __DEV__) {
                const mock = SessionMock.createSession();
                this.currentSessionId = mock.sessionId;
                console.log(`✅ 세션 생성(모의, 오류 폴백): ${this.currentSessionId}`);
                return mock;
            }
            throw error;
        }
    }

    /**
     * 현재 세션 상태 조회
     */
    async getSessionState(): Promise<IGameState> {
        if (!this.currentSessionId) {
            throw new Error('활성 세션이 없습니다');
        }

        console.log(`🔍 세션 상태 조회: ${this.currentSessionId}`);

        try {
            const response = await this.makeRequest<{ gameState: IGameState }>(
                'GET',
                `/session/${this.currentSessionId}`
            );

            return response.gameState;
        } catch (error) {
            console.error('❌ 세션 상태 조회 실패:', error);
            throw error;
        }
    }

    /**
     * 웨이브 생성 요청
     */
    async generateWave(): Promise<IWaveGenerateResponse> {
        if (!this.currentSessionId) {
            console.warn('⚠️ 활성 세션 없음. 웨이브 생성 전에 모의 세션으로 폴백.');
            if (typeof __DEV__ !== 'undefined' && __DEV__) {
                const mockSession = SessionMock.createSession();
                this.currentSessionId = mockSession.sessionId;
            } else {
                throw new Error('활성 세션이 없습니다');
            }
        }

        console.log(`🌊 웨이브 생성 요청: ${this.currentSessionId}`);

        try {
            const response = await this.makeRequest<IWaveGenerateResponse>(
                'POST',
                `/session/${this.currentSessionId}/wave/generate`
            );
            if (!response || !response.wave || !Array.isArray(response.targets)) {
                console.warn('⚠️ 웨이브 응답이 유효하지 않음. 모의 웨이브로 폴백.');
                const mockWave = SessionMock.generateWave(this.currentSessionId!);
                console.log(`✅ 웨이브 생성(모의): ${mockWave.targets.length}개 타겟`);
                return mockWave;
            }
            console.log(`✅ 웨이브 생성 완료: ${response.targets.length}개 타겟`);
            return response;
        } catch (error) {
            console.error('❌ 웨이브 생성 실패:', error);
            if (typeof __DEV__ !== 'undefined' && __DEV__) {
                const mockWave = SessionMock.generateWave(this.currentSessionId!);
                console.log(`✅ 웨이브 생성(모의, 오류 폴백): ${mockWave.targets.length}개 타겟`);
                return mockWave;
            }
            throw error;
        }
    }

    /**
     * FDC-Assist 후보 요청
     */
    async getAssistCandidates(
        targetPosition: [number, number],
        assistLevel: AssistLevel = AssistLevel.NOVICE
    ): Promise<IAssistResponse> {
        if (!this.currentSessionId) {
            throw new Error('활성 세션이 없습니다');
        }

        console.log(`🎯 FDC-Assist 후보 요청: ${assistLevel}`);

        try {
            const response = await this.makeRequest<IAssistResponse>(
                'POST',
                `/session/${this.currentSessionId}/assist`,
                {
                    targetPosition,
                    assistLevel
                }
            );

            console.log(`✅ Assist 후보 ${response.candidates.length}개 수신`);
            return response;
        } catch (error) {
            console.error('❌ FDC-Assist 요청 실패:', error);
            throw error;
        }
    }

    /**
     * 사격 요청
     */
    async fire(
        targetPosition: [number, number],
        azimuthDeg: number,
        elevationDeg: number
    ): Promise<IFireResponse> {
        if (!this.currentSessionId) {
            throw new Error('활성 세션이 없습니다');
        }

        console.log(`🔥 사격 요청: (${targetPosition[0]}, ${targetPosition[1]})`);

        try {
            const response = await this.makeRequest<IFireResponse>(
                'POST',
                `/session/${this.currentSessionId}/fire`,
                {
                    targetPosition,
                    azimuthDeg,
                    elevationDeg
                }
            );

            console.log(`✅ 사격 완료: ${response.projectile.id}`);
            if (response.hitResult) {
                console.log(`🎯 명중: ${response.hitResult.hitType}`);
            }
            
            return response;
        } catch (error) {
            console.error('❌ 사격 요청 실패:', error);
            throw error;
        }
    }

    /**
     * HTTP 요청 실행
     */
    private async makeRequest<T>(
        method: 'GET' | 'POST' | 'PUT' | 'DELETE',
        endpoint: string,
        body?: any,
        attempt = 1
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        
        const options: RequestInit = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
            signal: AbortSignal.timeout(this.timeout)
        };

        if (body && (method === 'POST' || method === 'PUT')) {
            options.body = JSON.stringify(body);
        }

        try {
            console.log(`📡 ${method} ${url} (시도: ${attempt}/${this.retryAttempts + 1})`);
            
            const response = await fetch(url, options);

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const data: T = await response.json();
            return data;

        } catch (error) {
            console.warn(`⚠️ 요청 실패 (${attempt}/${this.retryAttempts + 1}):`, error);

            // 재시도 로직
            if (attempt <= this.retryAttempts) {
                const delay = Math.pow(2, attempt - 1) * 1000; // 지수 백오프
                console.log(`⏳ ${delay}ms 후 재시도...`);
                
                await new Promise(resolve => setTimeout(resolve, delay));
                return this.makeRequest<T>(method, endpoint, body, attempt + 1);
            }

            throw error;
        }
    }

    /**
     * 연결 상태 확인
     */
    async checkConnection(): Promise<boolean> {
        try {
            console.log('🔍 서버 연결 상태 확인 중...');
            
            const response = await this.makeRequest<{ status: string }>(
                'GET',
                '/health'
            );
            
            const isHealthy = response.status === 'healthy';
            console.log(`${isHealthy ? '✅' : '❌'} 서버 상태: ${response.status}`);
            
            return isHealthy;
        } catch (error) {
            console.error('❌ 연결 상태 확인 실패:', error);
            return false;
        }
    }

    /**
     * 세션 종료
     */
    async endSession(): Promise<void> {
        if (!this.currentSessionId) {
            console.log('⚠️ 종료할 세션이 없습니다');
            return;
        }

        console.log(`🛑 세션 종료: ${this.currentSessionId}`);

        try {
            // 세션 정리는 서버에서 자동으로 처리된다고 가정
            // 필요시 DELETE 요청 추가
            
            this.currentSessionId = undefined;
            console.log('✅ 세션 종료 완료');
        } catch (error) {
            console.error('❌ 세션 종료 실패:', error);
            // 로컬 상태는 정리
            this.currentSessionId = undefined;
        }
    }

    /**
     * 현재 세션 ID 반환
     */
    get sessionId(): string | undefined {
        return this.currentSessionId;
    }

    /**
     * 세션 활성 상태 확인
     */
    get hasActiveSession(): boolean {
        return this.currentSessionId !== undefined;
    }
    
    /**
     * 세션 ID 반환
     */
    getSessionId(): string | undefined {
        return this.currentSessionId;
    }
    
    /**
     * 바람 속도 반환 (임시값)
     */
    getWindSpeed(): number {
        return 2.0; // 기본값
    }
    
    /**
     * 바람 방향 반환 (임시값)
     */
    getWindDirection(): number {
        return 90.0; // 동쪽 (기본값)
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 SessionManager 정리');
        
        // 활성 세션이 있으면 종료 시도 (비동기지만 기다리지 않음)
        if (this.currentSessionId) {
            this.endSession().catch(error => {
                console.warn('⚠️ 정리 중 세션 종료 실패:', error);
            });
        }
    }
}