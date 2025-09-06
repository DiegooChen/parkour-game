class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, playerNumber = 1) {
        const textureKey = playerNumber === 1 ? 'player1' : 'player2';
        super(scene, x, y, textureKey);
        
        this.scene = scene;
        this.playerNumber = playerNumber;
        
        // 确保角色可见
        this.setVisible(true);
        this.setAlpha(1);
        this.setDepth(100); // 确保角色显示在其他元素上方
        
        console.log(`Player created at position (${x}, ${y})`);
        
        this.speed = GameConstants.PLAYER.SPEED;
        this.jumpPower = GameConstants.PLAYER.JUMP_POWER;
        this.dashPower = GameConstants.PLAYER.DASH_POWER;
        this.wallRunSpeed = GameConstants.PLAYER.WALL_RUN_SPEED;
        this.slideSpeed = GameConstants.PLAYER.SLIDE_SPEED;
        
        this.jumpCount = 0;
        this.maxJumps = 2;
        this.onGround = false;
        this.isSliding = false;
        this.isWallRunning = false;
        this.wallRunSide = null;
        this.wallRunTime = 0;
        this.maxWallRunTime = 1000;
        
        this.isDashing = false;
        this.dashCooldown = 0;
        this.maxDashCooldown = 1000;
        
        // 死亡和复活状态
        this.isDead = false;
        this.canBeRevived = true;
        this.deathTime = 0;
        this.reviveRange = 80; // 增加复活范围
        this.lastReviveAttempt = 0;
        
        this.powerUps = {
            speed: { active: false, timeLeft: 0, multiplier: 1.5 },
            jump: { active: false, timeLeft: 0, multiplier: 1.3 },
            invincible: { active: false, timeLeft: 0 }
        };
        
        this.animations = {
            idle: 'player_idle',
            run: 'player_run',
            jump: 'player_jump',
            slide: 'player_slide',
            wallRun: 'player_wallrun',
            dash: 'player_dash'
        };
        
        this.currentAnimation = 'idle';
        this.facing = 'right';
        
        // 不在constructor中调用initPhysics，因为body可能还没有创建
        this.createAnimations();
    }
    
    // 在添加到场景后调用此方法初始化物理
    initializePhysics() {
        console.log('Initializing player physics...');
        this.initPhysics();
    }
    
    initPhysics() {
        // 确保物理体存在
        if (!this.body) {
            console.error('Player physics body not found!');
            return;
        }
        
        this.body.setGravityY(0);
        this.body.setDragX(100);
        this.body.setMaxVelocity(600, 1000);
        this.body.setSize(28, 44);
        this.body.setOffset(2, 2);
        
        console.log('Player physics initialized:', {
            hasBody: !!this.body,
            bodySize: { width: this.body.width, height: this.body.height }
        });
    }
    
    createAnimations() {
        // 由于我们使用的是简单的图片而不是精灵表，不需要创建复杂的动画
        // 只需要确保角色正确显示即可
        
        console.log(`Player ${this.playerNumber} animations initialized`);
        
        // 设置默认的显示状态
        const textureKey = this.playerNumber === 1 ? 'player1' : 'player2';
        this.setTexture(textureKey);
        this.setVisible(true);
    }
    
    handleInput(input) {
        // 如果玩家死亡，不处理输入
        if (this.isDead) {
            return;
        }
        
        // 确保物理体存在和正常
        if (!this.body) {
            console.error('Player body missing in handleInput!');
            return;
        }
        
        this.updateGroundState();
        this.updatePowerUps();
        this.updateCooldowns();
        
        if (this.isWallRunning) {
            this.handleWallRunInput(input);
        } else if (this.isSliding) {
            this.handleSlideInput(input);
        } else {
            this.handleNormalInput(input);
        }
        
        this.updateAnimation();
    }
    
    updateGroundState() {
        this.onGround = this.body.touching.down || this.body.blocked.down;
        
        if (this.onGround) {
            this.jumpCount = 0;
            this.isWallRunning = false;
            this.wallRunTime = 0;
        }
    }
    
    updatePowerUps() {
        Object.keys(this.powerUps).forEach(key => {
            const powerUp = this.powerUps[key];
            if (powerUp.active && powerUp.timeLeft > 0) {
                powerUp.timeLeft -= this.scene.game.loop.delta;
                if (powerUp.timeLeft <= 0) {
                    powerUp.active = false;
                    this.onPowerUpEnd(key);
                }
            }
        });
    }
    
    updateCooldowns() {
        if (this.dashCooldown > 0) {
            this.dashCooldown -= this.scene.game.loop.delta;
        }
        
        if (this.wallRunTime > 0) {
            this.wallRunTime -= this.scene.game.loop.delta;
        }
    }
    
    handleNormalInput(input) {
        const currentSpeed = this.getCurrentSpeed();
        
        if (input.left) {
            this.body.setVelocityX(-currentSpeed);
            this.facing = 'left';
            this.setFlipX(true);
        } else if (input.right) {
            this.body.setVelocityX(currentSpeed);
            this.facing = 'right';
            this.setFlipX(false);
        }
        
        if (input.jump && this.canJump()) {
            this.jump();
        }
        
        if (input.down && this.onGround && !this.isSliding) {
            this.startSlide();
        }
        
        if (input.dash && this.canDash()) {
            this.dash();
        }
        
        if (!input.left && !input.right && this.onGround) {
            this.body.setVelocityX(this.body.velocity.x * 0.8);
        }
    }
    
    handleWallRunInput(input) {
        if (!input.up || this.wallRunTime >= this.maxWallRunTime) {
            this.endWallRun();
            return;
        }
        
        this.body.setVelocityY(-this.wallRunSpeed);
        
        if (input.jump) {
            this.wallJump();
        }
    }
    
    handleSlideInput(input) {
        if (!input.down || !this.onGround) {
            this.endSlide();
            return;
        }
        
        const slideDirection = this.facing === 'right' ? 1 : -1;
        this.body.setVelocityX(this.slideSpeed * slideDirection);
    }
    
    canJump() {
        return this.jumpCount < this.maxJumps || this.isWallRunning;
    }
    
    jump() {
        const jumpPower = this.getCurrentJumpPower();
        
        this.body.setVelocityY(jumpPower);
        this.jumpCount++;
        
        this.currentAnimation = 'jump';
        
        if (this.scene.effectSystem) {
            this.scene.effectSystem.createJumpEffect(this.x, this.y);
        }
        
        // 播放跳跃音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('jump');
        }
    }
    
    wallJump() {
        const jumpDirection = this.wallRunSide === 'right' ? -1 : 1;
        const jumpPower = this.getCurrentJumpPower();
        
        this.body.setVelocityY(jumpPower * 0.9);
        this.body.setVelocityX(this.getCurrentSpeed() * jumpDirection);
        
        this.facing = jumpDirection > 0 ? 'right' : 'left';
        this.setFlipX(jumpDirection < 0);
        
        this.endWallRun();
        this.jumpCount++;
        
        if (this.scene.effectSystem) {
            this.scene.effectSystem.createJumpEffect(this.x, this.y);
        }
        
        // 播放跳跃音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('jump');
        }
    }
    
    canDash() {
        return this.dashCooldown <= 0 && !this.isDashing;
    }
    
    dash() {
        if (!this.canDash()) return;
        
        this.isDashing = true;
        this.dashCooldown = this.maxDashCooldown;
        
        const dashDirection = this.facing === 'right' ? 1 : -1;
        this.body.setVelocityX(this.dashPower * dashDirection);
        this.body.setVelocityY(0);
        
        this.currentAnimation = 'dash';
        
        this.scene.time.delayedCall(200, () => {
            this.isDashing = false;
        });
        
        if (this.scene.effectSystem) {
            this.scene.effectSystem.createDashEffect(this.x, this.y, dashDirection);
        }
        
        // 播放冲刺音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('dash');
        }
    }
    
    startSlide() {
        this.isSliding = true;
        this.body.setSize(28, 16); // 更扁平的碰撞箱
        this.body.setOffset(2, 30); // 更低的偏移，让碰撞箱更贴近地面
        this.currentAnimation = 'slide';
        
        if (this.scene.effectSystem) {
            this.slideEffect = this.scene.effectSystem.createSlideEffect(this.x, this.y);
        }
        
        this.scene.time.delayedCall(800, () => {
            if (this.isSliding) {
                this.endSlide();
            }
        });
    }
    
    endSlide() {
        this.isSliding = false;
        this.body.setSize(28, 44);
        this.body.setOffset(2, 2);
    }
    
    startWallRun(side) {
        if (this.isWallRunning) return;
        
        this.isWallRunning = true;
        this.wallRunSide = side;
        this.wallRunTime = 0;
        this.jumpCount = 0;
        
        this.body.setVelocityY(-this.wallRunSpeed);
        this.currentAnimation = 'wallRun';
        
        if (this.scene.effectSystem) {
            this.wallRunEffect = this.scene.effectSystem.createWallRunEffect(this.x, this.y, side);
        }
    }
    
    endWallRun() {
        this.isWallRunning = false;
        this.wallRunSide = null;
        this.wallRunTime = 0;
        
        if (this.wallRunEffect) {
            this.wallRunEffect.destroy();
            this.wallRunEffect = null;
        }
    }
    
    getCurrentSpeed() {
        let speed = this.speed;
        
        if (this.powerUps.speed.active) {
            speed *= this.powerUps.speed.multiplier;
        }
        
        const upgradeLevel = parkourGame?.getUpgradeLevel('speed') || 1;
        speed *= (1 + (upgradeLevel - 1) * 0.1);
        
        return speed;
    }
    
    getCurrentJumpPower() {
        let jumpPower = this.jumpPower;
        
        if (this.powerUps.jump.active) {
            jumpPower *= this.powerUps.jump.multiplier;
        }
        
        const upgradeLevel = parkourGame?.getUpgradeLevel('jumpPower') || 1;
        jumpPower *= (1 + (upgradeLevel - 1) * 0.1);
        
        return jumpPower;
    }
    
    activatePowerUp(type, duration) {
        if (!this.powerUps[type]) return;
        
        this.powerUps[type].active = true;
        this.powerUps[type].timeLeft = duration;
        
        this.onPowerUpStart(type);
    }
    
    onPowerUpStart(type) {
        switch (type) {
            case 'speed':
                if (this.scene.effectSystem) {
                    this.speedEffect = this.scene.effectSystem.createSpeedLinesEffect();
                }
                this.setTint(0xff8800);
                break;
            case 'jump':
                this.setTint(0x88ff88);
                break;
            case 'invincible':
                this.scene.tweens.add({
                    targets: this,
                    alpha: 0.5,
                    duration: 200,
                    yoyo: true,
                    repeat: -1
                });
                break;
        }
    }
    
    onPowerUpEnd(type) {
        this.clearTint();
        this.setAlpha(1);
        
        if (type === 'speed' && this.scene.effectSystem) {
            this.scene.effectSystem.stopSpeedLinesEffect();
            this.speedEffect = null;
        }
        
        this.scene.tweens.killTweensOf(this);
    }
    
    updateAnimation() {
        let newAnimation = 'idle';
        
        if (this.isDashing) {
            newAnimation = 'dash';
        } else if (this.isWallRunning) {
            newAnimation = 'wallRun';
        } else if (this.isSliding) {
            newAnimation = 'slide';
        } else if (!this.onGround) {
            newAnimation = 'jump';
        } else if (Math.abs(this.body.velocity.x) > 10) {
            newAnimation = 'run';
        }
        
        if (newAnimation !== this.currentAnimation) {
            this.currentAnimation = newAnimation;
            this.updateVisualState();
        }
    }
    
    updateVisualState() {
        switch (this.currentAnimation) {
            case 'run':
                this.setTint(0xffffff);
                break;
            case 'jump':
                this.setTint(0xaaffaa);
                break;
            case 'slide':
                this.setTint(0xffaaaa);
                this.setScale(1, 0.6);
                return;
            case 'dash':
                this.setTint(0xaaaaff);
                break;
            case 'wallRun':
                this.setTint(0xffffaa);
                break;
            default:
                this.setTint(0xffffff);
        }
        
        this.setScale(1, 1);
    }
    
    update() {
        if (this.wallRunEffect && !this.isWallRunning) {
            this.wallRunEffect.destroy();
            this.wallRunEffect = null;
        }
        
        if (this.slideEffect && !this.isSliding) {
            this.slideEffect.destroy();
            this.slideEffect = null;
        }
        
        if (this.wallRunEffect && this.isWallRunning) {
            const sideOffset = this.wallRunSide === 'right' ? 15 : -15;
            this.wallRunEffect.setPosition(this.x + sideOffset, this.y);
        }
        
        if (this.body.velocity.y > 0 && !this.onGround && !this.isWallRunning) {
            this.body.setGravityY(800);
        } else if (this.isWallRunning) {
            this.body.setGravityY(200);
        } else {
            this.body.setGravityY(800);
        }
        
        // 更新死亡状态视觉效果
        if (this.isDead) {
            this.updateDeathVisuals();
        }
    }
    
    // 死亡方法
    die() {
        if (this.isDead) return;
        
        console.log(`Player ${this.playerNumber} died at position (${this.x}, ${this.y})`);
        this.isDead = true;
        this.deathTime = this.scene.time.now;
        
        // 寻找安全的死亡位置
        this.moveToSafeDeathPosition();
        
        // 完全停止所有移动和物理效果
        if (this.body) {
            this.body.setVelocity(0, 0);
            this.body.setAcceleration(0, 0);
            this.body.setGravityY(0);
            this.body.setImmovable(true);
            this.body.setDrag(0);
            this.body.enable = false; // 禁用物理体
        }
        
        // 重置所有运动状态
        this.isSliding = false;
        this.isWallRunning = false;
        this.isDashing = false;
        
        // 视觉效果
        this.setTint(0x666666);
        this.setAlpha(0.5);
        
        // 创建死亡特效
        if (this.scene.effectSystem) {
            this.scene.effectSystem.createDeathEffect(this.x, this.y);
        }
        
        // 播放死亡音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('death');
        }
        
        console.log(`Player ${this.playerNumber} final death position: (${this.x}, ${this.y})`);
    }
    
    // 复活方法
    revive() {
        if (!this.isDead || !this.canBeRevived) return;
        
        console.log(`Player ${this.playerNumber} revived at position (${this.x}, ${this.y})`);
        this.isDead = false;
        
        // 恢复物理属性
        if (this.body) {
            this.body.enable = true; // 重新启用物理体
            this.body.setGravityY(800);
            this.body.setImmovable(false);
            this.body.setDrag(100);
            this.body.setVelocity(0, 0); // 清零速度
        }
        
        // 恢复视觉效果
        this.clearTint();
        this.setAlpha(1);
        
        // 复活特效
        if (this.scene.effectSystem) {
            this.scene.effectSystem.createReviveEffect(this.x, this.y);
        }
        
        // 播放复活音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('revive');
        }
        
        // 短暂无敌时间
        this.activatePowerUp('invincible', 2000);
    }
    
    // 检查是否可以复活另一个玩家
    canReviveOtherPlayer(otherPlayer) {
        if (!otherPlayer || !otherPlayer.isDead || !otherPlayer.canBeRevived) {
            return false;
        }
        
        const distance = Phaser.Math.Distance.Between(
            this.x, this.y, 
            otherPlayer.x, otherPlayer.y
        );
        
        return distance <= this.reviveRange;
    }
    
    // 尝试复活另一个玩家
    attemptRevive(otherPlayer) {
        if (this.isDead || !this.canReviveOtherPlayer(otherPlayer)) {
            return false;
        }
        
        // 添加复活冷却时间，避免过于频繁的复活
        const currentTime = this.scene.time.now;
        if (currentTime - this.lastReviveAttempt < 1000) {
            return false;
        }
        
        console.log(`玩家${this.playerNumber}成功复活玩家${otherPlayer.playerNumber}`);
        this.lastReviveAttempt = currentTime;
        otherPlayer.revive();
        return true;
    }
    
    // 寻找安全的死亡位置
    moveToSafeDeathPosition() {
        const originalX = this.x;
        const originalY = this.y;
        
        // 检查当前位置下方是否有地面或平台支撑
        const checkDistance = 100; // 向下检查100像素
        const groundY = this.scene.cameras.main.height - 80; // 基础地面高度
        
        // 首先尝试找到最近的平台
        let nearestPlatform = this.findNearestPlatform();
        
        if (nearestPlatform) {
            // 移动到最近平台上方，但限制移动距离
            const moveDistance = Phaser.Math.Distance.Between(this.x, this.y, nearestPlatform.x, nearestPlatform.y);
            if (moveDistance < 200) { // 只有在200像素内的平台才移动过去
                this.x = nearestPlatform.x;
                this.y = nearestPlatform.y - 25;
                console.log(`Player ${this.playerNumber} moved to nearest platform at (${this.x}, ${this.y})`);
            } else {
                // 太远的平台不移动，直接下降到地面水平
                this.y = Math.min(this.y + 50, groundY);
                console.log(`Player ${this.playerNumber} stayed near original position at (${this.x}, ${this.y})`);
            }
        } else {
            // 如果没有找到平台，轻微下降或移动到地面
            if (this.y > groundY - 50) {
                this.y = groundY;
                console.log(`Player ${this.playerNumber} moved to ground level at (${this.x}, ${this.y})`);
            } else {
                // 如果在高空，只轻微下降
                this.y = this.y + 30;
                console.log(`Player ${this.playerNumber} slightly lowered to (${this.x}, ${this.y})`);
            }
        }
        
        // 限制横向移动范围，避免摄像头跳跃
        const maxHorizontalMove = 100;
        if (Math.abs(this.x - originalX) > maxHorizontalMove) {
            this.x = originalX + (this.x > originalX ? maxHorizontalMove : -maxHorizontalMove);
        }
        
        // 确保不会移动到太远的地方
        const cameraX = this.scene.cameras.main.scrollX;
        if (this.x < cameraX - 300) {
            this.x = cameraX - 200;
        } else if (this.x > cameraX + this.scene.cameras.main.width + 300) {
            this.x = cameraX + this.scene.cameras.main.width - 200;
        }
    }
    
    // 寻找最近的平台
    findNearestPlatform() {
        if (!this.scene.platforms) return null;
        
        let nearestPlatform = null;
        let minDistance = Infinity;
        const searchRange = 300; // 搜索范围
        
        this.scene.platforms.children.entries.forEach(platform => {
            if (!platform.active || !platform.visible) return;
            
            const distance = Phaser.Math.Distance.Between(this.x, this.y, platform.x, platform.y);
            
            // 只考虑在搜索范围内的平台
            if (distance < searchRange && distance < minDistance) {
                // 确保平台在当前位置下方或同水平线
                if (platform.y >= this.y - 50) {
                    minDistance = distance;
                    nearestPlatform = platform;
                }
            }
        });
        
        return nearestPlatform;
    }
    
    // 更新死亡状态的视觉效果
    updateDeathVisuals() {
        if (!this.isDead) return;
        
        // 缓慢闪烁效果提示可以被复活
        const flashSpeed = 800;
        const baseAlpha = 0.4;
        const flashAlpha = 0.3 * Math.abs(Math.sin(this.scene.time.now / flashSpeed));
        this.setAlpha(baseAlpha + flashAlpha);
        
        // 保持灰色调
        this.setTint(0x666666);
        
        // 轻微的上下浮动效果（但不移动位置）
        const floatSpeed = 1500;
        const floatAmount = 2 * Math.sin(this.scene.time.now / floatSpeed);
        // 移除位置改变，只做视觉效果
        this.setScale(1 + floatAmount * 0.01, 1 + floatAmount * 0.01);
    }
}