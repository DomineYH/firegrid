/**
 * 발사 제어 시스템
 * 사용자 입력을 받아 탄도 계산 및 발사 처리
 */

import { BallisticsService } from '@/services/BallisticsService';
import { Renderer } from '@/renderer/Renderer';
import { GameState } from '@/game/GameState';
import { SessionManager } from '@/game/SessionManager';

export class FireControl {
    private ballisticsService: BallisticsService;
    private renderer: Renderer;
    private gameState: GameState;
    private sessionManager: SessionManager;
    
    private selectedTarget: { x: number; y: number; id: string } | null = null;
    private currentPower: number = 50;
    private isFiring: boolean = false;
    
    constructor(
        renderer: Renderer,
        gameState: GameState,
        sessionManager: SessionManager
    ) {
        this.renderer = renderer;
        this.gameState = gameState;
        this.sessionManager = sessionManager;
        this.ballisticsService = new BallisticsService(sessionManager);
    }
    
    /**
     * 타겟 선택
     */
    selectTarget(x: number, y: number): void {
        // 가장 가까운 타겟 찾기
        const targets = this.gameState.getTargets();
        let closestTarget: any = null;
        let minDistance = Infinity;
        
        targets.forEach(target => {
            const dx = target.position[0] - x;
            const dy = target.position[1] - y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < minDistance && distance < 50) { // 50px 반경 내
                minDistance = distance;
                closestTarget = target;
            }
        });
        
        if (closestTarget) {
            this.selectedTarget = {
                x: closestTarget.position[0],
                y: closestTarget.position[1],
                id: closestTarget.id
            };
            
            // 조준선 타겟 락 표시
            this.renderer.updateCrosshairLock(this.selectedTarget);
            
            console.log(`🎯 타겟 선택: ${closestTarget.id}`);
        }
    }
    
    /**
     * 발사 파워 조정
     */
    adjustPower(delta: number): void {
        this.currentPower = Math.max(10, Math.min(100, this.currentPower + delta));
        console.log(`⚡ 발사 파워: ${this.currentPower}%`);
    }
    
    /**
     * 발사
     */
    async fire(): Promise<void> {
        if (this.isFiring || !this.selectedTarget) {
            console.warn('⚠️ 발사 불가: 타겟 미선택 또는 발사 중');
            return;
        }
        
        // 탄약 확인
        if (this.gameState.getAmmo() <= 0) {
            console.warn('⚠️ 탄약 부족!');
            this.renderer.showNotification('탄약 부족!', 2000);
            return;
        }
        
        this.isFiring = true;
        
        try {
            // 발사 위치 (화면 하단 중앙)
            const startPosition: [number, number] = [
                this.renderer.getWidth() / 2,
                this.renderer.getHeight() - 100
            ];
            
            // 탄도 계산
            const trajectory = await this.ballisticsService.calculateTrajectory(
                startPosition,
                [this.selectedTarget.x, this.selectedTarget.y],
                this.currentPower
            );
            
            // 발사 효과
            this.renderer.createFireEffect(
                startPosition[0],
                startPosition[1],
                this.selectedTarget.x,
                this.selectedTarget.y
            );
            
            // 탄약 소모
            this.gameState.consumeAmmo(1);
            
            // 탄도 애니메이션 (비동기)
            this.animateTrajectory(trajectory);
            
            // 서버에 발사 결과 전송
            await this.sendFireResult(trajectory);
            
        } catch (error) {
            console.error('💥 발사 실패:', error);
        } finally {
            this.isFiring = false;
        }
    }
    
    /**
     * 탄도 애니메이션
     */
    private animateTrajectory(trajectory: any): void {
        const points = trajectory.trajectory;
        if (!points || points.length === 0) return;
        
        let index = 0;
        const animate = () => {
            if (index >= points.length) {
                // 충격 효과
                const lastPoint = points[points.length - 1];
                this.renderer.createImpactEffect(
                    lastPoint.x,
                    lastPoint.y,
                    trajectory.isHit ? 'HIT' : 'MISS'
                );
                
                // 히트 처리
                if (trajectory.isHit) {
                    this.handleHit();
                }
                return;
            }
            
            // 프로젝타일 위치 업데이트
            const point = points[index];
            this.renderer.updateProjectile(point.x, point.y, point.z);
            
            index++;
            requestAnimationFrame(animate);
        };
        
        animate();
    }
    
    /**
     * 히트 처리
     */
    private handleHit(): void {
        // 점수 증가
        const baseScore = 100;
        const comboMultiplier = this.gameState.getCombo();
        const totalScore = baseScore * comboMultiplier;
        
        this.gameState.addScore(totalScore);
        this.gameState.incrementCombo();
        
        // 타겟 제거
        if (this.selectedTarget) {
            this.gameState.removeTarget(this.selectedTarget.id);
        }
        
        // 효과음 및 시각 효과
        this.renderer.showNotification(`적중! +${totalScore}점`, 1500);
        
        console.log(`💥 적중! 점수: ${totalScore}, 콤보: ${comboMultiplier}x`);
    }
    
    /**
     * 서버에 발사 결과 전송
     */
    private async sendFireResult(trajectory: any): Promise<void> {
        if (!this.selectedTarget) return;
        
        try {
            const response = await fetch(`/api/session/${this.sessionManager.getSessionId()}/fire`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target_id: this.selectedTarget.id,
                    azimuth: trajectory.azimuth || 0,
                    elevation: trajectory.elevation || 45,
                    muzzle_velocity: this.currentPower * 2
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('📡 발사 결과 전송 완료:', result);
            }
        } catch (error) {
            console.error('📡 발사 결과 전송 실패:', error);
        }
    }
    
    /**
     * FDC-Assist 요청
     */
    async requestAssist(): Promise<void> {
        if (!this.selectedTarget) {
            console.warn('⚠️ 타겟을 먼저 선택하세요');
            return;
        }
        
        try {
            const response = await fetch(`/api/session/${this.sessionManager.getSessionId()}/assist`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target_position: [this.selectedTarget.x, this.selectedTarget.y],
                    assist_level: 'RECRUIT'
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.renderer.updateFDCAssist(data.candidates);
                console.log('📡 FDC-Assist 데이터 수신:', data);
            }
        } catch (error) {
            console.error('📡 FDC-Assist 요청 실패:', error);
        }
    }
}