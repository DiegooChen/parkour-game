class TutorialSystem {
    constructor(gameScene) {
        this.scene = gameScene;
        this.currentStep = 0;
        this.tutorialActive = false;
        
        // 读取教学完成状态，添加调试信息
        const tutorialStatus = localStorage.getItem('parkour-tutorial-completed');
        this.tutorialCompleted = tutorialStatus === 'true';
        console.log('TutorialSystem: Tutorial status from localStorage:', tutorialStatus, '-> Completed:', this.tutorialCompleted);
        
        // **关键修复** - 确保场景物理系统正常运行
        if (this.scene && this.scene.physics) {
            this.scene.physics.resume();
            console.log('TutorialSystem: Ensured physics is resumed on construction');
        }
        
        this.tutorialSteps = [
            {
                title: "欢迎来到跑酷冒险！",
                description: "让我来教你如何控制角色",
                action: "continue",
                highlight: null
            },
            {
                title: "基本移动",
                description: "使用 ← → 方向键或 A D 键左右移动",
                action: "move",
                highlight: "movement"
            },
            {
                title: "跳跃技巧", 
                description: "按 ↑ 方向键、W 键或空格键跳跃",
                action: "jump",
                highlight: "jumping"
            },
            {
                title: "二段跳",
                description: "在空中再次按跳跃键进行二段跳！",
                action: "doublejump", 
                highlight: "jumping"
            },
            {
                title: "冲刺技能",
                description: "按住 Shift 键进行快速冲刺",
                action: "dash",
                highlight: "dashing"
            },
            {
                title: "滑铲动作",
                description: "按 ↓ 方向键或 S 键进行滑铲，可以穿过低障碍",
                action: "slide",
                highlight: "sliding"
            },
            {
                title: "墙跑技巧",
                description: "贴近墙壁时按住跳跃键可以墙跑！",
                action: "wallrun",
                highlight: "wallrunning"
            },
            {
                title: "收集金币",
                description: "收集金币来购买皮肤和升级能力！",
                action: "collect",
                highlight: "collecting"
            },
            {
                title: "教学完成！",
                description: "现在你可以开始真正的跑酷冒险了！祝你好运！",
                action: "complete",
                highlight: null
            }
        ];
        
        this.createTutorialUI();
    }
    
    createTutorialUI() {
        const tutorialHTML = `
            <div id="tutorial-overlay" class="ui-element" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 3000; justify-content: center; align-items: center;">
                <div id="tutorial-content" style="background: linear-gradient(135deg, #2C3E50, #34495E); border-radius: 20px; padding: 40px; max-width: 600px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.5); position: relative;">
                    
                    <div id="tutorial-step-indicator" style="position: absolute; top: -20px; left: 50%; transform: translateX(-50%); background: #3498DB; color: white; padding: 10px 20px; border-radius: 25px; font-weight: bold;">
                        步骤 <span id="current-step">1</span> / <span id="total-steps">${this.tutorialSteps.length}</span>
                    </div>
                    
                    <h2 id="tutorial-title" style="color: #FFD700; font-size: 32px; margin: 0 0 20px 0; text-shadow: 2px 2px 4px rgba(0,0,0,0.5);">教学开始</h2>
                    
                    <p id="tutorial-description" style="color: #FFFFFF; font-size: 18px; line-height: 1.6; margin-bottom: 30px;">准备学习跑酷技巧</p>
                    
                    <div id="tutorial-controls" style="background: rgba(255,255,255,0.1); border-radius: 15px; padding: 20px; margin: 20px 0;">
                        <div id="control-hints" style="color: #4ECDC4; font-size: 16px;">
                            <!-- 控制提示将在这里显示 -->
                        </div>
                    </div>
                    
                    <div id="tutorial-progress" style="background: rgba(255,255,255,0.1); border-radius: 10px; height: 8px; margin: 20px 0;">
                        <div id="progress-bar" style="background: linear-gradient(90deg, #3498DB, #2ECC71); height: 100%; border-radius: 10px; width: 0%; transition: width 0.5s ease;"></div>
                    </div>
                    
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <button id="skip-tutorial-btn" onclick="skipTutorial()" class="menu-button" style="background: linear-gradient(45deg, #7F8C8D, #95A5A6); font-size: 16px;">⏭️ 跳过教学</button>
                        
                        <div>
                            <button id="prev-step-btn" onclick="previousTutorialStep()" class="menu-button" style="background: linear-gradient(45deg, #E74C3C, #C0392B); font-size: 16px; margin-right: 10px; display: none;">⬅️ 上一步</button>
                            <button id="next-step-btn" onclick="nextTutorialStep()" class="menu-button" style="background: linear-gradient(45deg, #27AE60, #2ECC71); font-size: 16px;">下一步 ➡️</button>
                        </div>
                    </div>
                </div>
                
                <!-- 高亮提示框 -->
                <div id="tutorial-highlight" style="display: none; position: absolute; background: rgba(255, 215, 0, 0.2); border: 3px solid #FFD700; border-radius: 10px; pointer-events: none; animation: pulse 2s infinite;">
                </div>
            </div>
            
            <style>
                @keyframes pulse {
                    0% { box-shadow: 0 0 0 0 rgba(255, 215, 0, 0.7); }
                    70% { box-shadow: 0 0 0 20px rgba(255, 215, 0, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(255, 215, 0, 0); }
                }
                
                .tutorial-key {
                    display: inline-block;
                    background: linear-gradient(135deg, #34495E, #2C3E50);
                    color: #FFD700;
                    padding: 8px 12px;
                    margin: 0 5px;
                    border-radius: 8px;
                    font-weight: bold;
                    font-family: monospace;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.3);
                    border: 2px solid #FFD700;
                }
            </style>
        `;
        
        document.getElementById('ui-overlay').insertAdjacentHTML('beforeend', tutorialHTML);
    }
    
    startTutorial() {
        if (this.tutorialCompleted) {
            if (window.showCustomConfirm) {
                window.showCustomConfirm('你已经完成过教学了。要重新开始吗？', '重新开始教学', '🎓').then((restart) => {
                    if (restart) {
                        this.initiateTutorial();
                    }
                });
            } else {
                const restart = confirm('你已经完成过教学了。要重新开始吗？');
                if (restart) {
                    this.initiateTutorial();
                }
            }
            return;
        }
        
        this.initiateTutorial();
    }
    
    initiateTutorial() {
        this.tutorialActive = true;
        this.currentStep = 0;
        document.getElementById('tutorial-overlay').style.display = 'flex';
        this.updateTutorialStep();
        
        // 暂停游戏 - 只在确实需要时才暂停
        if (this.scene.gameStarted && this.scene.physics && !this.scene.physics.world.isPaused) {
            console.log('TutorialSystem: Pausing physics for tutorial');
            this.scene.physics.pause();
        }
    }
    
    updateTutorialStep() {
        const step = this.tutorialSteps[this.currentStep];
        
        document.getElementById('tutorial-title').textContent = step.title;
        document.getElementById('tutorial-description').textContent = step.description;
        document.getElementById('current-step').textContent = this.currentStep + 1;
        document.getElementById('total-steps').textContent = this.tutorialSteps.length;
        
        const progress = ((this.currentStep + 1) / this.tutorialSteps.length) * 100;
        document.getElementById('progress-bar').style.width = progress + '%';
        
        // 显示/隐藏按钮
        document.getElementById('prev-step-btn').style.display = this.currentStep > 0 ? 'inline-block' : 'none';
        document.getElementById('next-step-btn').textContent = this.currentStep === this.tutorialSteps.length - 1 ? '完成 ✅' : '下一步 ➡️';
        
        // 更新控制提示
        this.updateControlHints(step.action);
        
        // 高亮相关区域
        this.highlightElement(step.highlight);
    }
    
    updateControlHints(action) {
        const hintsElement = document.getElementById('control-hints');
        let hintsHTML = '';
        
        switch (action) {
            case 'move':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">🏃‍♂️ 移动控制</div>
                    <div><span class="tutorial-key">←</span><span class="tutorial-key">→</span> 或 <span class="tutorial-key">A</span><span class="tutorial-key">D</span> 左右移动</div>
                `;
                break;
            case 'jump':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">🦘 跳跃控制</div>
                    <div><span class="tutorial-key">↑</span> 或 <span class="tutorial-key">W</span> 或 <span class="tutorial-key">空格</span> 跳跃</div>
                `;
                break;
            case 'doublejump':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">🚀 二段跳</div>
                    <div>在空中时再次按 <span class="tutorial-key">跳跃键</span> 进行二段跳</div>
                `;
                break;
            case 'dash':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">💨 冲刺技能</div>
                    <div><span class="tutorial-key">Shift</span> 快速冲刺（有冷却时间）</div>
                `;
                break;
            case 'slide':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">🛷 滑铲动作</div>
                    <div><span class="tutorial-key">↓</span> 或 <span class="tutorial-key">S</span> 滑铲穿过障碍</div>
                `;
                break;
            case 'wallrun':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">🧗 墙跑技巧</div>
                    <div>贴近墙壁时按住 <span class="tutorial-key">跳跃键</span> 墙跑</div>
                    <div style="margin-top: 10px; font-size: 14px; opacity: 0.8;">墙跑时按跳跃键可以墙跳！</div>
                `;
                break;
            case 'collect':
                hintsHTML = `
                    <div style="margin-bottom: 15px; font-size: 18px;">💰 收集系统</div>
                    <div>🪙 收集金币购买皮肤</div>
                    <div>⚡ 收集能量道具获得临时加速</div>
                `;
                break;
            default:
                hintsHTML = `
                    <div style="font-size: 18px;">🎮 准备开始跑酷冒险！</div>
                `;
        }
        
        hintsElement.innerHTML = hintsHTML;
    }
    
    highlightElement(elementType) {
        const highlight = document.getElementById('tutorial-highlight');
        
        if (!elementType) {
            highlight.style.display = 'none';
            return;
        }
        
        // 这里可以根据elementType高亮不同的UI元素
        // 为了简化，我们先隐藏高亮
        highlight.style.display = 'none';
    }
    
    nextStep() {
        if (this.currentStep < this.tutorialSteps.length - 1) {
            this.currentStep++;
            this.updateTutorialStep();
        } else {
            this.completeTutorial();
        }
    }
    
    previousStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.updateTutorialStep();
        }
    }
    
    skipTutorial() {
        if (window.showCustomConfirm) {
            window.showCustomConfirm('确定要跳过教学吗？你可以在设置中重新开始教学。', '跳过教学', '⏭️').then((confirmed) => {
                if (confirmed) {
                    this.completeTutorial();
                }
            });
        } else {
            const confirmed = window.confirm('确定要跳过教学吗？你可以在设置中重新开始教学。');
            if (confirmed) {
                this.completeTutorial();
            }
        }
    }
    
    completeTutorial() {
        this.tutorialActive = false;
        this.tutorialCompleted = true;
        
        // 强制保存教学完成状态
        localStorage.setItem('parkour-tutorial-completed', 'true');
        console.log('TutorialSystem: Tutorial marked as completed and saved to localStorage');
        
        // 验证保存是否成功
        const saved = localStorage.getItem('parkour-tutorial-completed');
        console.log('TutorialSystem: Verification - localStorage value:', saved);
        
        document.getElementById('tutorial-overlay').style.display = 'none';
        
        // **关键修复** - 强制恢复游戏物理系统
        if (this.scene.physics) {
            this.scene.physics.resume();
            console.log('TutorialSystem: Physics resumed after tutorial completion');
        }
        
        // 显示完成消息
        this.showCompletionMessage();
    }
    
    showCompletionMessage() {
        const messageHTML = `
            <div id="tutorial-complete-message" style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: linear-gradient(135deg, #27AE60, #2ECC71); color: white; padding: 30px; border-radius: 20px; text-align: center; box-shadow: 0 15px 35px rgba(0,0,0,0.3); z-index: 4000; animation: fadeInScale 0.5s ease;">
                <div style="font-size: 48px; margin-bottom: 15px;">🎉</div>
                <h3 style="margin: 0 0 15px 0; font-size: 24px;">教学完成！</h3>
                <p style="margin: 0 0 20px 0; font-size: 16px;">现在你已经掌握了所有跑酷技巧！</p>
                <button onclick="this.parentElement.remove()" class="menu-button" style="background: rgba(255,255,255,0.2); color: white; border: 2px solid white;">开始冒险！</button>
            </div>
            
            <style>
                @keyframes fadeInScale {
                    from {
                        opacity: 0;
                        transform: translate(-50%, -50%) scale(0.5);
                    }
                    to {
                        opacity: 1;
                        transform: translate(-50%, -50%) scale(1);
                    }
                }
            </style>
        `;
        
        document.body.insertAdjacentHTML('beforeend', messageHTML);
        
        // 3秒后自动消失
        setTimeout(() => {
            const message = document.getElementById('tutorial-complete-message');
            if (message) {
                message.remove();
            }
        }, 3000);
    }
    
    // 检查是否应该显示教学
    shouldShowTutorial() {
        return !this.tutorialCompleted;
    }
}

// 全局函数，供HTML调用
function nextTutorialStep() {
    if (window.tutorialSystem) {
        window.tutorialSystem.nextStep();
    }
}

function previousTutorialStep() {
    if (window.tutorialSystem) {
        window.tutorialSystem.previousStep();
    }
}

function skipTutorial() {
    if (window.tutorialSystem) {
        window.tutorialSystem.skipTutorial();
    }
}

function startTutorial() {
    if (window.tutorialSystem) {
        window.tutorialSystem.startTutorial();
    }
}