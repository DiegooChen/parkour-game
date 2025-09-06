class UpgradeSystem {
    constructor(gameInstance) {
        this.game = gameInstance;
        this.upgrades = {
            speed: {
                name: '速度提升',
                description: '增加跑步速度',
                baseCost: 100,
                level: 1,
                maxLevel: 10,
                costMultiplier: 1.5,
                effectPerLevel: 0.15
            },
            jumpPower: {
                name: '跳跃力',
                description: '增加跳跃高度',
                baseCost: 150,
                level: 1,
                maxLevel: 8,
                costMultiplier: 1.6,
                effectPerLevel: 0.12
            },
            dashCooldown: {
                name: '冲刺冷却',
                description: '减少冲刺冷却时间',
                baseCost: 200,
                level: 1,
                maxLevel: 6,
                costMultiplier: 1.8,
                effectPerLevel: 0.1
            },
            wallRunTime: {
                name: '墙跑时间',
                description: '延长墙跑持续时间',
                baseCost: 250,
                level: 1,
                maxLevel: 5,
                costMultiplier: 2.0,
                effectPerLevel: 0.2
            },
            coinMultiplier: {
                name: '金币奖励',
                description: '增加金币收集倍数',
                baseCost: 300,
                level: 1,
                maxLevel: 5,
                costMultiplier: 2.5,
                effectPerLevel: 0.25
            },
            magnetRange: {
                name: '磁力范围',
                description: '增加金币吸引范围',
                baseCost: 180,
                level: 1,
                maxLevel: 7,
                costMultiplier: 1.7,
                effectPerLevel: 0.3
            }
        };
        
        this.loadUpgrades();
        this.createShopInterface();
    }
    
    loadUpgrades() {
        const saved = localStorage.getItem('parkour-upgrades');
        if (saved) {
            const savedData = JSON.parse(saved);
            Object.keys(savedData).forEach(key => {
                if (this.upgrades[key]) {
                    this.upgrades[key].level = savedData[key] || 1;
                }
            });
        }
    }
    
    saveUpgrades() {
        const saveData = {};
        Object.keys(this.upgrades).forEach(key => {
            saveData[key] = this.upgrades[key].level;
        });
        localStorage.setItem('parkour-upgrades', JSON.stringify(saveData));
    }
    
    getUpgradeCost(upgradeType) {
        const upgrade = this.upgrades[upgradeType];
        if (!upgrade) return 0;
        
        return Math.floor(upgrade.baseCost * Math.pow(upgrade.costMultiplier, upgrade.level - 1));
    }
    
    canPurchaseUpgrade(upgradeType) {
        const upgrade = this.upgrades[upgradeType];
        if (!upgrade || upgrade.level >= upgrade.maxLevel) return false;
        
        const cost = this.getUpgradeCost(upgradeType);
        return this.game.gameData.totalCoins >= cost;
    }
    
    purchaseUpgrade(upgradeType) {
        if (!this.canPurchaseUpgrade(upgradeType)) return false;
        
        const cost = this.getUpgradeCost(upgradeType);
        this.game.gameData.totalCoins -= cost;
        this.upgrades[upgradeType].level += 1;
        
        this.saveUpgrades();
        this.updateShopInterface();
        
        localStorage.setItem('parkour-coins', this.game.gameData.totalCoins.toString());
        
        return true;
    }
    
    getUpgradeEffect(upgradeType) {
        const upgrade = this.upgrades[upgradeType];
        if (!upgrade) return 1;
        
        return 1 + (upgrade.level - 1) * upgrade.effectPerLevel;
    }
    
    createShopInterface() {
        const shopHTML = `
            <div id="shop-overlay" class="ui-element" style="display: none; width: 100%; height: 100%; background: rgba(0,0,0,0.9); justify-content: center; align-items: center;">
                <div id="shop-content" style="background: linear-gradient(135deg, #2C3E50, #34495E); border-radius: 15px; padding: 30px; max-width: 800px; max-height: 80%; overflow-y: auto; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h2 style="color: #FFD700; font-size: 36px; margin: 0; text-shadow: 2px 2px 4px rgba(0,0,0,0.5);">角色升级商店</h2>
                        <p id="shop-coins" style="color: #4ECDC4; font-size: 20px; margin: 10px 0;">金币: 0</p>
                    </div>
                    <div id="upgrade-list" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 20px;">
                        ${this.createUpgradeItems()}
                    </div>
                    <div style="text-align: center; margin-top: 30px;">
                        <button onclick="closeShop()" class="menu-button" style="background: linear-gradient(45deg, #E74C3C, #C0392B);">关闭商店</button>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('ui-overlay').insertAdjacentHTML('beforeend', shopHTML);
        this.updateShopInterface();
    }
    
    createUpgradeItems() {
        let html = '';
        
        Object.keys(this.upgrades).forEach(key => {
            const upgrade = this.upgrades[key];
            const cost = this.getUpgradeCost(key);
            const isMaxed = upgrade.level >= upgrade.maxLevel;
            const canBuy = this.canPurchaseUpgrade(key);
            
            html += `
                <div class="upgrade-item" style="background: linear-gradient(135deg, #3498DB, #2980B9); border-radius: 10px; padding: 20px; border: 2px solid ${canBuy && !isMaxed ? '#27AE60' : '#7F8C8D'};">
                    <h3 style="color: #FFFFFF; margin: 0 0 10px 0; font-size: 20px;">${upgrade.name}</h3>
                    <p style="color: #BDC3C7; margin: 0 0 15px 0; font-size: 14px;">${upgrade.description}</p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <span style="color: #F39C12; font-weight: bold;">等级: ${upgrade.level}/${upgrade.maxLevel}</span>
                        <span style="color: #E74C3C; font-weight: bold;">${isMaxed ? '已满级' : cost + ' 金币'}</span>
                    </div>
                    <div style="background: rgba(0,0,0,0.2); border-radius: 5px; height: 8px; margin-bottom: 15px;">
                        <div style="background: linear-gradient(90deg, #27AE60, #2ECC71); height: 100%; border-radius: 5px; width: ${(upgrade.level / upgrade.maxLevel) * 100}%;"></div>
                    </div>
                    <button onclick="purchaseUpgrade('${key}')" 
                            class="menu-button" 
                            style="width: 100%; background: ${canBuy && !isMaxed ? 'linear-gradient(45deg, #27AE60, #2ECC71)' : 'linear-gradient(45deg, #7F8C8D, #95A5A6)'}; ${!canBuy || isMaxed ? 'cursor: not-allowed;' : ''}"
                            ${!canBuy || isMaxed ? 'disabled' : ''}>
                        ${isMaxed ? '已满级' : (canBuy ? '购买升级' : '金币不足')}
                    </button>
                </div>
            `;
        });
        
        return html;
    }
    
    updateShopInterface() {
        const shopCoins = document.getElementById('shop-coins');
        if (shopCoins) {
            shopCoins.textContent = `金币: ${this.game.gameData.totalCoins}`;
        }
        
        const upgradeList = document.getElementById('upgrade-list');
        if (upgradeList) {
            upgradeList.innerHTML = this.createUpgradeItems();
        }
    }
    
    showShop() {
        this.updateShopInterface();
        document.getElementById('shop-overlay').style.display = 'flex';
    }
    
    hideShop() {
        document.getElementById('shop-overlay').style.display = 'none';
    }
}

class SkinSystem {
    constructor(gameInstance) {
        this.game = gameInstance;
        this.skins = {
            default: {
                name: '默认角色',
                cost: 0,
                unlocked: true,
                color: '#FF6B6B',
                description: '经典的跑酷英雄'
            },
            ninja: {
                name: '忍者',
                cost: 500,
                unlocked: false,
                color: '#2C3E50',
                description: '敏捷如风的暗夜忍者'
            },
            robot: {
                name: '机器人',
                cost: 800,
                unlocked: false,
                color: '#3498DB',
                description: '科技感十足的机械战士'
            },
            fire: {
                name: '火焰战士',
                cost: 1200,
                unlocked: false,
                color: '#E74C3C',
                description: '烈火燃烧的勇士'
            },
            ice: {
                name: '冰霜法师',
                cost: 1000,
                unlocked: false,
                color: '#3498DB',
                description: '掌控寒冰的法师'
            },
            golden: {
                name: '黄金英雄',
                cost: 2000,
                unlocked: false,
                color: '#F1C40F',
                description: '传说中的黄金英雄'
            }
        };
        
        this.loadSkins();
        this.createSkinShop();
    }
    
    loadSkins() {
        const unlockedSkins = JSON.parse(localStorage.getItem('parkour-skins') || '["default"]');
        unlockedSkins.forEach(skinId => {
            if (this.skins[skinId]) {
                this.skins[skinId].unlocked = true;
            }
        });
        
        this.currentSkin = localStorage.getItem('parkour-current-skin') || 'default';
    }
    
    saveSkins() {
        const unlockedSkins = Object.keys(this.skins).filter(key => this.skins[key].unlocked);
        localStorage.setItem('parkour-skins', JSON.stringify(unlockedSkins));
        localStorage.setItem('parkour-current-skin', this.currentSkin);
    }
    
    purchaseSkin(skinId) {
        const skin = this.skins[skinId];
        if (!skin || skin.unlocked) return false;
        
        if (this.game.gameData.totalCoins >= skin.cost) {
            this.game.gameData.totalCoins -= skin.cost;
            skin.unlocked = true;
            
            this.saveSkins();
            localStorage.setItem('parkour-coins', this.game.gameData.totalCoins.toString());
            
            return true;
        }
        
        return false;
    }
    
    selectSkin(skinId) {
        if (this.skins[skinId] && this.skins[skinId].unlocked) {
            this.currentSkin = skinId;
            this.saveSkins();
            return true;
        }
        return false;
    }
    
    createSkinShop() {
        const skinShopHTML = `
            <div id="skin-shop-overlay" class="ui-element" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.9); justify-content: center; align-items: center; z-index: 2000;">
                <div style="background: linear-gradient(135deg, #8E44AD, #9B59B6); border-radius: 20px; padding: 40px; width: 95%; max-width: 1200px; max-height: 90%; overflow-y: auto; box-shadow: 0 15px 40px rgba(0,0,0,0.6); position: relative;">
                    
                    <!-- 关闭按钮 - 右上角 -->
                    <button onclick="closeSkinShop()" style="position: absolute; top: 15px; right: 20px; background: rgba(231, 76, 60, 0.9); border: none; border-radius: 50%; width: 40px; height: 40px; color: white; font-size: 24px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.3s ease;" onmouseover="this.style.background='rgba(231, 76, 60, 1)'; this.style.transform='scale(1.1)'" onmouseout="this.style.background='rgba(231, 76, 60, 0.9)'; this.style.transform='scale(1)'">×</button>
                    
                    <div style="text-align: center; margin-bottom: 40px;">
                        <h2 style="color: #FFD700; font-size: 42px; margin: 0 0 15px 0; text-shadow: 3px 3px 6px rgba(0,0,0,0.7); font-family: 'Arial', sans-serif;">🎨 角色皮肤商店</h2>
                        <div style="background: rgba(255,255,255,0.1); border-radius: 25px; padding: 15px; display: inline-block;">
                            <p id="skin-shop-coins" style="color: #4ECDC4; font-size: 24px; margin: 0; font-weight: bold;">💰 金币: 0</p>
                        </div>
                    </div>
                    
                    <div id="skin-list" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 25px; margin-bottom: 30px;">
                        ${this.createSkinItems()}
                    </div>
                    
                    <div style="text-align: center; border-top: 2px solid rgba(255,255,255,0.2); padding-top: 25px;">
                        <p style="color: rgba(255,255,255,0.8); margin-bottom: 20px; font-size: 16px;">💡 提示：收集金币来解锁更多炫酷皮肤！</p>
                        <button onclick="closeSkinShop()" class="menu-button" style="background: linear-gradient(45deg, #E74C3C, #C0392B); font-size: 18px; padding: 15px 40px; margin: 0 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.3);">🚪 关闭商店</button>
                        <button onclick="showSettings()" class="menu-button" style="background: linear-gradient(45deg, #3498DB, #2980B9); font-size: 18px; padding: 15px 40px; margin: 0 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.3);">⚡ 能力升级</button>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('ui-overlay').insertAdjacentHTML('beforeend', skinShopHTML);
    }
    
    createSkinItems() {
        let html = '';
        
        Object.keys(this.skins).forEach(key => {
            const skin = this.skins[key];
            const isSelected = this.currentSkin === key;
            const canBuy = !skin.unlocked && this.game.gameData.totalCoins >= skin.cost;
            
            html += `
                <div style="background: linear-gradient(135deg, ${skin.color}, ${this.darkenColor(skin.color)}); border-radius: 15px; padding: 25px; border: 4px solid ${isSelected ? '#FFD700' : (skin.unlocked ? '#27AE60' : '#7F8C8D')}; position: relative; transition: all 0.3s ease; box-shadow: 0 8px 25px rgba(0,0,0,0.3);" onmouseover="this.style.transform='translateY(-5px)'; this.style.boxShadow='0 12px 35px rgba(0,0,0,0.4)'" onmouseout="this.style.transform='translateY(0px)'; this.style.boxShadow='0 8px 25px rgba(0,0,0,0.3)'">
                    
                    ${isSelected ? '<div style="position: absolute; top: -15px; right: -15px; background: linear-gradient(45deg, #FFD700, #FFA500); color: #000; border-radius: 50%; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; box-shadow: 0 4px 15px rgba(255,215,0,0.4);">✓</div>' : ''}
                    
                    <div style="background: linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.85)); border-radius: 50%; width: 100px; height: 100px; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; font-size: 50px; box-shadow: inset 0 4px 15px rgba(0,0,0,0.2);">
                        ${this.getSkinEmoji(key)}
                    </div>
                    
                    <h3 style="color: #FFFFFF; margin: 0 0 10px 0; font-size: 22px; text-align: center; text-shadow: 2px 2px 4px rgba(0,0,0,0.7);">${skin.name}</h3>
                    <p style="color: #F8F9FA; margin: 0 0 20px 0; font-size: 14px; text-align: center; line-height: 1.4; text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">${skin.description}</p>
                    
                    <div style="text-align: center;">
                        ${skin.unlocked ? 
                            (isSelected ? 
                                '<div style="background: linear-gradient(45deg, #FFD700, #FFA500); color: #000; padding: 12px 25px; border-radius: 25px; font-weight: bold; font-size: 16px; box-shadow: 0 4px 15px rgba(255,215,0,0.3);">⭐ 当前使用</div>' :
                                `<button onclick="selectSkin('${key}')" class="menu-button" style="background: linear-gradient(45deg, #27AE60, #2ECC71); font-size: 16px; padding: 12px 25px; width: 100%; box-shadow: 0 4px 15px rgba(46,204,113,0.3);">🎯 选择皮肤</button>`
                            ) : 
                            `<div style="margin-bottom: 15px;">
                                <div style="color: #FFD700; font-weight: bold; font-size: 18px; margin-bottom: 8px;">💰 ${skin.cost} 金币</div>
                                <div style="background: rgba(255,255,255,0.1); border-radius: 10px; padding: 8px; margin-bottom: 10px;">
                                    <div style="background: ${canBuy ? 'linear-gradient(90deg, #27AE60, #2ECC71)' : 'linear-gradient(90deg, #7F8C8D, #95A5A6)'}; height: 6px; border-radius: 3px; width: ${Math.min(100, (this.game.gameData.totalCoins / skin.cost) * 100)}%;"></div>
                                </div>
                             </div>
                             <button onclick="purchaseSkin('${key}')" class="menu-button" style="background: ${canBuy ? 'linear-gradient(45deg, #3498DB, #2980B9)' : 'linear-gradient(45deg, #7F8C8D, #95A5A6)'}; ${!canBuy ? 'cursor: not-allowed; opacity: 0.7;' : ''} font-size: 16px; padding: 12px 25px; width: 100%; box-shadow: 0 4px 15px rgba(0,0,0,0.2);" ${!canBuy ? 'disabled' : ''}>${canBuy ? '🛒 购买皮肤' : '💸 金币不足'}</button>`
                        }
                    </div>
                </div>
            `;
        });
        
        return html;
    }
    
    // 获取皮肤对应的表情符号
    getSkinEmoji(skinId) {
        const emojiMap = {
            'default': '🧑',
            'ninja': '🥷',
            'robot': '🤖',
            'fire': '🔥',
            'ice': '❄️',
            'golden': '👑'
        };
        return emojiMap[skinId] || '🧑';
    }
    
    darkenColor(color) {
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0,2), 16) - 30);
        const g = Math.max(0, parseInt(hex.substr(2,2), 16) - 30);
        const b = Math.max(0, parseInt(hex.substr(4,2), 16) - 30);
        
        return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
    }
    
    updateSkinShop() {
        const skinShopCoins = document.getElementById('skin-shop-coins');
        if (skinShopCoins) {
            skinShopCoins.textContent = `金币: ${this.game.gameData.totalCoins}`;
        }
        
        const skinList = document.getElementById('skin-list');
        if (skinList) {
            skinList.innerHTML = this.createSkinItems();
        }
    }
    
    showSkinShop() {
        this.updateSkinShop();
        document.getElementById('skin-shop-overlay').style.display = 'flex';
    }
    
    hideSkinShop() {
        document.getElementById('skin-shop-overlay').style.display = 'none';
    }
}

