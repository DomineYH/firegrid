/**
 * FDC-Assist UI 컴포넌트
 * Fire Direction Center 어시스트 시스템 UI
 * 발사 각도, 거리, 풍향 정보를 시각적으로 표시
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { IAssistCandidate } from '@/core/types';

export class FDCAssist extends Container {
    private assistPanel?: Graphics;
    private candidateContainers: Container[] = [];
    private windIndicator?: Container;
    private rangeIndicator?: Container;
    
    private readonly panelWidth = 400;
    private readonly panelHeight = 200;
    
    // 난이도별 색상
    private readonly difficultyColors = {
        NOVICE: 0x44ff44,   // 초록색
        RECRUIT: 0x44aaff,  // 파란색
        VETERAN: 0xffaa44,  // 주황색
        EXPERT: 0xff4444    // 빨간색
    };
    
    constructor(width: number, _height: number) {
        super();
        this.createAssistPanel(width, _height);
    }
    
    /**
     * 어시스트 패널 생성
     */
    private createAssistPanel(width: number, _height: number): void {
        // 패널 배경
        this.assistPanel = new Graphics();
        this.assistPanel.beginFill(0x000000, 0.7);
        this.assistPanel.lineStyle(2, 0x00ff00);
        this.assistPanel.drawRoundedRect(0, 0, this.panelWidth, this.panelHeight, 10);
        this.assistPanel.endFill();
        
        // 우측 상단에 위치
        this.x = width - this.panelWidth - 20;
        this.y = 110;
        
        this.addChild(this.assistPanel);
        
        // 타이틀
        const titleStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 18,
            fill: 0x00ff00,
            fontWeight: 'bold'
        });
        
        const title = new Text('FDC-ASSIST SYSTEM', titleStyle);
        title.x = 10;
        title.y = 10;
        this.addChild(title);
        
        // 풍향 표시기 생성
        this.createWindIndicator();
        
        // 거리 표시기 생성
        this.createRangeIndicator();
    }
    
    /**
     * 풍향 표시기 생성
     */
    private createWindIndicator(): void {
        this.windIndicator = new Container();
        
        // 나침반 배경
        const compass = new Graphics();
        compass.lineStyle(2, 0x00ff00);
        compass.drawCircle(0, 0, 30);
        
        // 방위 표시
        const dirStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 10,
            fill: 0x00ff00
        });
        
        const directions = [
            { text: 'N', x: 0, y: -35 },
            { text: 'E', x: 35, y: 0 },
            { text: 'S', x: 0, y: 35 },
            { text: 'W', x: -35, y: 0 }
        ];
        
        directions.forEach(dir => {
            const text = new Text(dir.text, dirStyle);
            text.x = dir.x;
            text.y = dir.y;
            text.anchor.set(0.5);
            this.windIndicator!.addChild(text);
        });
        
        // 풍향 화살표
        const arrow = new Graphics();
        arrow.beginFill(0xff0000);
        arrow.moveTo(0, -20);
        arrow.lineTo(-5, -10);
        arrow.lineTo(5, -10);
        arrow.closePath();
        arrow.endFill();
        (this.windIndicator as any).arrow = arrow;
        
        this.windIndicator.addChild(compass);
        this.windIndicator.addChild(arrow);
        
        this.windIndicator.x = 60;
        this.windIndicator.y = 100;
        
        this.addChild(this.windIndicator);
    }
    
    /**
     * 거리 표시기 생성
     */
    private createRangeIndicator(): void {
        this.rangeIndicator = new Container();
        
        // 거리 바
        const rangeBar = new Graphics();
        rangeBar.beginFill(0x00ff00, 0.3);
        rangeBar.drawRect(0, 0, 200, 20);
        rangeBar.endFill();
        
        // 거리 마커
        const marker = new Graphics();
        marker.beginFill(0xffff00);
        marker.drawRect(0, 0, 4, 20);
        marker.endFill();
        (this.rangeIndicator as any).marker = marker;
        
        // 거리 텍스트
        const rangeStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 14,
            fill: 0x00ff00
        });
        
        const rangeText = new Text('거리: 0m', rangeStyle);
        rangeText.y = -20;
        (this.rangeIndicator as any).text = rangeText;
        
        this.rangeIndicator.addChild(rangeBar);
        this.rangeIndicator.addChild(marker);
        this.rangeIndicator.addChild(rangeText);
        
        this.rangeIndicator.x = 150;
        this.rangeIndicator.y = 120;
        
        this.addChild(this.rangeIndicator);
    }
    
    /**
     * 어시스트 후보 표시
     */
    updateCandidates(candidates: IAssistCandidate[]): void {
        // 기존 후보 제거
        this.candidateContainers.forEach(container => {
            this.removeChild(container);
        });
        this.candidateContainers = [];
        
        // 새 후보 생성 (최대 3개)
        const displayCandidates = candidates.slice(0, 3);
        
        displayCandidates.forEach((candidate, index) => {
            const container = this.createCandidateDisplay(candidate, index);
            this.candidateContainers.push(container);
            this.addChild(container);
        });
    }
    
    /**
     * 개별 후보 표시 생성
     */
    private createCandidateDisplay(candidate: IAssistCandidate, index: number): Container {
        const container = new Container();
        
        // 후보 박스
        const box = new Graphics();
        const color = this.difficultyColors[candidate.difficulty as keyof typeof this.difficultyColors] || 0xffffff;
        
        box.lineStyle(1, color, 0.8);
        box.beginFill(color, 0.1);
        box.drawRoundedRect(0, 0, 120, 40, 5);
        box.endFill();
        
        // 정보 텍스트
        const textStyle = new TextStyle({
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 11,
            fill: color
        });
        
        const angleText = new Text(
            `각도: ${(candidate.angle ?? candidate.azimuthDeg).toFixed(1)}°\n` +
            `신뢰도: ${((candidate.confidence ?? 0.5) * 100).toFixed(0)}%`,
            textStyle
        );
        angleText.x = 5;
        angleText.y = 5;
        
        container.addChild(box);
        container.addChild(angleText);
        
        // 위치 설정
        container.x = 10 + (index * 130);
        container.y = 45;
        
        // 호버 효과
        container.eventMode = 'static';
        container.cursor = 'pointer';
        
        container.on('pointerover', () => {
            box.clear();
            box.lineStyle(2, color);
            box.beginFill(color, 0.2);
            box.drawRoundedRect(0, 0, 120, 40, 5);
            box.endFill();
        });
        
        container.on('pointerout', () => {
            box.clear();
            box.lineStyle(1, color, 0.8);
            box.beginFill(color, 0.1);
            box.drawRoundedRect(0, 0, 120, 40, 5);
            box.endFill();
        });
        
        return container;
    }
    
    /**
     * 풍향 업데이트
     */
    updateWind(direction: number, speed: number): void {
        if (!this.windIndicator) return;
        
        const arrow = (this.windIndicator as any).arrow;
        if (arrow) {
            // 풍향에 따른 화살표 회전
            arrow.rotation = (direction * Math.PI) / 180;
            
            // 풍속에 따른 크기 조정
            const scale = 0.5 + (speed / 20) * 0.5; // 0-20m/s를 0.5-1.0 스케일로
            arrow.scale.set(scale);
        }
    }
    
    /**
     * 거리 업데이트
     */
    updateRange(current: number, max: number): void {
        if (!this.rangeIndicator) return;
        
        const marker = (this.rangeIndicator as any).marker;
        const text = (this.rangeIndicator as any).text;
        
        if (marker) {
            // 거리 비율에 따른 마커 위치
            const ratio = Math.min(current / max, 1);
            marker.x = ratio * 196; // 200 - 4 (마커 너비)
        }
        
        if (text) {
            text.text = `거리: ${current.toFixed(0)}m`;
        }
    }
    
    /**
     * 패널 표시/숨기기
     */
    setVisible(visible: boolean): void {
        this.visible = visible;
        
        if (visible) {
            // 페이드 인 애니메이션
            this.alpha = 0;
            const fadeIn = setInterval(() => {
                this.alpha += 0.1;
                if (this.alpha >= 1) {
                    this.alpha = 1;
                    clearInterval(fadeIn);
                }
            }, 20);
        }
    }
    
    /**
     * 화면 크기 변경 처리
     */
    resize(width: number, _height: number): void {
        // 우측 상단 위치 재조정
        this.x = width - this.panelWidth - 20;
    }
}