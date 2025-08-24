/**
 * 조준선(Crosshair) UI 컴포넌트
 * 마우스 위치 추적 및 타겟팅 시각화
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export class Crosshair extends Container {
    private crosshairGraphics?: Graphics;
    private rangeCircle?: Graphics;
    private coordinateText?: Text;
    private targetLockIndicator?: Graphics;
    
    private isLocked: boolean = false;
    private lockTarget: { x: number; y: number } | null = null;
    
    // 조준선 설정
    private readonly crosshairSize = 30;
    private readonly crosshairColor = 0x00ff00;
    private readonly lockedColor = 0xff0000;
    
    constructor() {
        super();
        this.createCrosshair();
        this.createCoordinateDisplay();
    }
    
    /**
     * 조준선 생성
     */
    private createCrosshair(): void {
        this.crosshairGraphics = new Graphics();
        this.drawCrosshair(this.crosshairColor);
        
        // 거리 표시 원
        this.rangeCircle = new Graphics();
        this.rangeCircle.lineStyle(1, this.crosshairColor, 0.3);
        this.rangeCircle.drawCircle(0, 0, 50);
        this.rangeCircle.visible = false;
        
        // 타겟 락 표시기
        this.targetLockIndicator = new Graphics();
        this.targetLockIndicator.visible = false;
        
        this.addChild(this.rangeCircle);
        this.addChild(this.crosshairGraphics);
        this.addChild(this.targetLockIndicator);
    }
    
    /**
     * 조준선 그리기
     */
    private drawCrosshair(color: number): void {
        if (!this.crosshairGraphics) return;
        
        this.crosshairGraphics.clear();
        this.crosshairGraphics.lineStyle(2, color);
        
        // 중앙 원
        this.crosshairGraphics.drawCircle(0, 0, 3);
        
        // 십자선
        // 상
        this.crosshairGraphics.moveTo(0, -this.crosshairSize);
        this.crosshairGraphics.lineTo(0, -10);
        
        // 하
        this.crosshairGraphics.moveTo(0, 10);
        this.crosshairGraphics.lineTo(0, this.crosshairSize);
        
        // 좌
        this.crosshairGraphics.moveTo(-this.crosshairSize, 0);
        this.crosshairGraphics.lineTo(-10, 0);
        
        // 우
        this.crosshairGraphics.moveTo(10, 0);
        this.crosshairGraphics.lineTo(this.crosshairSize, 0);
        
        // 코너 마커
        const cornerSize = 5;
        const cornerOffset = 20;
        
        // 좌상
        this.crosshairGraphics.moveTo(-cornerOffset, -cornerOffset);
        this.crosshairGraphics.lineTo(-cornerOffset + cornerSize, -cornerOffset);
        this.crosshairGraphics.moveTo(-cornerOffset, -cornerOffset);
        this.crosshairGraphics.lineTo(-cornerOffset, -cornerOffset + cornerSize);
        
        // 우상
        this.crosshairGraphics.moveTo(cornerOffset, -cornerOffset);
        this.crosshairGraphics.lineTo(cornerOffset - cornerSize, -cornerOffset);
        this.crosshairGraphics.moveTo(cornerOffset, -cornerOffset);
        this.crosshairGraphics.lineTo(cornerOffset, -cornerOffset + cornerSize);
        
        // 좌하
        this.crosshairGraphics.moveTo(-cornerOffset, cornerOffset);
        this.crosshairGraphics.lineTo(-cornerOffset + cornerSize, cornerOffset);
        this.crosshairGraphics.moveTo(-cornerOffset, cornerOffset);
        this.crosshairGraphics.lineTo(-cornerOffset, cornerOffset - cornerSize);
        
        // 우하
        this.crosshairGraphics.moveTo(cornerOffset, cornerOffset);
        this.crosshairGraphics.lineTo(cornerOffset - cornerSize, cornerOffset);
        this.crosshairGraphics.moveTo(cornerOffset, cornerOffset);
        this.crosshairGraphics.lineTo(cornerOffset, cornerOffset - cornerSize);
    }
    
    /**
     * 좌표 표시 생성
     */
    private createCoordinateDisplay(): void {
        const textStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 12,
            fill: 0x00ff00,
            dropShadow: true,
            dropShadowColor: 0x000000,
            dropShadowBlur: 3,
            dropShadowDistance: 1
        });
        
        this.coordinateText = new Text('X: 0, Y: 0', textStyle);
        this.coordinateText.x = 40;
        this.coordinateText.y = -40;
        
        this.addChild(this.coordinateText);
    }
    
    /**
     * 위치 업데이트
     */
    updatePosition(x: number, y: number): void {
        if (!this.isLocked) {
            this.x = x;
            this.y = y;
            
            // 좌표 텍스트 업데이트
            if (this.coordinateText) {
                this.coordinateText.text = `X: ${Math.round(x)}, Y: ${Math.round(y)}`;
            }
        } else if (this.lockTarget) {
            // 락 상태에서는 타겟 위치로 이동
            this.x = this.lockTarget.x;
            this.y = this.lockTarget.y;
        }
    }
    
    /**
     * 타겟 락 설정
     */
    setTargetLock(target: { x: number; y: number } | null): void {
        this.lockTarget = target;
        this.isLocked = target !== null;
        
        if (this.isLocked && target) {
            // 락 색상으로 변경
            this.drawCrosshair(this.lockedColor);
            
            // 락 인디케이터 표시
            if (this.targetLockIndicator) {
                this.targetLockIndicator.visible = true;
                this.targetLockIndicator.clear();
                this.targetLockIndicator.lineStyle(2, this.lockedColor);
                
                // 회전하는 사각형
                for (let i = 0; i < 4; i++) {
                    const angle = (i * Math.PI) / 2;
                    const x1 = Math.cos(angle) * 40;
                    const y1 = Math.sin(angle) * 40;
                    const x2 = Math.cos(angle + Math.PI / 8) * 35;
                    const y2 = Math.sin(angle + Math.PI / 8) * 35;
                    
                    this.targetLockIndicator.moveTo(x1, y1);
                    this.targetLockIndicator.lineTo(x2, y2);
                }
            }
            
            // 락 애니메이션
            this.animateLock();
        } else {
            // 일반 색상으로 복귀
            this.drawCrosshair(this.crosshairColor);
            
            if (this.targetLockIndicator) {
                this.targetLockIndicator.visible = false;
            }
        }
    }
    
    /**
     * 락 애니메이션
     */
    private animateLock(): void {
        if (!this.targetLockIndicator || !this.isLocked) return;
        
        let rotation = 0;
        const rotateInterval = setInterval(() => {
            if (!this.isLocked || !this.targetLockIndicator) {
                clearInterval(rotateInterval);
                return;
            }
            
            rotation += 0.02;
            this.targetLockIndicator.rotation = rotation;
        }, 16);
    }
    
    /**
     * 거리 표시 설정
     */
    showRange(show: boolean, range?: number): void {
        if (!this.rangeCircle) return;
        
        this.rangeCircle.visible = show;
        
        if (show && range) {
            // 거리에 따른 원 크기 조정
            this.rangeCircle.clear();
            this.rangeCircle.lineStyle(1, this.crosshairColor, 0.3);
            this.rangeCircle.drawCircle(0, 0, range);
            
            // 거리 눈금 표시
            for (let i = 0; i < 8; i++) {
                const angle = (i * Math.PI) / 4;
                const x1 = Math.cos(angle) * range;
                const y1 = Math.sin(angle) * range;
                const x2 = Math.cos(angle) * (range - 5);
                const y2 = Math.sin(angle) * (range - 5);
                
                this.rangeCircle.moveTo(x1, y1);
                this.rangeCircle.lineTo(x2, y2);
            }
        }
    }
    
    /**
     * 발사 애니메이션
     */
    animateFire(): void {
        // 반동 효과
        const originalScale = this.scale.x;
        this.scale.set(1.5);
        
        // 색상 플래시
        this.drawCrosshair(0xffff00);
        
        setTimeout(() => {
            this.scale.set(originalScale);
            this.drawCrosshair(this.isLocked ? this.lockedColor : this.crosshairColor);
        }, 100);
    }
    
    /**
     * 히트 표시
     */
    showHit(isHit: boolean): void {
        const color = isHit ? 0x00ff00 : 0xff0000;
        
        // 히트 마커 생성
        const hitMarker = new Graphics();
        hitMarker.lineStyle(3, color);
        
        if (isHit) {
            // X 표시 (히트)
            hitMarker.moveTo(-10, -10);
            hitMarker.lineTo(10, 10);
            hitMarker.moveTo(10, -10);
            hitMarker.lineTo(-10, 10);
        } else {
            // O 표시 (미스)
            hitMarker.drawCircle(0, 0, 15);
        }
        
        this.addChild(hitMarker);
        
        // 페이드 아웃 애니메이션
        let alpha = 1;
        const fadeInterval = setInterval(() => {
            alpha -= 0.05;
            hitMarker.alpha = alpha;
            
            if (alpha <= 0) {
                this.removeChild(hitMarker);
                clearInterval(fadeInterval);
            }
        }, 50);
    }
    
    /**
     * 가시성 설정
     */
    setVisible(visible: boolean): void {
        this.visible = visible;
    }
}