/**
 * HUD (Heads-Up Display) 컴포넌트
 * 게임 상태 정보를 화면에 표시
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { IGameState } from '@/core/types';

export class HUD extends Container {
    private scoreText?: Text;
    private comboText?: Text;
    private waveText?: Text;
    private ammoText?: Text;
    private fpsText?: Text;
    
    private hudBackground?: Graphics;
    private textStyle: TextStyle;
    private comboStyle: TextStyle;
    
    constructor(width: number, height: number) {
        super();
        
        // 기본 텍스트 스타일
        this.textStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 18,
            fill: 0xffffff,
            align: 'left',
            dropShadow: true,
            dropShadowColor: 0x000000,
            dropShadowBlur: 4,
            dropShadowDistance: 2
        });
        
        // 콤보 텍스트 스타일 (더 크고 화려하게)
        this.comboStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 24,
            fill: [0xffaa00, 0xff6600], // 그라디언트
            align: 'center',
            fontWeight: 'bold',
            dropShadow: true,
            dropShadowColor: 0xff0000,
            dropShadowBlur: 6,
            dropShadowDistance: 3
        });
        
        this.createHUD(width, height);
    }
    
    /**
     * HUD 요소들 생성
     */
    private createHUD(width: number, _height: number): void {
        // 반투명 배경 패널 (상단)
        this.hudBackground = new Graphics();
        this.hudBackground.beginFill(0x000000, 0.5);
        this.hudBackground.drawRoundedRect(10, 10, width - 20, 80, 10);
        this.hudBackground.endFill();
        this.addChild(this.hudBackground);
        
        // 점수 표시
        this.scoreText = new Text('점수: 0', this.textStyle);
        this.scoreText.x = 30;
        this.scoreText.y = 25;
        this.addChild(this.scoreText);
        
        // 웨이브 정보
        this.waveText = new Text('웨이브: 1', this.textStyle);
        this.waveText.x = 30;
        this.waveText.y = 55;
        this.addChild(this.waveText);
        
        // 탄약 표시 (우측)
        this.ammoText = new Text('탄약: 100', this.textStyle);
        this.ammoText.x = width - 150;
        this.ammoText.y = 25;
        this.addChild(this.ammoText);
        
        // 콤보 표시 (중앙 상단)
        this.comboText = new Text('', this.comboStyle);
        this.comboText.x = width / 2;
        this.comboText.y = 100;
        this.comboText.anchor.set(0.5, 0);
        this.comboText.visible = false;
        this.addChild(this.comboText);
        
        // FPS 표시 (개발 모드에서만)
        if (__DEV__) {
            this.fpsText = new Text('FPS: 60', this.textStyle);
            this.fpsText.x = width - 150;
            this.fpsText.y = 55;
            this.addChild(this.fpsText);
        }
    }
    
    /**
     * HUD 업데이트
     */
    updateHUD(gameState: IGameState): void {
        if (this.scoreText) {
            this.scoreText.text = `점수: ${gameState.score.toLocaleString()}`;
        }
        
        if (this.waveText) {
            this.waveText.text = `웨이브: ${gameState.currentWave}`;
        }
        
        if (this.ammoText) {
            this.ammoText.text = `탄약: ${gameState.ammunition}`;
            
            // 탄약 부족 시 빨간색으로 표시
            if (gameState.ammunition <= 10) {
                this.ammoText.style.fill = 0xff4444;
            } else if (gameState.ammunition <= 30) {
                this.ammoText.style.fill = 0xffaa00;
            } else {
                this.ammoText.style.fill = 0xffffff;
            }
        }
        
        // 콤보 표시
        if (this.comboText) {
            if (gameState.combo > 1) {
                this.comboText.text = `${gameState.combo}x 콤보!`;
                this.comboText.visible = true;
                
                // 콤보 레벨에 따른 색상 변경
                if (gameState.combo >= 10) {
                    this.comboText.style.fill = [0xff00ff, 0xffff00];
                } else if (gameState.combo >= 5) {
                    this.comboText.style.fill = [0xffaa00, 0xff6600];
                } else {
                    this.comboText.style.fill = [0xffffff, 0xaaaaaa];
                }
                
                // 콤보 애니메이션 (스케일 효과)
                this.comboText.scale.set(1.2);
                setTimeout(() => {
                    if (this.comboText) {
                        this.comboText.scale.set(1.0);
                    }
                }, 100);
            } else {
                this.comboText.visible = false;
            }
        }
    }
    
    /**
     * FPS 업데이트 (개발 모드)
     */
    updateFPS(fps: number): void {
        if (this.fpsText) {
            this.fpsText.text = `FPS: ${fps}`;
            
            // FPS에 따른 색상 변경
            if (fps >= 55) {
                this.fpsText.style.fill = 0x00ff00;
            } else if (fps >= 30) {
                this.fpsText.style.fill = 0xffaa00;
            } else {
                this.fpsText.style.fill = 0xff4444;
            }
        }
    }
    
    /**
     * 알림 메시지 표시
     */
    showNotification(message: string, duration: number = 3000): void {
        const notificationStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 20,
            fill: 0xffff00,
            align: 'center',
            fontWeight: 'bold',
            dropShadow: true,
            dropShadowColor: 0x000000,
            dropShadowBlur: 8,
            dropShadowDistance: 3
        });
        
        const notification = new Text(message, notificationStyle);
        notification.x = this.parent.width / 2;
        notification.y = this.parent.height / 2 - 100;
        notification.anchor.set(0.5);
        
        this.addChild(notification);
        
        // 페이드 아웃 애니메이션
        setTimeout(() => {
            const fadeOut = setInterval(() => {
                notification.alpha -= 0.05;
                if (notification.alpha <= 0) {
                    clearInterval(fadeOut);
                    this.removeChild(notification);
                }
            }, 50);
        }, duration - 1000);
    }
    
    /**
     * 화면 크기 변경 처리
     */
    resize(width: number, _height: number): void {
        // 배경 패널 크기 조정
        if (this.hudBackground) {
            this.hudBackground.clear();
            this.hudBackground.beginFill(0x000000, 0.5);
            this.hudBackground.drawRoundedRect(10, 10, width - 20, 80, 10);
            this.hudBackground.endFill();
        }
        
        // 우측 정렬 요소들 위치 조정
        if (this.ammoText) {
            this.ammoText.x = width - 150;
        }
        
        if (this.fpsText) {
            this.fpsText.x = width - 150;
        }
        
        // 콤보 텍스트 중앙 정렬
        if (this.comboText) {
            this.comboText.x = width / 2;
        }
    }
}