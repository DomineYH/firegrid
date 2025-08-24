/**
 * 게임 상태 관리자
 * 게임 로직, 상태 업데이트, 이벤트 처리
 */

import { EventEmitter } from '@/utils/EventEmitter';
import { IGameState, ITarget, IProjectile, HitType } from '@/core/types';

export class GameState extends EventEmitter {
    private state: IGameState;
    private isPaused = false;
    private lastUpdateTime = 0;

    constructor() {
        super();
        
        // 기본 게임 상태 초기화
        this.state = this.createInitialState();
        console.log('🎯 GameState 초기화');
    }

    /**
     * 초기 게임 상태 생성
     */
    private createInitialState(): IGameState {
        return {
            sessionId: '',
            currentWave: 0,
            score: 0,
            combo: 0,
            ammunition: 100,
            targets: [],
            projectiles: [],
            isGameActive: false,
            gameTime: 0,
            lastUpdateTime: performance.now()
        };
    }

    /**
     * 게임 상태 설정
     */
    setGameState(newState: IGameState): void {
        this.state = { ...newState };
        this.lastUpdateTime = performance.now();
        
        console.log(`🎮 게임 상태 업데이트: Wave ${this.state.currentWave}, Score ${this.state.score}`);
        this.emitStateChange();
    }

    /**
     * 게임 상태 업데이트 (매 프레임)
     */
    update(_deltaTime: number): void {
        if (this.isPaused || !this.state.isGameActive) {
            return;
        }

        const currentTime = performance.now();
        const actualDelta = currentTime - this.lastUpdateTime;
        this.lastUpdateTime = currentTime;

        // 게임 시간 업데이트
        this.state.gameTime += actualDelta;

        // 프로젝타일 업데이트
        this.updateProjectiles(actualDelta);

        // 타겟 업데이트
        this.updateTargets(actualDelta);

        // 충돌 검사
        this.checkCollisions();

        // 상태 변경 이벤트 발생
        this.emitStateChange();
    }

    /**
     * 프로젝타일 업데이트
     */
    private updateProjectiles(_deltaTime: number): void {
        this.state.projectiles = this.state.projectiles.filter(projectile => {
            // 프로젝타일의 비행 시간 계산
            const flightTime = (this.state.gameTime - projectile.launchTime) / 1000;
            
            // 최대 비행 시간 (10초) 초과 시 제거
            if (flightTime > 10) {
                return false;
            }

            // 프로젝타일 위치 업데이트 (간단한 탄도 계산)
            const progress = Math.min(flightTime / 3.0, 1.0); // 3초 비행 시간 가정
            
            // TODO: 실제 탄도 계산으로 대체 (ballistics.ts)
            // 현재는 선형 보간을 사용 (나중에 물리 엔진과 통합)
            // const currentX = projectile.startPosition[0] + 
            //                (projectile.targetPosition[0] - projectile.startPosition[0]) * progress;
            // const currentY = projectile.startPosition[1] + 
            //                (projectile.targetPosition[1] - projectile.startPosition[1]) * progress;

            return progress < 1.0; // 아직 비행 중
        });
    }

    /**
     * 타겟 업데이트
     */
    private updateTargets(_deltaTime: number): void {
        this.state.targets = this.state.targets.filter(target => {
            if (!target.isActive) return false;

            // 타겟의 생존 시간 체크
            const aliveTime = (this.state.gameTime - target.spawnTime) / 1000;
            
            // 30초 후 자동 제거
            if (aliveTime > 30) {
                target.isActive = false;
                return false;
            }

            // TODO: 타겟 이동 로직 추가
            
            return true;
        });
    }

    /**
     * 충돌 검사
     */
    private checkCollisions(): void {
        this.state.projectiles.forEach(projectile => {
            const flightTime = (this.state.gameTime - projectile.launchTime) / 1000;
            
            // 착탄 시점 도달 시
            if (flightTime >= 3.0) { // 3초 비행 시간 가정
                this.handleProjectileImpact(projectile);
            }
        });
    }

    /**
     * 프로젝타일 착탄 처리
     */
    private handleProjectileImpact(projectile: IProjectile): void {
        const impactRadius = 50; // 폭발 반경
        let hitType = HitType.MISS;
        let hitTargetId: string | undefined;

        // 타겟과의 거리 계산 및 히트 판정
        this.state.targets.forEach(target => {
            if (!target.isActive) return;

            const distance = Math.sqrt(
                Math.pow(target.position[0] - projectile.targetPosition[0], 2) +
                Math.pow(target.position[1] - projectile.targetPosition[1], 2)
            );

            if (distance <= impactRadius) {
                // 히트 타입 결정
                if (distance <= 10) hitType = HitType.PERFECT_HIT;
                else if (distance <= 20) hitType = HitType.CRITICAL_HIT;
                else if (distance <= 30) hitType = HitType.HIT;
                else if (distance <= 40) hitType = HitType.NEAR_MISS;

                if (hitType !== HitType.NEAR_MISS && hitType !== HitType.MISS) {
                    target.isActive = false;
                    hitTargetId = target.id;
                    
                    // 점수 계산
                    this.updateScore(hitType, target.value, distance);
                }
            }
        });

        // 프로젝타일 제거
        this.state.projectiles = this.state.projectiles.filter(p => p.id !== projectile.id);

        // 히트 이벤트 발생
        this.emit('projectile-impact', {
            projectile,
            hitType,
            targetId: hitTargetId,
            position: projectile.targetPosition
        });

        console.log(`💥 착탄: ${hitType} (타겟: ${hitTargetId || 'None'})`);
    }

