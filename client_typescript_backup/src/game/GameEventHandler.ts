/**
 * 게임 이벤트 처리자
 * Game.ts에서 분리된 이벤트 핸들링 로직
 */

import { ConfigManager } from '@/core/ConfigManager';

export class GameEventHandler {
    private config: ConfigManager;
    private app: any; // PIXI.Application
    private renderer?: any;

    constructor(pixiApp: any, renderer?: any) {
        this.app = pixiApp;
        this.renderer = renderer;
        this.config = ConfigManager.getInstance();
    }

    /**
     * 이벤트 리스너 설정
     */
    setupEventListeners(
        handleResize: () => void,
        handleFocusLost: () => void,
        handleFocusGained: () => void,
        handleKeyDown: (event: KeyboardEvent) => void
    ): void {
        // 창 크기 변경
        window.addEventListener('resize', handleResize);
        
        // 게임 포커스/블러
        window.addEventListener('blur', handleFocusLost);
        window.addEventListener('focus', handleFocusGained);
        
        // 키보드 입력
        document.addEventListener('keydown', handleKeyDown);
    }

    /**
     * 화면 크기 변경 처리
     */
    handleResize(newWidth: number, newHeight: number): void {
        if (!this.app) return;

        this.app.renderer.resize(newWidth, newHeight);
        this.renderer?.handleResize(newWidth, newHeight);
        
        this.config.update('renderer', { 
            width: newWidth, 
            height: newHeight 
        });
    }

    /**
     * 이벤트 리스너 제거
     */
    removeEventListeners(
        handleResize: () => void,
        handleFocusLost: () => void,
        handleFocusGained: () => void,
        handleKeyDown: (event: KeyboardEvent) => void
    ): void {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('blur', handleFocusLost);
        window.removeEventListener('focus', handleFocusGained);
        document.removeEventListener('keydown', handleKeyDown);
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 GameEventHandler 정리');
        this.renderer = undefined;
    }
}