window.upgradeSystem = null;
window.skinSystem = null;

function initUpgradeSystem() {
    if (parkourGame) {
        window.upgradeSystem = new UpgradeSystem(parkourGame);
        window.skinSystem = new SkinSystem(parkourGame);
    }
}

function showShop() {
    if (!window.upgradeSystem) initUpgradeSystem();
    window.upgradeSystem.showShop();
}

function closeShop() {
    if (window.upgradeSystem) {
        window.upgradeSystem.hideShop();
    }
}

function purchaseUpgrade(upgradeType) {
    if (window.upgradeSystem) {
        const success = window.upgradeSystem.purchaseUpgrade(upgradeType);
        if (success) {
            console.log(`成功购买 ${upgradeType} 升级!`);
        } else {
            console.log('购买失败!');
        }
    }
}

function showSkinShop() {
    if (!window.skinSystem) initUpgradeSystem();
    window.skinSystem.showSkinShop();
}

function closeSkinShop() {
    if (window.skinSystem) {
        window.skinSystem.hideSkinShop();
    }
}

function purchaseSkin(skinId) {
    if (window.skinSystem) {
        const success = window.skinSystem.purchaseSkin(skinId);
        if (success) {
            window.skinSystem.updateSkinShop();
            console.log(`成功购买皮肤: ${skinId}!`);
        } else {
            console.log('购买失败!');
        }
    }
}

function selectSkin(skinId) {
    if (window.skinSystem) {
        const success = window.skinSystem.selectSkin(skinId);
        if (success) {
            window.skinSystem.updateSkinShop();
            console.log(`选择皮肤: ${skinId}!`);
        }
    }
}