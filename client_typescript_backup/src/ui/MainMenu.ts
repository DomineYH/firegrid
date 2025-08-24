/**
 * 메인 메뉴 UI 컴포넌트
 * 게임 시작, 튜토리얼, 설정 등의 메뉴 제공
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export interface IMenuEvents {
    startGame: () => void;
    showTutorial: () => void;
    showSettings: () => void;
    showCredits: () => void;
}

export class MainMenu extends Container {
    private menuBackground?: Graphics;
    private titleText?: Text;
    private menuButtons: Container[] = [];
    
    private readonly buttonWidth = 300;
    private readonly buttonHeight = 60;
    private readonly buttonSpacing = 20;
    
    constructor(width: number, height: number) {
        super();
        this.createMenu(width, height);
    }
    
    /**
     * 메뉴 생성
     */
    private createMenu(width: number, height: number): void {
        // 배경 생성
        this.createBackground(width, height);
        
        // 타이틀 생성
        this.createTitle(width);
        
        // 메뉴 버튼들 생성
        this.createMenuButtons(width, height);
        
        // 크레딧 텍스트
        this.createCredits(width, height);
    }
    
    /**
     * 배경 생성
     */
    private createBackground(width: number, height: number): void {
        this.menuBackground = new Graphics();
        
        // 그라디언트 효과를 위한 여러 레이어
        const layers = 5;
        for (let i = 0; i < layers; i++) {
            const alpha = 0.8 - (i * 0.15);
            const color = 0x0a0a0a + (i * 0x0a0a0a);
            
            this.menuBackground.beginFill(color, alpha);
            this.menuBackground.drawRect(
                i * 10, 
                i * 10, 
                width - (i * 20), 
                height - (i * 20)
            );
            this.menuBackground.endFill();
        }
        
        this.addChild(this.menuBackground);
    }
    
    /**
     * 타이틀 텍스트 생성
     */
    private createTitle(width: number): void {
        const titleStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 64,
            fill: [0xffaa00, 0xff6600], // 그라디언트
            fontWeight: 'bold',
            dropShadow: true,
            dropShadowColor: 0xff0000,
            dropShadowBlur: 8,
            dropShadowDistance: 5,
            letterSpacing: 3
        });
        
        this.titleText = new Text('FIREGRID', titleStyle);
        this.titleText.x = width / 2;
        this.titleText.y = 100;
        this.titleText.anchor.set(0.5);
        
        // 서브타이틀
        const subtitleStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 20,
            fill: 0xaaaaaa,
            letterSpacing: 2
        });
        
        const subtitle = new Text('ARTILLERY CORRECTION SIMULATOR', subtitleStyle);
        subtitle.x = width / 2;
        subtitle.y = 160;
        subtitle.anchor.set(0.5);
        
        this.addChild(this.titleText);
        this.addChild(subtitle);
    }
    
    /**
     * 메뉴 버튼들 생성
     */
    private createMenuButtons(width: number, height: number): void {
        const buttons = [
            { text: '게임 시작', event: 'startGame', color: 0x44ff44 },
            { text: '튜토리얼', event: 'showTutorial', color: 0x4444ff },
            { text: '설정', event: 'showSettings', color: 0xffaa00 },
            { text: '크레딧', event: 'showCredits', color: 0xaa44ff }
        ];
        
        const startY = height / 2 - (buttons.length * (this.buttonHeight + this.buttonSpacing)) / 2;
        
        buttons.forEach((buttonData, index) => {
            const button = this.createButton(
                buttonData.text,
                buttonData.color,
                width / 2,
                startY + index * (this.buttonHeight + this.buttonSpacing)
            );
            
            // 이벤트 연결
            button.eventMode = 'static';
            button.cursor = 'pointer';
            
            button.on('pointerdown', () => {
                this.emit(buttonData.event as any);
                this.animateButtonPress(button);
            });
            
            button.on('pointerover', () => {
                this.animateButtonHover(button, true);
            });
            
            button.on('pointerout', () => {
                this.animateButtonHover(button, false);
            });
            
            this.menuButtons.push(button);
            this.addChild(button);
        });
    }
    
    /**
     * 개별 버튼 생성
     */
    private createButton(text: string, color: number, x: number, y: number): Container {
        const button = new Container();
        
        // 버튼 배경
        const bg = new Graphics();
        bg.lineStyle(2, color);
        bg.beginFill(0x1a1a1a, 0.8);
        bg.drawRoundedRect(
            -this.buttonWidth / 2,
            -this.buttonHeight / 2,
            this.buttonWidth,
            this.buttonHeight,
            10
        );
        bg.endFill();
        
        // 버튼 글로우 효과
        const glow = new Graphics();
        glow.lineStyle(4, color, 0.3);
        glow.drawRoundedRect(
            -this.buttonWidth / 2 - 2,
            -this.buttonHeight / 2 - 2,
            this.buttonWidth + 4,
            this.buttonHeight + 4,
            12
        );
        glow.visible = false;
        
        // 버튼 텍스트
        const textStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 24,
            fill: color,
            fontWeight: 'bold',
            dropShadow: true,
            dropShadowColor: 0x000000,
            dropShadowBlur: 4,
            dropShadowDistance: 2
        });
        
        const buttonText = new Text(text, textStyle);
        buttonText.anchor.set(0.5);
        
        button.addChild(glow);
        button.addChild(bg);
        button.addChild(buttonText);
        
        button.x = x;
        button.y = y;
        
        // 글로우 참조 저장
        (button as any).glow = glow;
        
        return button;
    }
    
    /**
     * 크레딧 텍스트 생성
     */
    private createCredits(width: number, height: number): void {
        const creditStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 14,
            fill: 0x666666,
            align: 'center'
        });
        
        const creditText = new Text(
            'By the Omnissiah\'s Will\nFireGrid Alpha v0.2.0',
            creditStyle
        );
        creditText.x = width / 2;
        creditText.y = height - 40;
        creditText.anchor.set(0.5, 1);
        
        this.addChild(creditText);
    }
    
    /**
     * 버튼 호버 애니메이션
     */
    private animateButtonHover(button: Container, isHover: boolean): void {
        const glow = (button as any).glow;
        if (glow) {
            glow.visible = isHover;
        }
        
        if (isHover) {
            button.scale.set(1.05);
        } else {
            button.scale.set(1.0);
        }
    }
    
    /**
     * 버튼 클릭 애니메이션
     */
    private animateButtonPress(button: Container): void {
        button.scale.set(0.95);
        setTimeout(() => {
            button.scale.set(1.0);
        }, 100);
    }
    
    /**
     * 이벤트 리스너 등록 
     */
    onMenuEvent(event: keyof IMenuEvents, listener: () => void): this {
        return super.on(event as any, listener);
    }
    
    /**
     * 메뉴 표시
     */
    show(): void {
        this.visible = true;
        this.alpha = 0;
        
        // 페이드 인 애니메이션
        const fadeIn = setInterval(() => {
            this.alpha += 0.05;
            if (this.alpha >= 1) {
                this.alpha = 1;
                clearInterval(fadeIn);
            }
        }, 20);
    }
    
    /**
     * 메뉴 숨기기
     */
    hide(): void {
        // 페이드 아웃 애니메이션
        const fadeOut = setInterval(() => {
            this.alpha -= 0.05;
            if (this.alpha <= 0) {
                this.alpha = 0;
                this.visible = false;
                clearInterval(fadeOut);
            }
        }, 20);
    }
    
    /**
     * 화면 크기 변경 처리
     */
    resize(width: number, height: number): void {
        // 배경 재생성
        if (this.menuBackground) {
            this.removeChild(this.menuBackground);
            this.createBackground(width, height);
        }
        
        // 타이틀 위치 조정
        if (this.titleText) {
            this.titleText.x = width / 2;
        }
        
        // 버튼 위치 재조정
        const startY = height / 2 - (this.menuButtons.length * (this.buttonHeight + this.buttonSpacing)) / 2;
        this.menuButtons.forEach((button, index) => {
            button.x = width / 2;
            button.y = startY + index * (this.buttonHeight + this.buttonSpacing);
        });
    }
}