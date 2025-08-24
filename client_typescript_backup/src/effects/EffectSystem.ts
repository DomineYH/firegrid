/**
 * 이펙트 시스템
 * 폭발, 파티클, 탄도 궤적 등의 시각 효과 관리
 */

import { Container, Graphics, ParticleContainer } from 'pixi.js';

export interface IEffect {
    id: string;
    type: 'explosion' | 'trail' | 'impact' | 'smoke' | 'debris';
    position: { x: number; y: number };
    duration: number;
    startTime: number;
}

export class EffectSystem extends Container {
    private effects: Map<string, IEffect> = new Map();
    private particleContainer: ParticleContainer;
    private effectGraphics: Graphics;
    private nextEffectId: number = 0;
    
    constructor() {
        super();
        
        // 파티클 컨테이너 (성능 최적화)
        this.particleContainer = new ParticleContainer(10000, {
            scale: true,
            position: true,
            rotation: true,
            alpha: true
        });
        
        this.effectGraphics = new Graphics();
        
        this.addChild(this.effectGraphics);
        this.addChild(this.particleContainer);
    }
    
    /**
     * 폭발 효과 생성
     */
    createExplosion(x: number, y: number, intensity: number = 1): void {
        const effectId = `explosion_${this.nextEffectId++}`;
        
        // 폭발 링
        for (let i = 0; i < 3; i++) {
            this.createExplosionRing(x, y, i * 100, intensity);
        }
        
        // 파티클 생성
        this.createExplosionParticles(x, y, intensity);
        
        // 섬광 효과
        this.createFlash(x, y, intensity);
        
        // 효과 등록
        this.effects.set(effectId, {
            id: effectId,
            type: 'explosion',
            position: { x, y },
            duration: 1000,
            startTime: Date.now()
        });
    }
    
    /**
     * 폭발 링 애니메이션
     */
    private createExplosionRing(x: number, y: number, delay: number, intensity: number): void {
        setTimeout(() => {
            const ring = new Graphics();
            ring.x = x;
            ring.y = y;
            
            let radius = 10;
            let alpha = 1;
            const maxRadius = 50 * intensity;
            
            const animate = () => {
                ring.clear();
                ring.lineStyle(3, 0xff6600, alpha);
                ring.drawCircle(0, 0, radius);
                
                radius += 3;
                alpha -= 0.03;
                
                if (alpha > 0 && radius < maxRadius) {
                    requestAnimationFrame(animate);
                } else {
                    this.removeChild(ring);
                }
            };
            
            this.addChild(ring);
            animate();
        }, delay);
    }
    
    /**
     * 폭발 파티클 생성
     */
    private createExplosionParticles(x: number, y: number, intensity: number): void {
        const particleCount = Math.floor(20 * intensity);
        
        for (let i = 0; i < particleCount; i++) {
            const particle = new Graphics();
            particle.beginFill(0xffaa00);
            particle.drawCircle(0, 0, 2);
            particle.endFill();
            
            particle.x = x;
            particle.y = y;
            
            // 랜덤 방향과 속도
            const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5;
            const speed = 5 + Math.random() * 10 * intensity;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            
            this.animateParticle(particle, vx, vy);
            this.addChild(particle);
        }
    }
    
    /**
     * 파티클 애니메이션
     */
    private animateParticle(particle: Graphics, vx: number, vy: number): void {
        let alpha = 1;
        const gravity = 0.5;
        
        const animate = () => {
            particle.x += vx;
            particle.y += vy;
            vy += gravity;
            
            alpha -= 0.02;
            particle.alpha = alpha;
            
            if (alpha > 0) {
                requestAnimationFrame(animate);
            } else {
                this.removeChild(particle);
            }
        };
        
        animate();
    }
    
    /**
     * 섬광 효과
     */
    private createFlash(x: number, y: number, intensity: number): void {
        const flash = new Graphics();
        flash.beginFill(0xffffff);
        flash.drawCircle(0, 0, 30 * intensity);
        flash.endFill();
        flash.x = x;
        flash.y = y;
        flash.alpha = 0.8;
        
        this.addChild(flash);
        
        // 빠른 페이드 아웃
        const fadeOut = () => {
            flash.alpha -= 0.1;
            if (flash.alpha > 0) {
                requestAnimationFrame(fadeOut);
            } else {
                this.removeChild(flash);
            }
        };
        
        fadeOut();
    }
    
    /**
     * 탄도 궤적 효과
     */
    createTrail(startX: number, startY: number, endX: number, endY: number): void {
        const effectId = `trail_${this.nextEffectId++}`;
        
        const trail = new Graphics();
        trail.lineStyle(2, 0xffff00, 0.8);
        trail.moveTo(startX, startY);
        
        // 포물선 궤적 계산
        const distance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
        const height = Math.min(distance * 0.3, 100); // 최대 높이 제한
        const steps = 20;
        
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = startX + (endX - startX) * t;
            const y = startY + (endY - startY) * t - height * Math.sin(Math.PI * t);
            
            if (i === 0) {
                trail.moveTo(x, y);
            } else {
                trail.lineTo(x, y);
            }
        }
        
        this.addChild(trail);
        
