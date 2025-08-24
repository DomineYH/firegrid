import { ISessionCreateResponse, IWaveGenerateResponse, IGameState } from '@/core/types';

export class SessionMock {
    static createSession(): ISessionCreateResponse {
        const now = performance.now();
        const gameState: IGameState = {
            sessionId: `mock_${Math.random().toString(36).slice(2)}`,
            currentWave: 0,
            score: 0,
            combo: 0,
            ammunition: 100,
            targets: [],
            projectiles: [],
            isGameActive: true,
            gameTime: 0,
            lastUpdateTime: now
        };
        return { sessionId: gameState.sessionId, gameState };
    }

    static generateWave(sessionId: string): IWaveGenerateResponse {
        const targets = Array.from({ length: 5 }).map((_, i) => ({
            id: `t${i}_${Date.now()}`,
            position: [200 + i * 80, 240 + (i % 2) * 60] as [number, number],
            health: 100,
            maxHealth: 100,
            value: 100,
            speed: 0,
            targetType: 'standard',
            isActive: true,
            spawnTime: performance.now()
        }));

        const gameState: IGameState = {
            sessionId,
            currentWave: 1,
            score: 0,
            combo: 0,
            ammunition: 100,
            targets,
            projectiles: [],
            isGameActive: true,
            gameTime: 0,
            lastUpdateTime: performance.now()
        };

        return {
            wave: {
                waveNumber: 1,
                targetCount: targets.length,
                formation: 'cluster',
                spawnDelay: 0,
                difficultyMultiplier: 1.0,
                specialTargets: 0
            },
            targets,
            gameState
        };
    }
}


