class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }
    
    preload() {
        this.createLoadingBar();
        
        // 创建简单的蓝色天空纹理作为备用
        this.load.image('sky', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAI9jU77zgAAAABJRU5ErkJggg==');
        
        console.log('MenuScene preload started');
        this.createSimpleAssets();
        console.log('MenuScene assets creation completed');
    }
    
    createLoadingBar() {
        const loadingBar = this.add.graphics();
        const progressBar = this.add.graphics();
        
        loadingBar.fillStyle(0x222222);
        loadingBar.fillRect(312, 250, 400, 32);
        
        this.load.on('progress', (percentage) => {
            progressBar.clear();
            progressBar.fillStyle(0xFFD700);
            progressBar.fillRect(320, 258, 384 * percentage, 16);
        });
        
        this.load.on('complete', () => {
            loadingBar.destroy();
            progressBar.destroy();
        });
    }
    
    createSimpleAssets() {
        console.log('Creating simple assets...');
        
        // 使用 load.image 和 data URL 的方式加载纹理
        this.load.image('ground', this.createGroundTexture());
        this.load.image('player', this.createPlayerTexture());
        this.load.image('coin', this.createCoinTexture());
        this.load.image('obstacle', this.createObstacleTexture());
        this.load.image('platform', this.createPlatformTexture());
        this.load.image('wall', this.createWallTexture());
        this.load.image('powerup', this.createPowerUpTexture());
        
        console.log('All textures queued for loading');
        
        // 添加加载完成监听器
        this.load.on('complete', () => {
            console.log('All assets loaded successfully');
            console.log('Available textures:', this.textures.list);
        });
        
        this.load.on('loaderror', (file) => {
            console.error('Failed to load asset:', file.key);
        });
    }
    
    createGroundTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 100;
        const ctx = canvas.getContext('2d');
        
        const gradient = ctx.createLinearGradient(0, 0, 0, 100);
        gradient.addColorStop(0, '#8B4513');
        gradient.addColorStop(1, '#654321');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 100, 100);
        
        for (let i = 0; i < 20; i++) {
            ctx.fillStyle = '#A0522D';
            ctx.fillRect(Math.random() * 100, Math.random() * 100, 3, 3);
        }
        
        return canvas.toDataURL();
    }
    
    createPlayerTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        
        // 创建一个更明显的角色，便于调试
        ctx.fillStyle = '#FF0000'; // 红色头部
        ctx.beginPath();
        ctx.arc(16, 12, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#00FF00'; // 绿色身体
        ctx.fillRect(8, 16, 16, 20);
        
        ctx.fillStyle = '#0000FF'; // 蓝色腿部
        ctx.fillRect(10, 36, 6, 12);
        ctx.fillRect(16, 36, 6, 12);
        
        ctx.fillStyle = '#FFFF00'; // 黄色手臂
        ctx.fillRect(4, 20, 8, 16);
        ctx.fillRect(20, 20, 8, 16);
        
        // 添加边框使其更明显
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, 32, 48);
        
        console.log('Player texture created');
        return canvas.toDataURL();
    }
    
    createCoinTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 20;
        canvas.height = 20;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(10, 10, 9, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(10, 10, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('$', 10, 15);
        
        return canvas.toDataURL();
    }
    
    createObstacleTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(0, 0, 40, 40);
        
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(5, 5);
        ctx.lineTo(35, 35);
        ctx.moveTo(35, 5);
        ctx.lineTo(5, 35);
        ctx.stroke();
        
        return canvas.toDataURL();
    }
    
    createPlatformTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 20;
        const ctx = canvas.getContext('2d');
        
        const gradient = ctx.createLinearGradient(0, 0, 0, 20);
        gradient.addColorStop(0, '#708090');
        gradient.addColorStop(1, '#2F4F4F');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 120, 20);
        
        ctx.strokeStyle = '#556B2F';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, 120, 20);
        
        return canvas.toDataURL();
    }
    
    createWallTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 20;
        canvas.height = 100;
        const ctx = canvas.getContext('2d');
        
        const gradient = ctx.createLinearGradient(0, 0, 20, 0);
        gradient.addColorStop(0, '#696969');
        gradient.addColorStop(1, '#A9A9A9');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 20, 100);
        
        for (let i = 0; i < 100; i += 20) {
            ctx.strokeStyle = '#2F2F2F';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(20, i);
            ctx.stroke();
        }
        
        return canvas.toDataURL();
    }
    
    createPowerUpTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#9400D3';
        ctx.beginPath();
        ctx.arc(12, 12, 11, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', 12, 18);
        
        return canvas.toDataURL();
    }
    
    create() {
        const centerX = this.cameras.main.width / 2;
        const centerY = this.cameras.main.height / 2;
        
        this.add.rectangle(0, 0, this.cameras.main.width * 2, this.cameras.main.height * 2, 0x87CEEB);
        
        this.tweens.add({
            targets: { value: 0 },
            value: 1,
            duration: 1000,
            onUpdate: (tween) => {
                const progress = tween.getValue();
                this.cameras.main.setAlpha(progress);
            }
        });
        
        // 不要自动启动GameScene，等待用户点击开始按钮
        console.log('MenuScene created, waiting for user input');
    }
}