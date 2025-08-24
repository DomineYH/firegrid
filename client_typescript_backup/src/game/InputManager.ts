/**
 * 입력 관리자
 * 마우스, 터치, 키보드 입력 처리
 */

import { EventEmitter } from '@/utils/EventEmitter';
import { ConfigManager } from '@/core/ConfigManager';

export interface InputEvent {
    position: [number, number];
    button?: number;
    timestamp: number;
}

export class InputManager extends EventEmitter {
    private canvas: HTMLCanvasElement;
    private config: ConfigManager;
    
    private isInitialized = false;
    private isDragging = false;
    private lastTouchTime = 0;
    private touchSensitivity = 1.0;
    
    // 이벤트 핸들러 참조 (메모리 누수 방지)
    private boundHandlers = {
        mouseDown: this.onMouseDown.bind(this),
        mouseMove: this.onMouseMove.bind(this),
        mouseUp: this.onMouseUp.bind(this),
        touchStart: this.onTouchStart.bind(this),
        touchMove: this.onTouchMove.bind(this),
        touchEnd: this.onTouchEnd.bind(this),
        contextMenu: this.onContextMenu.bind(this)
    };

    constructor(canvas: HTMLCanvasElement) {
        super();
        this.canvas = canvas;
        this.config = ConfigManager.getInstance();
        
        // 설정에서 터치 감도 읽기
        this.touchSensitivity = this.config.get('ui').touchSensitivity;
    }

    /**
     * 입력 시스템 초기화
     */
    initialize(): void {
        if (this.isInitialized) return;

        console.log('🎮 InputManager 초기화');

        // 마우스 이벤트
        this.canvas.addEventListener('mousedown', this.boundHandlers.mouseDown);
        this.canvas.addEventListener('mousemove', this.boundHandlers.mouseMove);
        this.canvas.addEventListener('mouseup', this.boundHandlers.mouseUp);
        
        // 터치 이벤트 (모바일)
        this.canvas.addEventListener('touchstart', this.boundHandlers.touchStart, { passive: false });
        this.canvas.addEventListener('touchmove', this.boundHandlers.touchMove, { passive: false });
        this.canvas.addEventListener('touchend', this.boundHandlers.touchEnd, { passive: false });
        
        // 컨텍스트 메뉴 방지
        this.canvas.addEventListener('contextmenu', this.boundHandlers.contextMenu);

        this.isInitialized = true;
        console.log('✅ InputManager 초기화 완료');
    }

    /**
     * 마우스 다운 이벤트
     */
    private onMouseDown(event: MouseEvent): void {
        event.preventDefault();
        
        const position = this.getCanvasPosition(event.clientX, event.clientY);

        this.isDragging = true;

        if (event.button === 0) { // 좌클릭
            this.emit('target-select', position);
        } else if (event.button === 2) { // 우클릭
            this.emit('fire-request', position);
        }
    }

    /**
     * 마우스 이동 이벤트
     */
    private onMouseMove(event: MouseEvent): void {
        const position = this.getCanvasPosition(event.clientX, event.clientY);
        
        if (this.isDragging) {
            this.emit('drag-move', position);
        } else {
            this.emit('mouse-move', position);
        }
    }

    /**
     * 마우스 업 이벤트
     */
    private onMouseUp(event: MouseEvent): void {
        event.preventDefault();
        
        const position = this.getCanvasPosition(event.clientX, event.clientY);
        this.isDragging = false;
        
        this.emit('drag-end', position);
    }

    /**
     * 터치 시작 이벤트
     */
    private onTouchStart(event: TouchEvent): void {
        event.preventDefault();
        
        const touch = event.touches[0];
        if (!touch) return;

        const position = this.getCanvasPosition(touch.clientX, touch.clientY);
        const currentTime = performance.now();
        
        // 더블 탭 감지 (300ms 이내)
        if (currentTime - this.lastTouchTime < 300) {
            this.emit('double-tap', position);
        } else {
            this.emit('target-select', position);
        }
        
        this.lastTouchTime = currentTime;
        this.isDragging = true;
    }

    /**
     * 터치 이동 이벤트
     */
    private onTouchMove(event: TouchEvent): void {
        event.preventDefault();
        
        const touch = event.touches[0];
        if (!touch) return;

        const position = this.getCanvasPosition(touch.clientX, touch.clientY);
        
        if (this.isDragging) {
            this.emit('drag-move', position);
        }
    }

    /**
     * 터치 끝 이벤트
     */
    private onTouchEnd(event: TouchEvent): void {
        event.preventDefault();
        
        this.isDragging = false;
        
        // 터치가 끝났을 때의 위치가 있다면
        const touch = event.changedTouches[0];
        if (touch) {
            const position = this.getCanvasPosition(touch.clientX, touch.clientY);
            this.emit('drag-end', position);
            
            // 길게 터치한 경우 우클릭으로 처리
            const touchDuration = performance.now() - this.lastTouchTime;
            if (touchDuration > 500) {
                this.emit('fire-request', position);
            }
        }
    }

    /**
     * 컨텍스트 메뉴 방지
     */
    private onContextMenu(event: Event): void {
        event.preventDefault();
    }

    /**
     * 화면 좌표를 캔버스 좌표로 변환
     */
    private getCanvasPosition(clientX: number, clientY: number): [number, number] {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        
        return [x * this.touchSensitivity, y * this.touchSensitivity];
    }

    /**
     * 터치 감도 설정
     */
    setTouchSensitivity(sensitivity: number): void {
        this.touchSensitivity = Math.max(0.1, Math.min(3.0, sensitivity));
        this.config.update('ui', { touchSensitivity: this.touchSensitivity });
    }

    /**
     * 현재 터치 감도 반환
     */
    getTouchSensitivity(): number {
        return this.touchSensitivity;
    }

    /**
     * 드래그 상태 확인
     */
    get dragging(): boolean {
        return this.isDragging;
    }

    /**
     * 정리
     */
    destroy(): void {
        if (!this.isInitialized) return;

        console.log('🧹 InputManager 정리');

        // 이벤트 리스너 제거
        this.canvas.removeEventListener('mousedown', this.boundHandlers.mouseDown);
        this.canvas.removeEventListener('mousemove', this.boundHandlers.mouseMove);
        this.canvas.removeEventListener('mouseup', this.boundHandlers.mouseUp);
        
        this.canvas.removeEventListener('touchstart', this.boundHandlers.touchStart);
        this.canvas.removeEventListener('touchmove', this.boundHandlers.touchMove);
        this.canvas.removeEventListener('touchend', this.boundHandlers.touchEnd);
        
        this.canvas.removeEventListener('contextmenu', this.boundHandlers.contextMenu);

        // 모든 이벤트 리스너 제거
        this.removeAllListeners();

        this.isInitialized = false;
        console.log('✅ InputManager 정리 완료');
    }
}