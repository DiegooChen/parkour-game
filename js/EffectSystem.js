class EffectSystem {
    constructor(scene) {
        this.scene = scene;
        this.effects = [];
        this.backgroundLayers = [];
        this.setupBackgroundParallax();
        this.createWeatherEffects();
    }
    
    setupBackgroundParallax() {
        const { width, height } = this.scene.cameras.main;
        
        const skyGradient = this.scene.add.rectangle(0, 0, width * 3, height, 0x87CEEB);
        skyGradient.setOrigin(0, 0);
        skyGradient.setScrollFactor(0);
        
        this.createClouds();
        this.createMountains();
        this.createTrees();
        
        this.scene.time.addEvent({
            delay: 100,
            callback: this.updateParallax,
            callbackScope: this,
            loop: true
        });
    }
    
    createClouds() {
        const cloudPositions = [
            { x: 200, y: 100 },
            { x: 500, y: 80 },
            { x: 800, y: 120 },
            { x: 1200, y: 70 },
            { x: 1600, y: 110 }
        ];
        
        this.clouds = [];
        
        cloudPositions.forEach((pos, index) => {
            const cloudGroup = this.scene.add.group();
            
            const cloud1 = this.scene.add.circle(pos.x, pos.y, 25, 0xFFFFFF, 0.7);
            const cloud2 = this.scene.add.circle(pos.x + 20, pos.y, 20, 0xFFFFFF, 0.7);
            const cloud3 = this.scene.add.circle(pos.x + 40, pos.y, 18, 0xFFFFFF, 0.7);
            const cloud4 = this.scene.add.circle(pos.x + 10, pos.y - 15, 15, 0xFFFFFF, 0.7);
            
            cloudGroup.addMultiple([cloud1, cloud2, cloud3, cloud4]);
            cloudGroup.children.entries.forEach(cloud => {
                cloud.setScrollFactor(0.1 + index * 0.02);
            });
            
            this.clouds.push(cloudGroup);
        });
    }
    
    createMountains() {
        this.mountains = [];
        
        for (let i = 0; i < 8; i++) {
            const mountain = this.scene.add.triangle(
                i * 250 + 100, 
                this.scene.cameras.main.height - 100,
                0, 0,
                150, 200,
                300, 0,
                0x2F4F4F,
                0.6
            );
            
            mountain.setScrollFactor(0.2 + (i % 3) * 0.1);
            this.mountains.push(mountain);
        }
    }
    
    createTrees() {
        this.trees = [];
        
        for (let i = 0; i < 15; i++) {
            const x = i * 120 + 50;
            const y = this.scene.cameras.main.height - 120;
            
            const trunk = this.scene.add.rectangle(x, y + 20, 8, 40, 0x8B4513);
            const leaves = this.scene.add.circle(x, y - 10, 25, 0x228B22, 0.8);
            
            trunk.setScrollFactor(0.3);
            leaves.setScrollFactor(0.3);
            
            this.trees.push({ trunk, leaves });
            
            this.scene.tweens.add({
                targets: leaves,
                scaleX: 0.95,
                scaleY: 1.05,
                duration: 2000 + Math.random() * 1000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }
    
    createWeatherEffects() {
        if (Math.random() < 0.3) {
            this.createRain();
        } else if (Math.random() < 0.2) {
            this.createSnow();
        }
    }
    
    createRain() {
        const { width, height } = this.scene.cameras.main;
        
        this.rainParticles = this.scene.add.particles(0, 0, 'coin', {
            x: { min: -100, max: width + 100 },
            y: { min: -50, max: 0 },
            lifespan: { min: 1000, max: 2000 },
            speedY: { min: 300, max: 500 },
            speedX: { min: -50, max: -100 },
            scale: { min: 0.1, max: 0.2 },
            alpha: { min: 0.3, max: 0.7 },
            quantity: 2,
            tint: 0x4A90E2,
            blendMode: 'MULTIPLY'
        });
        
        this.rainParticles.setScrollFactor(0.1);
    }
    
    createSnow() {
        const { width, height } = this.scene.cameras.main;
        
        this.snowParticles = this.scene.add.particles(0, 0, 'coin', {
            x: { min: -50, max: width + 50 },
            y: { min: -20, max: 0 },
            lifespan: { min: 3000, max: 5000 },
            speedY: { min: 30, max: 80 },
            speedX: { min: -20, max: 20 },
            scale: { min: 0.1, max: 0.3 },
            alpha: { min: 0.6, max: 0.9 },
            quantity: 1,
            tint: 0xFFFFFF,
            gravityY: 20
        });
        
        this.snowParticles.setScrollFactor(0.05);
    }
    
    updateParallax() {
        if (this.scene.player) {
            const cameraX = this.scene.cameras.main.scrollX;
            
            this.clouds.forEach((cloudGroup, index) => {
                const speed = 0.1 + index * 0.02;
                cloudGroup.children.entries.forEach(cloud => {
                    cloud.x -= speed;
                    if (cloud.x < -100) {
                        cloud.x = this.scene.cameras.main.width + 100;
                    }
                });
            });
        }
    }
    
    createJumpEffect(x, y) {
        const jumpRing = this.scene.add.circle(x, y + 20, 5, 0x4ECDC4, 0.8);
        
        this.scene.tweens.add({
            targets: jumpRing,
            scaleX: 3,
            scaleY: 0.5,
            alpha: 0,
            duration: 300,
            ease: 'Power2',
            onComplete: () => jumpRing.destroy()
        });
        
        const particles = this.scene.add.particles(x, y + 20, 'coin', {
            speed: { min: 50, max: 100 },
            scale: { start: 0.3, end: 0 },
            quantity: 5,
            lifespan: 400,
            tint: [0x4ECDC4, 0x45B7D1, 0x96CEB4],
            alpha: { start: 0.8, end: 0 }
        });
        
        this.scene.time.delayedCall(500, () => particles.destroy());
    }
    
    createDashEffect(x, y, direction) {
        const dashTrail = this.scene.add.particles(x, y, 'player', {
            speed: { min: 20, max: 60 },
            scale: { start: 1, end: 0 },
            quantity: 3,
            lifespan: 300,
            alpha: { start: 0.8, end: 0 },
            tint: 0x4A90E2,
            followOffset: { x: direction > 0 ? -20 : 20, y: 0 }
        });
        
        dashTrail.startFollow(this.scene.player);
        
        this.scene.time.delayedCall(200, () => {
            dashTrail.stopFollow();
        });
        
        this.scene.time.delayedCall(400, () => dashTrail.destroy());
        
        const shockwave = this.scene.add.circle(x, y, 10, 0x4A90E2, 0.3);
        this.scene.tweens.add({
            targets: shockwave,
            scaleX: 4,
            scaleY: 2,
            alpha: 0,
            duration: 250,
            ease: 'Power2',
            onComplete: () => shockwave.destroy()
        });
    }
    
    createWallRunEffect(x, y, side) {
        const sideOffset = side === 'right' ? 15 : -15;
        
        const sparks = this.scene.add.particles(x + sideOffset, y, 'coin', {
            speed: { min: 30, max: 80 },
            scale: { start: 0.2, end: 0 },
            quantity: 2,
            lifespan: 200,
            alpha: { start: 1, end: 0 },
            tint: [0xFF6B35, 0xF7931E, 0xFFD23F],
            gravityY: 100,
            emitCallback: (particle) => {
                particle.velocityX *= (side === 'right' ? -1 : 1);
            }
        });
        
        return sparks;
    }
    
    createSlideEffect(x, y) {
        const dustCloud = this.scene.add.particles(x, y + 25, 'coin', {
            speed: { min: 20, max: 50 },
            scale: { start: 0.4, end: 0 },
            quantity: 3,
            lifespan: 300,
            alpha: { start: 0.6, end: 0 },
            tint: 0x8B7355,
            gravityY: -50
        });
        
        dustCloud.startFollow(this.scene.player, -30, 25);
        
        this.scene.time.delayedCall(500, () => {
            dustCloud.stopFollow();
        });
        
        this.scene.time.delayedCall(800, () => dustCloud.destroy());
        
        return dustCloud;
    }
    
    createCoinCollectEffect(x, y) {
        const coinBurst = this.scene.add.particles(x, y, 'coin', {
            speed: { min: 100, max: 200 },
            scale: { start: 0.5, end: 0 },
            quantity: 8,
            lifespan: 500,
            alpha: { start: 1, end: 0 },
            tint: [0xFFD700, 0xFFA500, 0xFF8C00]
        });
        
        const floatingText = this.scene.add.text(x, y, '+10', {
            fontSize: '20px',
            fill: '#FFD700',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 3
        });
        
        this.scene.tweens.add({
            targets: floatingText,
            y: y - 60,
            alpha: 0,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => floatingText.destroy()
        });
        
        this.scene.time.delayedCall(600, () => coinBurst.destroy());
    }
    
    createPowerUpEffect(x, y) {
        const energyRing = this.scene.add.circle(x, y, 15, 0x9400D3, 0);
        energyRing.setStrokeStyle(3, 0xFFD700, 1);
        
        this.scene.tweens.add({
            targets: energyRing,
            scaleX: 3,
            scaleY: 3,
            alpha: 1,
            duration: 200,
            yoyo: true,
            onComplete: () => energyRing.destroy()
        });
        
        const lightBurst = this.scene.add.particles(x, y, 'coin', {
            speed: { min: 50, max: 150 },
            scale: { start: 0.3, end: 0 },
            quantity: 12,
            lifespan: 600,
            alpha: { start: 1, end: 0 },
            tint: [0x9400D3, 0xFFD700, 0xFF69B4],
            blendMode: 'ADD'
        });
        
        this.scene.time.delayedCall(700, () => lightBurst.destroy());
    }
    
    createHitEffect(x, y) {
        this.scene.cameras.main.shake(300, 0.02);
        
        const impactRing = this.scene.add.circle(x, y, 20, 0xFF0000, 0);
        impactRing.setStrokeStyle(4, 0xFF0000, 1);
        
        this.scene.tweens.add({
            targets: impactRing,
            scaleX: 2,
            scaleY: 2,
            alpha: 1,
            duration: 150,
            yoyo: true,
            onComplete: () => impactRing.destroy()
        });
        
        const explosionParticles = this.scene.add.particles(x, y, 'coin', {
            speed: { min: 80, max: 150 },
            scale: { start: 0.4, end: 0 },
            quantity: 15,
            lifespan: 400,
            alpha: { start: 1, end: 0 },
            tint: [0xFF0000, 0xFF4500, 0xFF6347]
        });
        
        this.scene.time.delayedCall(500, () => explosionParticles.destroy());
    }
    
    createSpeedLinesEffect() {
        if (this.speedLinesEffect) {
            this.speedLinesEffect.destroy();
        }
        
        const { width, height } = this.scene.cameras.main;
        
        this.speedLinesEffect = this.scene.add.particles(0, 0, 'coin', {
            x: { min: width, max: width + 100 },
            y: { min: 0, max: height },
            speedX: { min: -400, max: -600 },
            scaleX: { min: 2, max: 4 },
            scaleY: { min: 0.1, max: 0.2 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 500,
            quantity: 1,
            frequency: 50,
            tint: 0x4A90E2
        });
        
        this.speedLinesEffect.setScrollFactor(0);
        
        return this.speedLinesEffect;
    }
    
    stopSpeedLinesEffect() {
        if (this.speedLinesEffect) {
            this.speedLinesEffect.destroy();
            this.speedLinesEffect = null;
        }
    }
    
    createScreenTransition(callback) {
        const { width, height } = this.scene.cameras.main;
        const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000);
        overlay.setAlpha(0);
        overlay.setScrollFactor(0);
        overlay.setDepth(1000);
        
        this.scene.tweens.add({
            targets: overlay,
            alpha: 1,
            duration: 300,
            onComplete: () => {
                if (callback) callback();
                
                this.scene.tweens.add({
                    targets: overlay,
                    alpha: 0,
                    duration: 300,
                    onComplete: () => overlay.destroy()
                });
            }
        });
    }
    
    // 创建死亡特效
    createDeathEffect(x, y) {
        const deathParticles = this.scene.add.particles(x, y, 'coin', {
            speed: { min: 50, max: 150 },
            scale: { start: 0.5, end: 0.1 },
            alpha: { start: 1, end: 0 },
            lifespan: 1000,
            quantity: 15,
            tint: 0x666666,
            gravityY: 100
        });
        
        // 添加红色爆炸圆圈
        const deathCircle = this.scene.add.circle(x, y, 30, 0xFF0000, 0.7);
        this.scene.tweens.add({
            targets: deathCircle,
            scaleX: 3,
            scaleY: 3,
            alpha: 0,
            duration: 500,
            onComplete: () => deathCircle.destroy()
        });
        
        // 清理粒子效果
        this.scene.time.delayedCall(1000, () => {
            if (deathParticles) deathParticles.destroy();
        });
        
        return deathParticles;
    }
    
    // 创建复活特效
    createReviveEffect(x, y) {
        const reviveParticles = this.scene.add.particles(x, y, 'coin', {
            speed: { min: 100, max: 200 },
            scale: { start: 0.3, end: 0.8 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 800,
            quantity: 20,
            tint: 0x00FF88,
            gravityY: -50
        });
        
        // 添加绿色光芒圆圈
        const reviveCircle = this.scene.add.circle(x, y, 10, 0x00FF88, 0.8);
        this.scene.tweens.add({
            targets: reviveCircle,
            scaleX: 4,
            scaleY: 4,
            alpha: 0,
            duration: 600,
            onComplete: () => reviveCircle.destroy()
        });
        
        // 添加上升光芒效果
        const reviveBeam = this.scene.add.rectangle(x, y, 20, 100, 0x88FF88, 0.6);
        this.scene.tweens.add({
            targets: reviveBeam,
            y: y - 100,
            alpha: 0,
            duration: 800,
            onComplete: () => reviveBeam.destroy()
        });
        
        // 清理粒子效果
        this.scene.time.delayedCall(800, () => {
            if (reviveParticles) reviveParticles.destroy();
        });
        
        return reviveParticles;
    }
    
    destroy() {
        this.effects.forEach(effect => {
            if (effect && effect.destroy) {
                effect.destroy();
            }
        });
        
        if (this.rainParticles) this.rainParticles.destroy();
        if (this.snowParticles) this.snowParticles.destroy();
        if (this.speedLinesEffect) this.speedLinesEffect.destroy();
        
        this.backgroundLayers.forEach(layer => {
            if (layer && layer.destroy) {
                layer.destroy();
            }
        });
    }
}