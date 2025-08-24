/**
 * 탄도 계산 서비스
 * Python ballistics.py와 연동하여 실제 물리 계산 수행
 */

import { SessionManager } from '@/game/SessionManager';

export interface ITrajectoryPoint {
    x: number;
    y: number;
    z: number;
    time: number;
    velocity: [number, number, number];
}

export interface IBallisticsRequest {
    sessionId: string;
    initialVelocity: number;
    azimuthDeg: number;
    elevationDeg: number;
    targetPosition: [number, number];
    windSpeed?: number;
    windDirection?: number;
}

export interface IBallisticsResponse {
    trajectory: ITrajectoryPoint[];
    impactPoint: [number, number];
    flightTime: number;
    maxHeight: number;
    isHit: boolean;
    accuracy: number;
}

export class BallisticsService {
    private sessionManager: SessionManager;
    private apiUrl: string;
    
    constructor(sessionManager: SessionManager) {
        this.sessionManager = sessionManager;
        this.apiUrl = '/api';
    }
    
    /**
     * 탄도 계산 요청
     */
    async calculateTrajectory(
        startPosition: [number, number],
        targetPosition: [number, number],
        power: number = 100
    ): Promise<IBallisticsResponse> {
        try {
            // 각도와 속도 계산
            const { azimuth, elevation, velocity } = this.calculateFiringAngle(
                startPosition,
                targetPosition,
                power
            );
            
            // API 요청 데이터 준비
            const request: IBallisticsRequest = {
                sessionId: this.sessionManager.getSessionId() || 'test',
                initialVelocity: velocity,
                azimuthDeg: azimuth,
                elevationDeg: elevation,
                targetPosition: targetPosition,
                windSpeed: this.sessionManager.getWindSpeed(),
                windDirection: this.sessionManager.getWindDirection()
            };
            
            // 서버에 탄도 계산 요청
            const response = await fetch(`${this.apiUrl}/ballistics/calculate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request)
            });
            
            if (!response.ok) {
                throw new Error(`탄도 계산 실패: ${response.statusText}`);
            }
            
            const data = await response.json();
            return this.processTrajectoryData(data);
            
        } catch (error) {
            console.error('💥 탄도 계산 오류:', error);
            // 폴백: 간단한 포물선 계산
            return this.calculateSimpleTrajectory(startPosition, targetPosition, power);
        }
    }
    
    /**
     * 발사 각도 계산
     */
    private calculateFiringAngle(
        start: [number, number],
        target: [number, number],
        power: number
    ): { azimuth: number; elevation: number; velocity: number } {
        const dx = target[0] - start[0];
        const dy = target[1] - start[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // 방위각 계산 (수평 각도)
        const azimuth = Math.atan2(dy, dx) * 180 / Math.PI;
        
        // 앙각 계산 (최적 발사각 45도 기준 조정)
        const baseElevation = 45;
        const distanceFactor = Math.min(distance / 1000, 1); // 거리에 따른 조정
        const elevation = baseElevation - (distanceFactor * 15); // 먼 거리일수록 낮은 각도
        
        // 속도 계산
        const velocity = (power / 100) * 200; // 최대 200m/s
        
        return { azimuth, elevation, velocity };
    }
    
    /**
     * 서버 응답 데이터 처리
     */
    private processTrajectoryData(data: any): IBallisticsResponse {
        const trajectory: ITrajectoryPoint[] = [];
        
        if (data.trajectory && Array.isArray(data.trajectory)) {
            data.trajectory.forEach((point: any) => {
                trajectory.push({
                    x: point.position[0],
                    y: point.position[1],
                    z: point.position[2] || 0,
                    time: point.time,
                    velocity: point.velocity || [0, 0, 0]
                });
            });
        }
        
        // 충격 지점 계산
        const lastPoint = trajectory[trajectory.length - 1];
        const impactPoint: [number, number] = lastPoint 
            ? [lastPoint.x, lastPoint.y] 
            : [0, 0];
        
        return {
            trajectory,
            impactPoint,
            flightTime: lastPoint?.time || 0,
            maxHeight: Math.max(...trajectory.map(p => p.z)),
            isHit: data.isHit || false,
            accuracy: data.accuracy || 0
        };
    }
    
    /**
     * 폴백: 간단한 포물선 궤적 계산
     */
    private calculateSimpleTrajectory(
        start: [number, number],
        target: [number, number],
        _power: number
    ): IBallisticsResponse {
        const trajectory: ITrajectoryPoint[] = [];
        const steps = 30;
        
        const dx = target[0] - start[0];
        const dy = target[1] - start[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // 최대 높이 (거리에 비례)
        const maxHeight = distance * 0.3;
        const flightTime = 3.0; // 고정 비행 시간
        
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = start[0] + dx * t;
            const y = start[1] + dy * t;
            
            // 포물선 높이 계산
            const z = maxHeight * Math.sin(Math.PI * t);
            
            trajectory.push({
                x,
                y,
                z,
                time: flightTime * t,
                velocity: [dx / flightTime, dy / flightTime, 0]
            });
        }
        
        return {
            trajectory,
            impactPoint: target,
            flightTime,
            maxHeight,
            isHit: false,
            accuracy: 0.5
        };
    }
    
    /**
     * 충격 예측 (FDC-Assist용)
     */
    async predictImpact(
        firingAngle: number,
        power: number,
        position: [number, number]
    ): Promise<[number, number]> {
        // 간단한 예측 계산
        const distance = power * 10; // 파워에 비례한 거리
        const angleRad = firingAngle * Math.PI / 180;
        
        const impactX = position[0] + distance * Math.cos(angleRad);
        const impactY = position[1] + distance * Math.sin(angleRad);
        
        return [impactX, impactY];
    }
}