    /**
     * 점수 업데이트
     */
    private updateScore(hitType: HitType, targetValue: number, distance: number): void {
        let baseScore = targetValue;
        let multiplier = 1.0;

        // 히트 타입별 배수
        switch (hitType) {
            case HitType.PERFECT_HIT:
                multiplier = 3.0;
                this.state.combo += 2;
                break;
            case HitType.CRITICAL_HIT:
                multiplier = 2.0;
                this.state.combo += 1;
                break;
            case HitType.HIT:
                multiplier = 1.0;
                break;
            default:
                this.state.combo = Math.max(0, this.state.combo - 1);
                return;
        }

        // 콤보 보너스 (최대 3배)
        const comboMultiplier = Math.min(1 + (this.state.combo * 0.1), 3.0);
        
        // 정확도 보너스 (거리 기반)
        const accuracyBonus = Math.max(0, 1.0 - (distance / 50));
        
        const finalScore = Math.floor(baseScore * multiplier * comboMultiplier * (1 + accuracyBonus));
        this.state.score += finalScore;

        console.log(`🎯 점수 획득: ${finalScore} (기본: ${baseScore}, 배수: ${multiplier.toFixed(1)}, 콤보: ${comboMultiplier.toFixed(1)})`);
    }

    /**
     * 타겟 선택
     */
    selectTarget(position: [number, number]): void {
        const selectedTarget = this.findNearestTarget(position, 50);
        
        if (selectedTarget) {
            console.log(`🎯 타겟 선택: ${selectedTarget.id}`);
            this.emit('target-selected', selectedTarget);
        }
    }

    /**
     * 사격 요청
     */
    requestFire(position: [number, number]): void {
        if (this.state.ammunition <= 0) {
            console.warn('⚠️ 탄약 부족');
            this.emit('ammo-depleted');
            return;
        }

        // 탄약 소모
        this.state.ammunition--;

        // 프로젝타일 생성
        const projectile: IProjectile = {
            id: `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            startPosition: [window.innerWidth / 2, window.innerHeight], // 화면 하단 중앙
            targetPosition: position,
            azimuthDeg: 0, // TODO: 실제 계산
            elevationDeg: 45, // TODO: 실제 계산
            muzzleVelocity: 300,
            mass: 1.0,
            dragCoefficient: 0.47,
            launchTime: this.state.gameTime
        };

        this.state.projectiles.push(projectile);
        
        console.log(`🔥 사격: ${projectile.id} → (${position[0]}, ${position[1]})`);
        this.emit('fire-projectile', projectile);
    }

    /**
     * 가장 가까운 타겟 찾기
     */
    private findNearestTarget(position: [number, number], maxDistance: number): ITarget | null {
        let nearestTarget: ITarget | null = null;
        let nearestDistance = maxDistance;

        this.state.targets.forEach(target => {
            if (!target.isActive) return;

            const distance = Math.sqrt(
                Math.pow(target.position[0] - position[0], 2) +
                Math.pow(target.position[1] - position[1], 2)
            );

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestTarget = target;
            }
        });

        return nearestTarget;
    }

    /**
     * 상태 변경 이벤트 발생
     */
    private emitStateChange(): void {
        this.emit('state-changed', this.getState());
    }

    /**
     * 현재 게임 상태 반환
     */
    getState(): IGameState {
        return { ...this.state };
    }

    /**
     * 게임 일시정지
     */
    pause(): void {
        this.isPaused = true;
        console.log('⏸️ 게임 일시정지');
    }

    /**
     * 게임 재개
     */
    resume(): void {
        this.isPaused = false;
        this.lastUpdateTime = performance.now();
        console.log('▶️ 게임 재개');
    }

    /**
     * 게임 리셋
     */
    reset(): void {
        this.state = this.createInitialState();
        this.isPaused = false;
        this.lastUpdateTime = performance.now();
        
        console.log('🔄 게임 리셋');
        this.emitStateChange();
    }

    /**
     * 정리
     */
    destroy(): void {
        console.log('🧹 GameState 정리');
        this.removeAllListeners();
    }

    // 게터들
    get score(): number { return this.state.score; }
    get combo(): number { return this.state.combo; }
    get ammunition(): number { return this.state.ammunition; }
    
    /**
     * 타겟 목록 반환
     */
    getTargets(): ITarget[] {
        return this.state.targets;
    }
    
    /**
     * 탄약 반환
     */
    getAmmo(): number {
        return this.state.ammunition;
    }
    
    /**
     * 탄약 소모
     */
    consumeAmmo(amount: number): void {
        this.state.ammunition = Math.max(0, this.state.ammunition - amount);
        this.emitStateChange();
    }
    
    /**
     * 점수 추가
     */
    addScore(score: number): void {
        this.state.score += score;
        this.emitStateChange();
    }
    
    /**
     * 콤보 증가
     */
    incrementCombo(): void {
        this.state.combo++;
        this.emitStateChange();
    }
    
    /**
     * 콤보 반환
     */
    getCombo(): number {
        return this.state.combo;
    }
    
    /**
     * 타겟 제거
     */
    removeTarget(targetId: string): void {
        const targetIndex = this.state.targets.findIndex(t => t.id === targetId);
        if (targetIndex !== -1) {
            this.state.targets[targetIndex].isActive = false;
            this.emitStateChange();
        }
    }
    get currentWave(): number { return this.state.currentWave; }
    get isActive(): boolean { return this.state.isGameActive; }
    get paused(): boolean { return this.isPaused; }
}