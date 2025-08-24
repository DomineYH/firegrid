/**
 * 브라우저 호환 EventEmitter 구현
 * Node.js events 모듈의 브라우저 대체제
 */

export type EventListener = (...args: any[]) => void;

export class EventEmitter {
    private events: Map<string, EventListener[]> = new Map();
    private maxListeners = 10;

    /**
     * 이벤트 리스너 등록
     */
    on(event: string, listener: EventListener): this {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }

        const listeners = this.events.get(event)!;
        
        // 최대 리스너 수 검사
        if (listeners.length >= this.maxListeners) {
            console.warn(`EventEmitter: ${event} 이벤트의 리스너가 ${this.maxListeners}개를 초과했습니다.`);
        }

        listeners.push(listener);
        return this;
    }

    /**
     * 일회용 이벤트 리스너 등록
     */
    once(event: string, listener: EventListener): this {
        const onceWrapper = (...args: any[]) => {
            this.off(event, onceWrapper);
            listener(...args);
        };

        return this.on(event, onceWrapper);
    }

    /**
     * 이벤트 리스너 제거
     */
    off(event: string, listener: EventListener): this {
        const listeners = this.events.get(event);
        if (!listeners) return this;

        const index = listeners.indexOf(listener);
        if (index !== -1) {
            listeners.splice(index, 1);
        }

        // 리스너가 모두 제거되면 이벤트 삭제
        if (listeners.length === 0) {
            this.events.delete(event);
        }

        return this;
    }

    /**
     * 특정 이벤트의 모든 리스너 제거
     */
    removeAllListeners(event?: string): this {
        if (event) {
            this.events.delete(event);
        } else {
            this.events.clear();
        }
        return this;
    }

    /**
     * 이벤트 발생
     */
    emit(event: string, ...args: any[]): boolean {
        const listeners = this.events.get(event);
        if (!listeners || listeners.length === 0) {
            return false;
        }

        // 리스너들을 복사해서 실행 중 변경에 안전하게 처리
        const listenersToCall = [...listeners];
        
        for (const listener of listenersToCall) {
            try {
                listener(...args);
            } catch (error) {
                console.error(`EventEmitter: ${event} 이벤트 처리 중 오류:`, error);
            }
        }

        return true;
    }

    /**
     * 특정 이벤트의 리스너 개수 반환
     */
    listenerCount(event: string): number {
        const listeners = this.events.get(event);
        return listeners ? listeners.length : 0;
    }

    /**
     * 등록된 모든 이벤트 이름 반환
     */
    eventNames(): string[] {
        return Array.from(this.events.keys());
    }

    /**
     * 특정 이벤트의 모든 리스너 반환
     */
    listeners(event: string): EventListener[] {
        const listeners = this.events.get(event);
        return listeners ? [...listeners] : [];
    }

    /**
     * 최대 리스너 수 설정
     */
    setMaxListeners(maxListeners: number): this {
        this.maxListeners = Math.max(0, maxListeners);
        return this;
    }

    /**
     * 최대 리스너 수 반환
     */
    getMaxListeners(): number {
        return this.maxListeners;
    }
}