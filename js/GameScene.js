class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        
        this.player1 = null;
        this.player2 = null;
        this.platforms = null;
        this.obstacles = null;
        this.coins = null;
        this.walls = null;
        this.powerups = null;
        this.effectSystem = null;
        
        this.cursors = null;
        this.wasd = null;
        
        this.score = 0;
        this.coinsCollected = 0;
        this.distance = 0;
        this.gameSpeed = 200;
        
        this.lastPlatformX = 0;
        this.platformSpawnRate = 300;
        this.obstacleSpawnRate = 400;
        this.coinSpawnRate = 150; // 保留用于其他用途
        // 移除 this.lastCoinX 因为不再使用独立金币系统
        
        this.gameStarted = false;
        this.gameOver = false;
        
        this.background = null;
        this.groundGroup = null;
        
        this.particleEmitter = null;
    }
    
    create() {
        console.log('=== GameScene create() called ===');
        console.log('Scene active:', this.scene.isActive());
        
        // **关键修复** - 强制确保物理系统启动
        this.physics.resume();
        console.log('Physics force resumed on scene create');
        
        // 重置状态变量
        this.gameOver = false;
        this.gameStarted = true;
        this.score = 0;
        this.coinsCollected = 0;
        this.distance = 0;
        this.gameSpeed = 200;
        
        // 摄像头状态
        this.cameraTransitioning = false;
        
        // 首先创建所有需要的纹理
        this.createTextures();
        
        this.effectSystem = new EffectSystem(this);
        this.createWorld();
        this.createPlayer();
        this.createGroups();
        this.setupPhysics();
        this.setupInput();
        this.setupCamera();
        this.createInitialPlatforms();
        this.startGameLoop();
        
        // 初始化教学系统
        this.tutorialSystem = new TutorialSystem(this);
        window.tutorialSystem = this.tutorialSystem;
        
        // 检查是否应该自动开始教学
        const shouldShow = this.tutorialSystem.shouldShowTutorial();
        console.log('GameScene: Should show tutorial?', shouldShow);
        console.log('GameScene: Tutorial completed status:', this.tutorialSystem.tutorialCompleted);
        
        if (shouldShow) {
            console.log('GameScene: Showing tutorial dialog after 1 second delay...');
            // 延迟1秒后显示教学，让玩家先看到游戏界面
            this.time.delayedCall(1000, () => {
                if (window.showCustomConfirm) {
                    window.showCustomConfirm('这是你第一次游戏！要开始新手教学吗？\n（你随时可以在主菜单中重新开始教学）', '新手教学', '🎓').then((showTutorial) => {
                        if (showTutorial) {
                            this.tutorialSystem.startTutorial();
                        } else {
                            // 用户选择不开始教学，也标记为完成，避免重复弹出
                            this.tutorialSystem.completeTutorial();
                        }
                    });
                } else {
                    const showTutorial = confirm('这是你第一次游戏！要开始新手教学吗？\n（你随时可以在主菜单中重新开始教学）');
                    if (showTutorial) {
                        this.tutorialSystem.startTutorial();
                    } else {
                        // 用户选择不开始教学，也标记为完成，避免重复弹出
                        this.tutorialSystem.completeTutorial();
                    }
                }
            });
        } else {
            console.log('GameScene: Tutorial already completed, skipping dialog');
        }
        
        // **最终物理系统检查** - 确保一切正常
        this.physics.resume(); // 再次确保物理系统启动
        console.log('Final physics check - Paused?', this.physics.world.isPaused);
        
        // 详细的初始化验证
        console.log('=== GameScene initialization complete ===');
        console.log('States:', {
            gameOver: this.gameOver,
            gameStarted: this.gameStarted,
            sceneActive: this.scene.isActive(),
            physicsRunning: this.physics.world.isPaused === false
        });
        console.log('Player:', {
            exists: !!this.player,
            position: this.player ? { x: this.player.x, y: this.player.y } : null,
            hasBody: this.player ? !!this.player.body : false,
            visible: this.player ? this.player.visible : false,
            bodyEnabled: this.player?.body ? this.player.body.enable : false
        });
        console.log('Input:', {
            cursors: !!this.cursors,
            wasd: !!this.wasd,
            spaceKey: !!this.spaceKey,
            shiftKey: !!this.shiftKey,
            keyboardEnabled: this.input.keyboard.enabled
        });
        console.log('Camera following:', this.cameras.main.followTarget === this.player);
        
        this.game.events.emit('game-start');
    }
    
    createTextures() {
        console.log('Creating game textures...');
        
        // 创建玩家1纹理 (红色主题)
        const player1Graphics = this.add.graphics();
        player1Graphics.fillStyle(0xFF0000);
        player1Graphics.fillCircle(16, 12, 10);
        player1Graphics.fillStyle(0x00FF00);
        player1Graphics.fillRect(8, 16, 16, 20);
        player1Graphics.fillStyle(0x0000FF);
        player1Graphics.fillRect(10, 36, 6, 12);
        player1Graphics.fillRect(16, 36, 6, 12);
        player1Graphics.generateTexture('player1', 32, 48);
        player1Graphics.destroy();
        
        // 创建玩家2纹理 (蓝色主题)
        const player2Graphics = this.add.graphics();
        player2Graphics.fillStyle(0x0000FF);
        player2Graphics.fillCircle(16, 12, 10);
        player2Graphics.fillStyle(0xFF8800);
        player2Graphics.fillRect(8, 16, 16, 20);
        player2Graphics.fillStyle(0x00FF00);
        player2Graphics.fillRect(10, 36, 6, 12);
        player2Graphics.fillRect(16, 36, 6, 12);
        player2Graphics.generateTexture('player2', 32, 48);
        player2Graphics.destroy();
        
        // 创建地面纹理
        const groundGraphics = this.add.graphics();
        groundGraphics.fillStyle(0x8B4513);
        groundGraphics.fillRect(0, 0, 100, 100);
        groundGraphics.generateTexture('ground', 100, 100);
        groundGraphics.destroy();
        
        // 创建金币纹理
        const coinGraphics = this.add.graphics();
        coinGraphics.fillStyle(0xFFD700);
        coinGraphics.fillCircle(10, 10, 9);
        coinGraphics.generateTexture('coin', 20, 20);
        coinGraphics.destroy();
        
        // 创建平台纹理
        const platformGraphics = this.add.graphics();
        platformGraphics.fillStyle(0x708090);
        platformGraphics.fillRect(0, 0, 120, 20);
        platformGraphics.generateTexture('platform', 120, 20);
        platformGraphics.destroy();
        
        // 创建障碍物纹理
        const obstacleGraphics = this.add.graphics();
        obstacleGraphics.fillStyle(0x8B0000);
        obstacleGraphics.fillRect(0, 0, 40, 40);
        obstacleGraphics.generateTexture('obstacle', 40, 40);
        obstacleGraphics.destroy();
        
        // 创建低障碍物纹理（较浅的颜色）
        const lowObstacleGraphics = this.add.graphics();
        lowObstacleGraphics.fillStyle(0xCD853F); // 棕色，表示可以滑铲穿过
        lowObstacleGraphics.fillRect(0, 0, 40, 25);
        lowObstacleGraphics.generateTexture('lowObstacle', 40, 25);
        lowObstacleGraphics.destroy();
        
        // 创建墙纹理
        const wallGraphics = this.add.graphics();
        wallGraphics.fillStyle(0x696969);
        wallGraphics.fillRect(0, 0, 20, 100);
        wallGraphics.generateTexture('wall', 20, 100);
        wallGraphics.destroy();
        
        // 创建能力道具纹理
        const powerupGraphics = this.add.graphics();
        powerupGraphics.fillStyle(0x9400D3);
        powerupGraphics.fillCircle(12, 12, 11);
        powerupGraphics.generateTexture('powerup', 24, 24);
        powerupGraphics.destroy();
        
        console.log('All game textures created successfully');
    }
    
    createWorld() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;
        
        console.log('Creating world with dimensions:', width, 'x', height);
        
        // 创建天空背景
        this.add.rectangle(width/2, height/2, width, height, 0x87CEEB);
        
        // 创建地面组
        this.groundGroup = this.physics.add.staticGroup();
        
        // 创建地面
        for (let x = 0; x < 2000; x += 100) {
            const ground = this.add.image(x, height - 50, 'ground');
            ground.setDisplaySize(100, 100);
            this.groundGroup.add(ground);
            this.physics.add.existing(ground, true);
        }
        
        // 添加一个测试矩形来确保渲染正常
        const testRect = this.add.rectangle(100, height - 150, 50, 50, 0xFF0000);
        testRect.setStrokeStyle(2, 0x000000);
        console.log('Test rectangle created at:', testRect.x, testRect.y);
    }
    
    createPlayer() {
        console.log('Creating players...');
        
        // 创建玩家1
        this.player1 = new Player(this, 150, this.cameras.main.height - 200, 1);
        this.add.existing(this.player1);
        this.physics.add.existing(this.player1);
        this.player1.body.setCollideWorldBounds(false);
        this.player1.body.setSize(28, 44);
        this.player1.body.setOffset(2, 2);
        this.player1.initializePhysics();
        
        // 创建玩家2
        this.player2 = new Player(this, 250, this.cameras.main.height - 200, 2);
        this.add.existing(this.player2);
        this.physics.add.existing(this.player2);
        this.player2.body.setCollideWorldBounds(false);
        this.player2.body.setSize(28, 44);
        this.player2.body.setOffset(2, 2);
        this.player2.initializePhysics();
        
        // 保持向后兼容性
        this.player = this.player1;
        
        console.log('Players created:', {
            player1: {
                x: this.player1.x,
                y: this.player1.y,
                visible: this.player1.visible,
                texture: this.player1.texture.key,
                hasPhysicsBody: !!this.player1.body
            },
            player2: {
                x: this.player2.x,
                y: this.player2.y,
                visible: this.player2.visible,
                texture: this.player2.texture.key,
                hasPhysicsBody: !!this.player2.body
            }
        });
    }
    
    createGroups() {
        this.platforms = this.physics.add.staticGroup();
        this.obstacles = this.physics.add.staticGroup();
        this.coins = this.physics.add.group({
            runChildUpdate: true
        });
        this.walls = this.physics.add.staticGroup();
        this.powerups = this.physics.add.group({
            runChildUpdate: true
        });
    }
    
    setupPhysics() {
        // 玩家1的碰撞检测
        this.physics.add.collider(this.player1, this.groundGroup);
        this.physics.add.collider(this.player1, this.platforms);
        this.physics.add.collider(this.player1, this.walls, this.handleWallCollision, null, this);
        this.physics.add.overlap(this.player1, this.coins, this.collectCoin, null, this);
        this.physics.add.overlap(this.player1, this.powerups, this.collectPowerUp, null, this);
        this.physics.add.overlap(this.player1, this.obstacles, this.hitObstacle, null, this);
        
        // 玩家2的碰撞检测
        this.physics.add.collider(this.player2, this.groundGroup);
        this.physics.add.collider(this.player2, this.platforms);
        this.physics.add.collider(this.player2, this.walls, this.handleWallCollision, null, this);
        this.physics.add.overlap(this.player2, this.coins, this.collectCoin, null, this);
        this.physics.add.overlap(this.player2, this.powerups, this.collectPowerUp, null, this);
        this.physics.add.overlap(this.player2, this.obstacles, this.hitObstacle, null, this);
        
        // 保持向后兼容性
        this.physics.add.collider(this.player, this.groundGroup);
        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.player, this.walls, this.handleWallCollision, null, this);
        this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
        this.physics.add.overlap(this.player, this.powerups, this.collectPowerUp, null, this);
        this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);
    }
    
    setupInput() {
        console.log('Setting up input system...');
        
        // 清理旧的键盘绑定
        if (this.input && this.input.keyboard) {
            this.input.keyboard.removeAllKeys(true);
        }
        
        // 玩家1控制 (箭头键 + 空格 + Shift)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        
        // 玩家2控制 (WASD + R + T)
        this.wasd = this.input.keyboard.addKeys('W,S,A,D');
        this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
        this.tKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.T);
        
        // 键盘输入测试监听器（调试用）
        this.input.keyboard.on('keydown', (event) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ShiftLeft'].includes(event.code)) {
                console.log('Game input detected:', event.code);
            }
        });
        
        console.log('Input system setup complete:', {
            cursorsExists: !!this.cursors,
            wasdExists: !!this.wasd,
            spaceKeyExists: !!this.spaceKey,
            shiftKeyExists: !!this.shiftKey,
            keyboardExists: !!this.input.keyboard
        });
    }
    
    setupCamera() {
        console.log('Setting up camera...');
        
        // 初始摄像头跟踪最前面的玩家
        const frontPlayer = this.getFrontmostPlayer();
        if (!frontPlayer || !frontPlayer.x) {
            console.error('Cannot setup camera: no valid player found');
            return;
        }
        
        // 设置摄像机跟随最前面的玩家
        this.cameras.main.startFollow(frontPlayer, true, 0.1, 0.1);
        this.cameras.main.setDeadzone(200, 100);
        this.cameras.main.setBounds(0, 0, Number.MAX_SAFE_INTEGER, this.cameras.main.height);
        
        // 确保摄像机立即聚焦到玩家位置
        this.cameras.main.centerOn(frontPlayer.x, frontPlayer.y);
        
        console.log('Camera setup complete. Following frontmost player at:', {
            playerX: frontPlayer.x,
            playerY: frontPlayer.y,
            cameraX: this.cameras.main.scrollX,
            cameraY: this.cameras.main.scrollY
        });
        
        // 启动动态摄像头更新 - 降低频率以减少卡顿
        this.time.addEvent({
            delay: 500,
            callback: this.updateCameraFollow,
            callbackScope: this,
            loop: true
        });
    }
    
    // 动态更新摄像头跟踪最前面的玩家
    updateCameraFollow() {
        if (!this.player1 || !this.player2) return;
        
        const currentTarget = this.cameras.main.followTarget;
        const frontPlayer = this.getFrontmostPlayer();
        
        // 如果目标玩家发生改变，才考虑切换
        if (frontPlayer && currentTarget !== frontPlayer) {
            
            // 如果其中一个玩家死亡，平滑切换到活着的玩家
            const p1Dead = this.player1.isDead;
            const p2Dead = this.player2.isDead;
            
            if ((p1Dead && !p2Dead) || (!p1Dead && p2Dead)) {
                console.log(`摄像头平滑切换到存活玩家${frontPlayer.playerNumber}`);
                this.smoothCameraTransition(frontPlayer);
            } else {
                // 两个玩家都活着时，设置距离阈值
                const distanceDiff = Math.abs(this.player1.x - this.player2.x);
                if (distanceDiff > 200) { // 增加阈值，减少切换频率
                    console.log(`摄像头平滑切换到前方玩家${frontPlayer.playerNumber}，距离差: ${distanceDiff}`);
                    this.smoothCameraTransition(frontPlayer);
                }
            }
        }
    }
    
    // 平滑摄像头过渡
    smoothCameraTransition(targetPlayer) {
        if (!targetPlayer || this.cameraTransitioning) return;
        
        this.cameraTransitioning = true;
        const currentX = this.cameras.main.scrollX + this.cameras.main.width / 2;
        const targetX = targetPlayer.x;
        const distance = Math.abs(targetX - currentX);
        
        // 如果距离很近，直接切换
        if (distance < 100) {
            this.cameras.main.startFollow(targetPlayer, true, 0.1, 0.1);
            this.cameraTransitioning = false;
            return;
        }
        
        // 先停止跟踪当前目标
        this.cameras.main.stopFollow();
        
        // 计算过渡时间，距离越远时间越长，但有上限
        const transitionTime = Math.min(800, distance * 2);
        
        // 使用tween进行平滑过渡
        this.tweens.add({
            targets: this.cameras.main,
            scrollX: targetX - this.cameras.main.width / 2,
            duration: transitionTime,
            ease: 'Power2.easeOut',
            onComplete: () => {
                // 过渡完成后开始跟踪新目标
                this.cameras.main.startFollow(targetPlayer, true, 0.1, 0.1);
                this.cameraTransitioning = false;
            }
        });
    }
    
    createInitialPlatforms() {
        for (let i = 0; i < 10; i++) {
            this.createPlatform(400 + i * 200, this.cameras.main.height - 150 - Math.random() * 200);
        }
        this.lastPlatformX = 2400;
    }
    
    startGameLoop() {
        this.time.addEvent({
            delay: 100,
            callback: this.updateGame,
            callbackScope: this,
            loop: true
        });
        
        this.time.addEvent({
            delay: 1000,
            callback: this.increaseScore,
            callbackScope: this,
            loop: true
        });
    }
    
    update() {
        // 简化状态检查 - 只在明确游戏结束时停止更新
        if (this.gameOver) return;
        
        // 确保关键对象存在才继续更新
        if (!this.player || !this.player.body) return;
        
        this.updatePlayer();
        this.updateWorld();
        this.updateCoins(); // 更新金币动画
        this.cleanupObjects();
        this.spawnObjects();
        
        // 计算距离 - 基于最前面的玩家
        const frontPlayer = this.getFrontmostPlayer();
        this.distance = Math.max(0, (frontPlayer.x - 200) / 10);
        this.game.events.emit('distance-update', this.distance);
        
        // 检查游戏结束条件 - 两个玩家都死亡才结束游戏
        this.checkGameOverConditions();
        
        // 调试信息：确认游戏正在更新
        if (this.time.now % 2000 < 16) { // 每2秒一次
            console.log('=== GAME UPDATE STATUS ===', {
                gameOver: this.gameOver,
                gameStarted: this.gameStarted,
                playerExists: !!this.player,
                playerBody: !!this.player?.body,
                inputExists: !!(this.cursors && this.wasd),
                physicsWorldPaused: this.physics.world.isPaused,
                playerVelocity: this.player?.body ? { x: this.player.body.velocity.x, y: this.player.body.velocity.y } : null
            });
        }
    }
    
    updateCoins() {
        if (!this.coins || !this.coins.children) return;
        
        // 更新每个金币的动画
        this.coins.children.entries.forEach(coin => {
            if (coin.active && coin.visible) {
                // 旋转动画
                coin.rotation += 0.05;
                
                // 轻微的上下浮动动画
                const floatAmount = Math.sin(this.time.now * 0.003 + coin.floatOffset) * 3;
                coin.y = coin.initialY + floatAmount;
                
                // 确保金币的物理体位置同步
                if (coin.body) {
                    coin.body.y = coin.y;
                }
            }
        });
    }
    
    updatePlayer() {
        // 检查输入系统是否正常
        if (!this.cursors || !this.wasd || !this.spaceKey || !this.shiftKey || !this.rKey || !this.tKey) {
            console.warn('Input system not properly initialized, reinitializing...');
            this.setupInput();
            return;
        }
        
        // 更新玩家1
        if (this.player1 && this.player1.body) {
            const input1 = {
                left: this.cursors.left.isDown,
                right: this.cursors.right.isDown,
                up: this.cursors.up.isDown,
                down: this.cursors.down.isDown,
                jump: this.spaceKey.isDown || this.cursors.up.isDown,
                dash: this.shiftKey.isDown
            };
            
            this.player1.handleInput(input1);
            this.player1.update();
        }
        
        // 更新玩家2
        if (this.player2 && this.player2.body) {
            const input2 = {
                left: this.wasd.A.isDown,
                right: this.wasd.D.isDown,
                up: this.wasd.W.isDown,
                down: this.wasd.S.isDown,
                jump: this.rKey.isDown || this.wasd.W.isDown,
                dash: this.tKey.isDown
            };
            
            this.player2.handleInput(input2);
            this.player2.update();
        }
        
        // 检查复活机制
        this.checkReviveInteraction();
        
        // 显示复活范围提示
        this.updateReviveIndicator();
        
        // 更新玩家状态显示
        this.updatePlayerStatusHUD();
    }
    
    // 显示复活范围指示器
    updateReviveIndicator() {
        // 清理旧的指示器
        if (this.reviveIndicator) {
            this.reviveIndicator.destroy();
            this.reviveIndicator = null;
        }
        
        if (!this.player1 || !this.player2) return;
        
        const p1Dead = this.player1.isDead;
        const p2Dead = this.player2.isDead;
        
        // 只有一个玩家死亡时显示指示器
        if (p1Dead && !p2Dead) {
            const distance = Phaser.Math.Distance.Between(
                this.player1.x, this.player1.y,
                this.player2.x, this.player2.y
            );
            
            if (distance <= this.player2.reviveRange + 20) { // 在接近范围时显示
                this.reviveIndicator = this.add.circle(
                    this.player1.x, this.player1.y, 
                    this.player2.reviveRange, 
                    0x00FF00, 0.2
                );
                this.reviveIndicator.setStrokeStyle(2, 0x00FF00, 0.8);
            }
        } else if (p2Dead && !p1Dead) {
            const distance = Phaser.Math.Distance.Between(
                this.player1.x, this.player1.y,
                this.player2.x, this.player2.y
            );
            
            if (distance <= this.player1.reviveRange + 20) { // 在接近范围时显示
                this.reviveIndicator = this.add.circle(
                    this.player2.x, this.player2.y, 
                    this.player1.reviveRange, 
                    0x00FF00, 0.2
                );
                this.reviveIndicator.setStrokeStyle(2, 0x00FF00, 0.8);
            }
        }
    }
    
    // 检查玩家间的复活交互
    checkReviveInteraction() {
        if (!this.player1 || !this.player2) return;
        
        // 添加调试信息
        const p1Dead = this.player1.isDead;
        const p2Dead = this.player2.isDead;
        
        // 玩家1复活玩家2
        if (!p1Dead && p2Dead) {
            const distance = Phaser.Math.Distance.Between(
                this.player1.x, this.player1.y,
                this.player2.x, this.player2.y
            );
            
            if (distance <= this.player1.reviveRange) {
                console.log(`玩家1尝试复活玩家2，距离: ${distance.toFixed(2)}`);
                this.player1.attemptRevive(this.player2);
            }
        }
        
        // 玩家2复活玩家1
        if (!p2Dead && p1Dead) {
            const distance = Phaser.Math.Distance.Between(
                this.player2.x, this.player2.y,
                this.player1.x, this.player1.y
            );
            
            if (distance <= this.player2.reviveRange) {
                console.log(`玩家2尝试复活玩家1，距离: ${distance.toFixed(2)}`);
                this.player2.attemptRevive(this.player1);
            }
        }
    }
    
    // 更新玩家状态HUD显示
    updatePlayerStatusHUD() {
        if (typeof updateHUD === 'function') {
            updateHUD({
                player1Status: this.player1 && !this.player1.isDead ? 'alive' : 'dead',
                player2Status: this.player2 && !this.player2.isDead ? 'alive' : 'dead'
            });
        }
    }
    
    // 获取最前面的玩家用于距离计算和摄像头跟踪
    getFrontmostPlayer() {
        if (!this.player1 || !this.player2) {
            return this.player1 || this.player2 || { x: 0 };
        }
        
        // 如果其中一个玩家死亡，优先跟踪活着的玩家
        if (this.player1.isDead && !this.player2.isDead) {
            return this.player2;
        }
        if (this.player2.isDead && !this.player1.isDead) {
            return this.player1;
        }
        
        // 两个玩家都活着或都死亡时，跟踪最前面的
        return this.player1.x >= this.player2.x ? this.player1 : this.player2;
    }
    
    // 检查游戏结束条件
    checkGameOverConditions() {
        // 检查掉落死亡
        if (this.player1 && this.player1.y > this.cameras.main.height + 100) {
            if (!this.player1.isDead) {
                this.player1.die();
            }
        }
        
        if (this.player2 && this.player2.y > this.cameras.main.height + 100) {
            if (!this.player2.isDead) {
                this.player2.die();
            }
        }
        
        // 游戏结束条件：两个玩家都死亡
        const bothPlayersDead = (!this.player1 || this.player1.isDead) && 
                               (!this.player2 || this.player2.isDead);
        
        if (bothPlayersDead) {
            this.gameOverHandler();
        }
    }
    
    updateWorld() {
        const cameraX = this.cameras.main.scrollX;
        
        if (cameraX + this.cameras.main.width > this.lastPlatformX - 1000) {
            this.generateMoreWorld();
        }
        
        this.gameSpeed = Math.min(300, 200 + this.distance * 0.1);
    }
    
    generateMoreWorld() {
        const startX = this.lastPlatformX;
        const endX = startX + 2000;
        
        for (let x = startX; x < endX; x += 100) {
            this.groundGroup.create(x, this.cameras.main.height - 50, 'ground')
                .setDisplaySize(100, 100);
        }
        
        const platformCount = Math.floor(2000 / this.platformSpawnRate);
        for (let i = 0; i < platformCount; i++) {
            const x = startX + i * this.platformSpawnRate + Math.random() * 100;
            const y = this.cameras.main.height - 150 - Math.random() * 250;
            this.createPlatform(x, y);
        }
        
        this.lastPlatformX = endX;
    }
    
    createPlatform(x, y) {
        const platform = this.platforms.create(x, y, 'platform');
        platform.setDisplaySize(120, 20);
        platform.body.setSize(120, 20);
        
        // 大幅增加平台上金币的生成概率，生成多个金币
        const coinChance = Math.random();
        if (coinChance < 0.8) { // 80%概率生成金币
            // 生成2-4个金币在平台上
            const coinCount = Phaser.Math.Between(2, 4);
            for (let i = 0; i < coinCount; i++) {
                const coinX = x - 40 + (i * 30); // 在平台上均匀分布
                const coinY = y - 20; // 直接放在平台上方，不随机
                const coin = this.createCoin(coinX, coinY);
                this.coins.add(coin);
            }
        }
        
        if (Math.random() < 0.1) {
            const wall = this.createWall(x + 60, y - 100);
            this.walls.add(wall);
        }
        
        return platform;
    }
    
    createCoin(x, y) {
        const coin = this.physics.add.sprite(x, y, 'coin');
        coin.setDisplaySize(20, 20);
        coin.body.setSize(16, 16);
        coin.setCollideWorldBounds(false);
        
        // 完全禁用物理影响，让金币悬浮
        coin.body.setGravityY(-800); // 抵消场景重力
        coin.body.setImmovable(true); // 让金币不可移动
        coin.body.setVelocity(0, 0); // 确保金币静止
        coin.body.moves = false; // 完全禁用移动
        
        // 添加轻微的上下浮动和旋转动画
        coin.floatOffset = Math.random() * Math.PI * 2; // 随机起始偏移
        coin.initialY = y; // 保存初始Y位置
        
        return coin;
    }
    
    createWall(x, y) {
        const wall = this.walls.create(x, y, 'wall');
        wall.setDisplaySize(20, 100);
        wall.body.setSize(20, 100);
        return wall;
    }
    
    spawnObjects() {
        const cameraX = this.cameras.main.scrollX;
        const spawnX = cameraX + this.cameras.main.width + 100;
        
        // 生成障碍物
        if (Math.random() < 0.015) {
            this.spawnObstacle(spawnX);
        }
        
        // 生成道具
        if (Math.random() < 0.008) {
            this.spawnPowerUp(spawnX);
        }
        
        // 移除独立的金币生成系统，金币将只在平台上生成
    }
    
    spawnObstacle(x) {
        const y = this.cameras.main.height - 140;
        
        // 30%概率生成低障碍物，可以通过滑铲穿过
        const isLowObstacle = Math.random() < 0.3;
        
        if (isLowObstacle) {
            // 低障碍物 - 25像素高，可以滑铲穿过
            const obstacle = this.obstacles.create(x, this.cameras.main.height - 112.5, 'lowObstacle');
            obstacle.setDisplaySize(40, 25);
            obstacle.body.setSize(40, 25);
        } else {
            // 普通障碍物 - 需要跳跃
            const obstacle = this.obstacles.create(x, y, 'obstacle');
            obstacle.setDisplaySize(40, 40);
            obstacle.body.setSize(40, 40);
        }
    }
    
    spawnPowerUp(x) {
        const y = this.cameras.main.height - 200 - Math.random() * 100;
        const powerup = this.powerups.create(x, y, 'powerup');
        powerup.setDisplaySize(24, 24);
        powerup.body.setSize(20, 20);
        
        powerup.update = function() {
            this.rotation += 0.05;
            this.y += Math.sin(this.scene.time.now * 0.003) * 0.3;
        };
    }
    
    cleanupObjects() {
        const cameraX = this.cameras.main.scrollX;
        const cleanupX = cameraX - 200;
        
        [this.platforms, this.obstacles, this.coins, this.walls, this.powerups].forEach(group => {
            if (group && group.children) {
                group.children.entries.forEach(obj => {
                    if (obj.x < cleanupX) {
                        obj.destroy();
                    }
                });
            }
        });
    }
    
    collectCoin(player, coin) {
        this.effectSystem.createCoinCollectEffect(coin.x, coin.y);
        coin.destroy();
        
        this.coinsCollected += 1;
        this.score += 10;
        
        // 播放金币收集音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('coin');
        }
        
        this.game.events.emit('coin-collected', this.coinsCollected);
        this.game.events.emit('score-update', this.score);
    }
    
    collectPowerUp(player, powerup) {
        this.effectSystem.createPowerUpEffect(powerup.x, powerup.y);
        powerup.destroy();
        
        this.player.activatePowerUp('speed', 5000);
        this.score += 50;
        
        // 播放能力增强音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('powerup');
        }
        
        this.game.events.emit('score-update', this.score);
    }
    
    hitObstacle(player, obstacle) {
        // 如果玩家已经死亡或无敌，不处理碰撞
        if (player.isDead || (player.powerUps && player.powerUps.invincible && player.powerUps.invincible.active)) {
            return;
        }
        
        this.effectSystem.createHitEffect(obstacle.x, obstacle.y);
        
        // 播放撞击音效
        if (window.audioSystem) {
            window.audioSystem.playSFX('hit');
        }
        
        // 让玩家死亡而不是直接游戏结束
        player.die();
    }
    
    handleWallCollision(player, wall) {
        if (player.isWallRunning) return;
        
        if (this.cursors.up.isDown && player.body.touching.right) {
            player.startWallRun('right');
        } else if (this.cursors.up.isDown && player.body.touching.left) {
            player.startWallRun('left');
        }
    }
    
    showFloatingText(x, y, text, color) {
        const textObj = this.add.text(x, y, text, {
            fontSize: '16px',
            fill: `#${color.toString(16).padStart(6, '0')}`,
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 2
        });
        
        this.tweens.add({
            targets: textObj,
            y: y - 50,
            alpha: 0,
            duration: 1500,
            ease: 'Power2',
            onComplete: () => textObj.destroy()
        });
    }
    
    updateGame() {
        if (!this.gameStarted || this.gameOver) return;
        
        this.distance += this.gameSpeed * 0.01;
    }
    
    increaseScore() {
        if (!this.gameStarted || this.gameOver) return;
        
        this.score += Math.floor(this.distance * 0.1);
        this.game.events.emit('score-update', this.score);
    }
    
    gameOverHandler() {
        if (this.gameOver) return;
        
        this.gameOver = true;
        this.gameStarted = false;
        
        this.player.body.setVelocity(0);
        this.physics.pause();
        
        this.cameras.main.shake(500, 0.02);
        
        // 延迟显示游戏结束界面，让震动效果完成
        this.time.delayedCall(600, () => {
            // 调用HTML中的showGameOver函数
            if (window.showGameOver) {
                window.showGameOver({
                    score: this.score,
                    coins: this.coinsCollected,
                    distance: this.distance
                });
            }
        });
        
        this.game.events.emit('game-over');
    }
    
    shutdown() {
        console.log('GameScene shutting down...');
        
        // 恢复物理系统（关键！）
        if (this.physics && this.physics.world) {
            this.physics.resume();
        }
        
        // 重置游戏状态
        this.gameOver = false;
        this.gameStarted = false;
        
        // 清理输入系统
        if (this.input && this.input.keyboard) {
            this.input.keyboard.removeAllKeys(true);
        }
        
        // 清理特效系统
        if (this.effectSystem) {
            this.effectSystem.destroy();
            this.effectSystem = null;
        }
        
        // 清理教学系统
        if (this.tutorialSystem) {
            this.tutorialSystem = null;
        }
        
        // 清理引用
        this.player = null;
        this.cursors = null;
        this.wasd = null;
        this.spaceKey = null;
        this.shiftKey = null;
        
        console.log('GameScene shutdown complete - Physics resumed, states reset');
    }
    
}