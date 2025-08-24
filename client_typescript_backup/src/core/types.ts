/**
 * FireGrid 코어 타입 정의
 * Python schemas.py의 TypeScript 버전
 */

// 기본 타입들
export type Position = [number, number];
export type Vector2D = [number, number];

// 맵 메타데이터
export interface IMapMeta {
    version: string;
    name: string;
    image: string;
    pixelSize: Position;
    scale: number;
    origin: Position;
    collision: {
        gridSize: Position;
        blockedCells: Position[];
    };
    blurZones: Array<{
        type: 'polygon';
        points: Position[];
    }>;
}

// 궤적 포인트
export interface ITrajectoryPoint {
    x: number;
    y: number;
    z: number;
    time: number;
    velocity: Vector2D;
}

// 기상 조건
export interface IWeatherConditions {
    windSpeedMps: number;
    windDirectionDeg: number;
    temperature: number;
    humidity: number;
    pressure: number;
}

// FDC-Assist 후보
export interface IAssistCandidate {
    azimuthDeg: number;
    elevationDeg: number;
    errorMargin: number;
    angle?: number;  // UI용 간소화된 각도
    confidence?: number;  // 신뢰도 (0-1)
    difficulty?: string;  // 난이도 레벨
    hitProbability: number;
}

// 타겟
export interface ITarget {
    id: string;
    position: Position;
    health: number;
    maxHealth: number;
    value: number;
    speed: number;
    targetType: string;
    isActive: boolean;
    spawnTime: number;
}

// 포탄
export interface IProjectile {
    id: string;
    startPosition: Position;
    targetPosition: Position;
    azimuthDeg: number;
    elevationDeg: number;
    muzzleVelocity: number;
    mass: number;
    dragCoefficient: number;
    launchTime: number;
}

// 게임 상태
export interface IGameState {
    sessionId: string;
    currentWave: number;
    score: number;
    combo: number;
    ammunition: number;
    targets: ITarget[];
    projectiles: IProjectile[];
    isGameActive: boolean;
    gameTime: number;
    lastUpdateTime: number;
    assistCandidates?: IAssistCandidate[];  // FDC-Assist 후보들
    windDirection?: number;  // 풍향 (도)
    windSpeed?: number;  // 풍속 (m/s)
}

// 웨이브 템플릿
export interface IWaveTemplate {
    waveNumber: number;
    targetCount: number;
    formation: 'scattered' | 'line' | 'cluster';
    spawnDelay: number;
    difficultyMultiplier: number;
    specialTargets: number;
}

// 히트 타입
export enum HitType {
    MISS = 'MISS',
    NEAR_MISS = 'NEAR_MISS',
    HIT = 'HIT',
    CRITICAL_HIT = 'CRITICAL_HIT',
    PERFECT_HIT = 'PERFECT_HIT'
}

// 난이도 레벨
export enum DifficultyLevel {
    NOVICE = 'NOVICE',
    RECRUIT = 'RECRUIT',
    VETERAN = 'VETERAN',
    EXPERT = 'EXPERT'
}

// Assist 레벨 (FDC-Assist 시스템)
export enum AssistLevel {
    NOVICE = 'NOVICE',
    RECRUIT = 'RECRUIT', 
    VETERAN = 'VETERAN',
    EXPERT = 'EXPERT'
}

// 점수 결과
export interface IScoreResult {
    baseScore: number;
    bonusScore: number;
    totalScore: number;
    hitType: HitType;
    comboMultiplier: number;
    newCombo: number;
}

// API 응답 타입들
export interface ISessionCreateResponse {
    sessionId: string;
    gameState: IGameState;
}

export interface IWaveGenerateResponse {
    wave: IWaveTemplate;
    targets: ITarget[];
    gameState: IGameState;
}

export interface IAssistResponse {
    candidates: IAssistCandidate[];
    assistLevel: AssistLevel;
}

export interface IFireResponse {
    projectile: IProjectile;
    hitResult?: {
        hitType: HitType;
        targetId?: string;
        scoreResult: IScoreResult;
    };
    gameState: IGameState;
}