        // 페이드 아웃 애니메이션
        let alpha = 1;
        const fadeOut = () => {
            alpha -= 0.05;
            trail.alpha = alpha;
            
            if (alpha > 0) {
                requestAnimationFrame(fadeOut);
            } else {
                this.removeChild(trail);
            }
        };
        
        setTimeout(fadeOut, 100);
        
        // 효과 등록
        this.effects.set(effectId, {
            id: effectId,
            type: 'trail',
            position: { x: startX, y: startY },
            duration: 500,
            startTime: Date.now()
        });
    }
    
    /**
     * 충격 효과
     */
    createImpact(x: number, y: number, type: 'hit' | 'miss' | 'critical'): void {
        const effectId = `impact_${this.nextEffectId++}`;
        
        const colors = {
            hit: 0x00ff00,
            miss: 0xff0000,
            critical: 0xffff00
        };
        
        const color = colors[type];
        
        // 충격파
        const shockwave = new Graphics();
        shockwave.x = x;
        shockwave.y = y;
        
        let radius = 5;
        let alpha = 1;
        
        const animate = () => {
            shockwave.clear();
            shockwave.lineStyle(2, color, alpha);
            shockwave.drawCircle(0, 0, radius);
            
            radius += 2;
            alpha -= 0.05;
            
            if (alpha > 0) {
                requestAnimationFrame(animate);
            } else {
                this.removeChild(shockwave);
            }
        };
        
        this.addChild(shockwave);
        animate();
        
        // 스파크 파티클
        if (type !== 'miss') {
            this.createSparks(x, y, color);
        }
        
        // 효과 등록
        this.effects.set(effectId, {
            id: effectId,
            type: 'impact',
            position: { x, y },
            duration: 300,
            startTime: Date.now()
        });
    }
    
    /**
     * 스파크 효과
     */
    private createSparks(x: number, y: number, color: number): void {
        const sparkCount = 10;
        
        for (let i = 0; i < sparkCount; i++) {
            const spark = new Graphics();
            spark.beginFill(color);
            spark.drawRect(0, 0, 2, 8);
            spark.endFill();
            
            spark.x = x;
            spark.y = y;
            spark.rotation = (Math.PI * 2 * i) / sparkCount;
            
            const speed = 3 + Math.random() * 5;
            const angle = spark.rotation;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            
            this.animateSpark(spark, vx, vy);
            this.addChild(spark);
        }
    }
    
    /**
     * 스파크 애니메이션
     */
    private animateSpark(spark: Graphics, vx: number, vy: number): void {
        let alpha = 1;
        
        const animate = () => {
            spark.x += vx;
            spark.y += vy;
            vx *= 0.95; // 감속
            vy *= 0.95;
            
            alpha -= 0.05;
            spark.alpha = alpha;
            
            if (alpha > 0) {
                requestAnimationFrame(animate);
            } else {
                this.removeChild(spark);
            }
        };
        
        animate();
    }
    
    /**
     * 연막 효과
     */
    createSmoke(x: number, y: number, duration: number = 3000): void {
        const effectId = `smoke_${this.nextEffectId++}`;
        
        const smokeCount = 5;
        
        for (let i = 0; i < smokeCount; i++) {
            const smoke = new Graphics();
            smoke.beginFill(0x666666, 0.3);
            smoke.drawCircle(0, 0, 20 + Math.random() * 10);
            smoke.endFill();
            
            smoke.x = x + (Math.random() - 0.5) * 20;
            smoke.y = y + (Math.random() - 0.5) * 20;
            
            this.animateSmoke(smoke, duration);
            this.addChild(smoke);
        }
        
        // 효과 등록
        this.effects.set(effectId, {
            id: effectId,
            type: 'smoke',
            position: { x, y },
            duration: duration,
            startTime: Date.now()
        });
    }
    
    /**
     * 연막 애니메이션
     */
    private animateSmoke(smoke: Graphics, duration: number): void {
        const startScale = smoke.scale.x;
        const endScale = startScale * 2;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            if (progress < 1) {
                smoke.scale.set(startScale + (endScale - startScale) * progress);
                smoke.alpha = 0.3 * (1 - progress);
                smoke.y -= 0.5; // 위로 떠오름
                
                requestAnimationFrame(animate);
            } else {
                this.removeChild(smoke);
            }
        };
        
        animate();
    }
    
    /**
     * 모든 효과 정리
     */
    clearAll(): void {
        this.effects.clear();
        this.removeChildren();
        
        // 컨테이너 재생성
        this.effectGraphics = new Graphics();
        this.particleContainer = new ParticleContainer(10000, {
            scale: true,
            position: true,
            rotation: true,
            alpha: true
        });
        
        this.addChild(this.effectGraphics);
        this.addChild(this.particleContainer);
    }
    
    /**
     * 업데이트 (만료된 효과 제거)
     */
    update(): void {
        const now = Date.now();
        const expiredEffects: string[] = [];
        
        this.effects.forEach((effect, id) => {
            if (now - effect.startTime > effect.duration) {
                expiredEffects.push(id);
            }
        });
        
        expiredEffects.forEach(id => {
            this.effects.delete(id);
        });
    }
}