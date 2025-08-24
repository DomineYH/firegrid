/**
 * 게임 페이즈 관리자
 * 게임의 다양한 상태 간 전환을 처리
 */

import { Renderer } from '@/renderer/Renderer';
import { GameState } from '@/game/GameState';
import { SessionManager } from '@/game/SessionManager';

export enum GamePhase {
    LOADING = 'loading',
    MENU = 'menu', 
    TUTORIAL = 'tutorial',
    PLAYING = 'playing',
    PAUSED = 'paused',
    GAME_OVER = 'game_over'
}

export class GamePhaseManager {
    private currentPhase: GamePhase = GamePhase.LOADING;
    
    private renderer?: Renderer;
    private gameState?: GameState;
    private sessionManager?: SessionManager;

    constructor(
        renderer?: Renderer,
        gameState?: GameState,
        sessionManager?: SessionManager
    ) {
        this.renderer = renderer;
        this.gameState = gameState;
        this.sessionManager = sessionManager;
    }

    /**
     * 시스템 연결
     */
    setSystems(
        renderer?: Renderer,
        gameState?: GameState,
        sessionManager?: SessionManager
    ): void {
        this.renderer = renderer;
        this.gameState = gameState;
        this.sessionManager = sessionManager;
    }

    /**
     * 현재 페이즈 반환
     */
    get phase(): GamePhase {
        return this.currentPhase;
    }

    /**
     * 게임 페이즈 변경
     */
    async setPhase(newPhase: GamePhase): Promise<void> {
        if (this.currentPhase === newPhase) return;

        console.log(`🔄 게임 페이즈 변경: ${this.currentPhase} → ${newPhase}`);
        
        const oldPhase = this.currentPhase;
        this.currentPhase = newPhase;

        // 페이즈 전환 처리
        await this.handlePhaseTransition(oldPhase, newPhase);
    }

    /**
     * 페이즈 전환 처리
     */
    private async handlePhaseTransition(from: GamePhase, to: GamePhase): Promise<void> {
        // 이전 페이즈 정리
        await this.exitPhase(from);

        // 새 페이즈 진입
        await this.enterPhase(to);
    }

    /**
     * 페이즈 진입 처리
     */
    private async enterPhase(phase: GamePhase): Promise<void> {
        switch (phase) {
            case GamePhase.MENU:
                await this.enterMainMenu();
                break;
            
            case GamePhase.TUTORIAL:
                await this.enterTutorial();
                break;
                
            case GamePhase.PLAYING:
                await this.enterGameplay();
                break;
                
            case GamePhase.PAUSED:
                await this.enterPause();
                break;
                
            case GamePhase.GAME_OVER:
                await this.enterGameOver();
                break;
        }
    }

    /**
     * 페이즈 종료 처리
     */
    private async exitPhase(phase: GamePhase): Promise<void> {
        switch (phase) {
            case GamePhase.PLAYING:
                this.exitGameplay();
                break;
                
            case GamePhase.PAUSED:
                this.exitPause();
                break;
        }
    }

    // 페이즈 진입 메소드들
    private async enterMainMenu(): Promise<void> {
        console.log('📋 메인 메뉴 표시');
        this.renderer?.showMainMenu();
    }

    private async enterTutorial(): Promise<void> {
        console.log('📖 튜토리얼 시작');
        this.renderer?.showTutorial();
    }

    private async enterGameplay(): Promise<void> {
        console.log('🎮 게임플레이 시작');
        
        try {
            // 세션 생성
            const session = await this.sessionManager?.createSession();
            if (session && this.gameState) {
                this.gameState.setGameState(session.gameState);
                
                // 첫 웨이브 생성
                const waveResponse = await this.sessionManager?.generateWave();
                if (waveResponse) {
                    console.log(`🌊 웨이브 ${waveResponse.wave.waveNumber} 생성: ${waveResponse.targets.length}개 타겟`);
                    this.gameState.setGameState({
                        ...session.gameState,
                        currentWave: waveResponse.wave.waveNumber,
                        targets: waveResponse.targets,
                        isGameActive: true
                    });
                }
                
                this.renderer?.showGameplay();
            } else {
                throw new Error('세션 생성 실패');
            }
        } catch (error) {
            console.error('❌ 게임플레이 시작 실패:', error);
            await this.setPhase(GamePhase.MENU);
        }
    }

    private async enterPause(): Promise<void> {
        console.log('⏸️ 게임 일시정지');
        this.renderer?.showPauseMenu();
    }

    private async enterGameOver(): Promise<void> {
        console.log('💀 게임 오버');
        this.renderer?.showGameOver();
    }

    // 페이즈 종료 메소드들
    private exitGameplay(): void {
        console.log('🛑 게임플레이 종료');
        // 게임 데이터 저장, 정리 등
        this.gameState?.pause();
    }

    private exitPause(): void {
        console.log('▶️ 게임 재개');
        this.gameState?.resume();
    }

    /**
     * 키보드 입력 처리
     */
    handleKeyInput(event: KeyboardEvent): boolean {
        switch (event.code) {
            case 'Escape':
                return this.handleEscapeKey();
                
            case 'Space':
                return this.handleSpaceKey();
                
            case 'Enter':
                return this.handleEnterKey();
                
            default:
                return false;
        }
    }

    private handleEscapeKey(): boolean {
        if (this.currentPhase === GamePhase.PLAYING) {
            this.setPhase(GamePhase.PAUSED);
            return true;
        } else if (this.currentPhase === GamePhase.PAUSED) {
            this.setPhase(GamePhase.PLAYING);
            return true;
        }
        return false;
    }

    private handleSpaceKey(): boolean {
        if (this.currentPhase === GamePhase.MENU) {
            this.setPhase(GamePhase.TUTORIAL);
            return true;
        } else if (this.currentPhase === GamePhase.TUTORIAL) {
            this.setPhase(GamePhase.PLAYING);
            return true;
        }
        return false;
    }

    private handleEnterKey(): boolean {
        if (this.currentPhase === GamePhase.GAME_OVER) {
            this.setPhase(GamePhase.MENU);
            return true;
        }
        return false;
    }

    /**
     * 포커스 상태 변경 처리
     */
    handleFocusLost(): void {
        if (this.currentPhase === GamePhase.PLAYING) {
            this.setPhase(GamePhase.PAUSED);
        }
    }

    handleFocusGained(): void {
        // 자동으로 재개하지 않고 사용자 입력을 기다림
        if (this.currentPhase === GamePhase.PAUSED) {
            console.log('👁️ 포커스 복귀 - 계속하려면 ESC 키를 누르세요');
        }
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 GamePhaseManager 정리');
        this.renderer = undefined;
        this.gameState = undefined;
        this.sessionManager = undefined;
    }
}