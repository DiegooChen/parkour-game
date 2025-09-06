class ParkourGame {
    constructor() {
        this.config = {
            type: Phaser.AUTO,
            width: 1024,
            height: 576,
            parent: 'game-container',
            backgroundColor: '#87CEEB',
            physics: {
                default: 'arcade',
                arcade: {
                    gravity: { y: 800 },
                    debug: false
                }
            },
            scene: [MenuScene, GameScene]
        };
        
        this.game = new Phaser.Game(this.config);
        window.game = this.game;
        
        this.gameData = {
            score: 0,
            coins: 0,
            distance: 0,
            highScore: parseInt(localStorage.getItem('parkour-highscore') || '0'),
            totalCoins: parseInt(localStorage.getItem('parkour-coins') || '0'),
            playerUpgrades: JSON.parse(localStorage.getItem('parkour-upgrades') || '{}'),
            currentSkin: localStorage.getItem('parkour-skin') || 'default'
        };
        
        this.initUpgrades();
        this.setupEventListeners();
    }
    
    initUpgrades() {
        const defaultUpgrades = {
            speed: 1,
            jumpPower: 1,
            dashCooldown: 1,
            wallRunTime: 1,
            coinMultiplier: 1
        };
        
        this.gameData.playerUpgrades = { ...defaultUpgrades, ...this.gameData.playerUpgrades };
    }
    
    setupEventListeners() {
        this.game.events.on('score-update', (score) => {
            this.gameData.score = score;
            this.updateHUD();
        });
        
        this.game.events.on('coin-collected', (coins) => {
            this.gameData.coins = coins;
            this.gameData.totalCoins = coins;
            this.updateHUD();
        });
        
        this.game.events.on('distance-update', (distance) => {
            this.gameData.distance = distance;
            this.updateHUD();
        });
        
        this.game.events.on('game-over', () => {
            this.handleGameOver();
        });
    }
    
    updateHUD() {
        document.getElementById('score').textContent = `得分: ${this.gameData.score}`;
        document.getElementById('coins').textContent = `金币: ${this.gameData.coins}`;
        document.getElementById('distance').textContent = `距离: ${Math.floor(this.gameData.distance)}m`;
    }
    
    handleGameOver() {
        // 保存分数到排行榜
        const gameData = {
            score: this.gameData.score,
            coins: this.gameData.coins,
            distance: this.gameData.distance
        };
        
        const isNewRecord = window.saveScoreToLeaderboard ? window.saveScoreToLeaderboard(gameData) : false;
        
        if (this.gameData.score > this.gameData.highScore) {
            this.gameData.highScore = this.gameData.score;
            localStorage.setItem('parkour-highscore', this.gameData.highScore.toString());
        }
        
        localStorage.setItem('parkour-coins', this.gameData.totalCoins.toString());
        
        // 显示新记录消息
        if (isNewRecord) {
            setTimeout(() => {
                if (window.showCustomAlert) {
                    window.showCustomAlert('你创造了新的最高分记录！\n\n你的分数已保存到排行榜中。', '恭喜！', '🎉');
                } else {
                    alert('🎉 恭喜！你创造了新的最高分记录！🎉\n\n你的分数已保存到排行榜中。');
                }
            }, 1000);
        }
        
        setTimeout(() => {
            document.getElementById('start-menu').style.display = 'flex';
            document.getElementById('hud').style.display = 'none';
        }, 2000);
    }
    
    saveUpgrades() {
        localStorage.setItem('parkour-upgrades', JSON.stringify(this.gameData.playerUpgrades));
    }
    
    getUpgradeLevel(upgradeType) {
        return this.gameData.playerUpgrades[upgradeType] || 1;
    }
    
    purchaseUpgrade(upgradeType, cost) {
        if (this.gameData.totalCoins >= cost) {
            this.gameData.totalCoins -= cost;
            this.gameData.playerUpgrades[upgradeType] = (this.gameData.playerUpgrades[upgradeType] || 1) + 1;
            this.saveUpgrades();
            localStorage.setItem('parkour-coins', this.gameData.totalCoins.toString());
            return true;
        }
        return false;
    }
}

let parkourGame;

window.addEventListener('load', () => {
    parkourGame = new ParkourGame();
    
    // 应用已保存的难度设置
    applyDifficultySettings();
    
    // 初始化音频系统
    if (window.audioSystem) {
        // 在用户第一次交互时初始化音频
        const initAudio = async () => {
            try {
                await window.audioSystem.initialize();
                console.log('AudioSystem initialized successfully');
            } catch (error) {
                console.error('Failed to initialize AudioSystem:', error);
            }
        };
        
        // 监听用户的第一次交互来初始化音频
        const handleFirstInteraction = () => {
            initAudio();
            document.removeEventListener('click', handleFirstInteraction);
            document.removeEventListener('keydown', handleFirstInteraction);
            document.removeEventListener('touchstart', handleFirstInteraction);
        };
        
        document.addEventListener('click', handleFirstInteraction);
        document.addEventListener('keydown', handleFirstInteraction);
        document.addEventListener('touchstart', handleFirstInteraction);
    }
});

function applyDifficultySettings() {
    const settings = JSON.parse(localStorage.getItem('parkour-difficulty-settings') || '{}');
    
    if (settings.jumpHeight) {
        window.GameConstants.PLAYER.JUMP_POWER = -settings.jumpHeight;
    }
    // 游戏速度可以在GameScene中动态应用
}

const GameConstants = {
    PLAYER: {
        SPEED: 300,
        JUMP_POWER: -650, // 增加跳跃力度
        DASH_POWER: 600,
        WALL_RUN_SPEED: 200,
        SLIDE_SPEED: 400,
        SIZE: {
            WIDTH: 32,
            HEIGHT: 48
        }
    },
    
    WORLD: {
        GROUND_HEIGHT: 100,
        CAMERA_FOLLOW_OFFSET: 300,
        SCROLL_SPEED: 200
    },
    
    UPGRADES: {
        SPEED: {
            name: '速度提升',
            baseCost: 100,
            multiplier: 1.2
        },
        JUMP: {
            name: '跳跃力',
            baseCost: 150,
            multiplier: 1.15
        },
        DASH: {
            name: '冲刺冷却',
            baseCost: 200,
            multiplier: 0.9
        }
    },
    
    COLLECTIBLES: {
        COIN_VALUE: 10,
        POWER_UP_DURATION: 5000
    }
};

// 使GameConstants全局可访问
window.GameConstants = GameConstants;