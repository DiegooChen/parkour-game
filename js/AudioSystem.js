class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.musicGainNode = null;
        this.sfxGainNode = null;
        this.musicEnabled = true;
        this.sfxEnabled = true;
        this.musicVolume = 0.3;
        this.sfxVolume = 0.7;
        this.currentTracks = [];
        this.isInitialized = false;
        this.musicTimers = []; // 用于跟踪音乐定时器
        this.isMusicPlaying = false; // 防止重复播放
        
        // 从localStorage读取音频设置
        this.loadSettings();
    }
    
    async initialize() {
        if (this.isInitialized) return;
        
        try {
            // 创建音频上下文
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            console.log('Audio context created, state:', this.audioContext.state);
            
            // 创建增益节点用于控制音量
            this.musicGainNode = this.audioContext.createGain();
            this.sfxGainNode = this.audioContext.createGain();
            
            // 连接到目标
            this.musicGainNode.connect(this.audioContext.destination);
            this.sfxGainNode.connect(this.audioContext.destination);
            
            // 设置音量 - 提高音量确保可听见
            this.musicGainNode.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, this.audioContext.currentTime);
            this.sfxGainNode.gain.setValueAtTime(this.sfxEnabled ? this.sfxVolume : 0, this.audioContext.currentTime);
            
            this.isInitialized = true;
            console.log('AudioSystem initialized successfully', {
                contextState: this.audioContext.state,
                musicEnabled: this.musicEnabled,
                musicVolume: this.musicVolume,
                gainNodeConnected: this.musicGainNode.numberOfOutputs > 0
            });
            
            // 如果音频上下文被暂停，等待用户交互后恢复
            if (this.audioContext.state === 'suspended') {
                console.log('Audio context is suspended, waiting for user interaction...');
                this.setupUserInteractionListener();
            }
        } catch (error) {
            console.error('Failed to initialize AudioSystem:', error);
            this.isInitialized = false;
        }
    }
    
    setupUserInteractionListener() {
        const resumeAudio = async () => {
            if (this.audioContext && this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                    console.log('Audio context resumed after user interaction');
                } catch (error) {
                    console.error('Failed to resume audio context:', error);
                }
            }
            // 移除监听器
            document.removeEventListener('click', resumeAudio);
            document.removeEventListener('keydown', resumeAudio);
            document.removeEventListener('touchstart', resumeAudio);
        };
        
        document.addEventListener('click', resumeAudio, { once: true });
        document.addEventListener('keydown', resumeAudio, { once: true });
        document.addEventListener('touchstart', resumeAudio, { once: true });
    }
    
    loadSettings() {
        this.musicEnabled = localStorage.getItem('parkour-music-enabled') !== 'false';
        this.sfxEnabled = localStorage.getItem('parkour-sfx-enabled') !== 'false';
        this.musicVolume = parseFloat(localStorage.getItem('parkour-music-volume') || '0.3');
        this.sfxVolume = parseFloat(localStorage.getItem('parkour-sfx-volume') || '0.7');
    }
    
    saveSettings() {
        localStorage.setItem('parkour-music-enabled', this.musicEnabled.toString());
        localStorage.setItem('parkour-sfx-enabled', this.sfxEnabled.toString());
        localStorage.setItem('parkour-music-volume', this.musicVolume.toString());
        localStorage.setItem('parkour-sfx-volume', this.sfxVolume.toString());
    }
    
    // 创建背景音乐 - 程序化生成轻快的电子音乐
    async startBackgroundMusic() {
        if (!this.isInitialized) {
            await this.initialize();
        }
        
        if (!this.isInitialized || !this.musicEnabled || this.isMusicPlaying) {
            console.log('Background music not starting:', {
                isInitialized: this.isInitialized,
                musicEnabled: this.musicEnabled,
                isMusicPlaying: this.isMusicPlaying
            });
            return;
        }
        
        // 确保音频上下文处于运行状态
        if (this.audioContext.state === 'suspended') {
            try {
                await this.audioContext.resume();
                console.log('Audio context resumed before starting music');
            } catch (error) {
                console.warn('Failed to resume audio context:', error);
                return;
            }
        }
        
        // 再次检查状态
        if (this.audioContext.state !== 'running') {
            console.warn('Audio context not running, state:', this.audioContext.state);
            return;
        }
        
        // 停止现有音乐
        this.stopBackgroundMusic();
        
        this.isMusicPlaying = true;
        console.log('Starting background music with context state:', this.audioContext.state);
        
        // 创建主旋律
        this.createMelodyTrack();
        
        // 创建节拍
        this.createBeatTrack();
        
        // 创建低音线
        this.createBassTrack();
        
        console.log('Background music started successfully - all tracks created');
    }
    
    createMelodyTrack() {
        if (!this.isMusicPlaying) return;
        
        // 主旋律 - 使用正弦波创建轻快的旋律
        const melodyNotes = [
            { freq: 523.25, duration: 0.4 }, // C5
            { freq: 587.33, duration: 0.4 }, // D5
            { freq: 659.25, duration: 0.4 }, // E5
            { freq: 698.46, duration: 0.4 }, // F5
            { freq: 783.99, duration: 0.8 }, // G5
            { freq: 659.25, duration: 0.4 }, // E5
            { freq: 587.33, duration: 0.4 }, // D5
            { freq: 523.25, duration: 0.8 }  // C5
        ];
        
        let noteIndex = 0;
        
        const playMelodyNote = () => {
            if (!this.musicEnabled || !this.isInitialized || !this.isMusicPlaying) {
                // 如果音乐被停止，但isMusicPlaying为true，则继续等待
                if (this.isMusicPlaying) {
                    setTimeout(playMelodyNote, 100);
                }
                return;
            }
            
            const note = melodyNotes[noteIndex];
            const oscillator = this.audioContext.createOscillator();
            const envelope = this.audioContext.createGain();
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(note.freq, this.audioContext.currentTime);
            
            // 创建音包络，设置合适的音量
            envelope.gain.setValueAtTime(0, this.audioContext.currentTime);
            envelope.gain.linearRampToValueAtTime(0.15, this.audioContext.currentTime + 0.05);
            envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + note.duration);
            
            oscillator.connect(envelope);
            envelope.connect(this.musicGainNode);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + note.duration);
            
            noteIndex = (noteIndex + 1) % melodyNotes.length;
            
            // 安排下一个音符
            const timerId = setTimeout(playMelodyNote, note.duration * 1000);
            this.musicTimers.push(timerId);
        };
        
        playMelodyNote();
    }
    
    createBeatTrack() {
        if (!this.isMusicPlaying) return;
        
        // 节拍轨道 - 使用白噪声创建鼓点
        const createKick = (time) => {
            const oscillator = this.audioContext.createOscillator();
            const envelope = this.audioContext.createGain();
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(60, time);
            oscillator.frequency.exponentialRampToValueAtTime(0.01, time + 0.1);
            
            envelope.gain.setValueAtTime(0.25, time); // 增加音量
            envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
            
            oscillator.connect(envelope);
            envelope.connect(this.musicGainNode);
            
            oscillator.start(time);
            oscillator.stop(time + 0.1);
        };
        
        const createHiHat = (time) => {
            const bufferSize = this.audioContext.sampleRate * 0.05; // 缩短duration
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const output = buffer.getChannelData(0);
            
            for (let i = 0; i < bufferSize; i++) {
                output[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
            }
            
            const noise = this.audioContext.createBufferSource();
            const envelope = this.audioContext.createGain();
            
            noise.buffer = buffer;
            envelope.gain.setValueAtTime(0.08, time); // 增加音量
            envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
            
            noise.connect(envelope);
            envelope.connect(this.musicGainNode);
            
            noise.start(time);
        };
        
        let beatTime = this.audioContext.currentTime;
        const beatInterval = 0.6; // 稍微放慢节拍
        
        const scheduleBeat = () => {
            if (!this.musicEnabled || !this.isInitialized || !this.isMusicPlaying) {
                // 如果音乐被停止，延迟一段时间后重新检查
                if (this.isMusicPlaying) {
                    setTimeout(scheduleBeat, 100);
                }
                return;
            }
            
            // 每拍播放底鼓
            createKick(beatTime);
            
            // 每半拍播放hi-hat
            createHiHat(beatTime + beatInterval / 2);
            
            beatTime += beatInterval;
            
            // 提前安排下一拍
            const timerId = setTimeout(scheduleBeat, beatInterval * 1000);
            this.musicTimers.push(timerId);
        };
        
        scheduleBeat();
    }
    
    createBassTrack() {
        if (!this.isMusicPlaying) return;
        
        // 低音轨道
        const bassNotes = [
            { freq: 130.81, duration: 1.0 }, // C3
            { freq: 146.83, duration: 1.0 }, // D3
            { freq: 164.81, duration: 0.5 }, // E3
            { freq: 130.81, duration: 1.5 }  // C3
        ];
        
        let bassIndex = 0;
        
        const playBassNote = () => {
            if (!this.musicEnabled || !this.isInitialized || !this.isMusicPlaying) {
                // 如果音乐被停止，但isMusicPlaying为true，则继续等待
                if (this.isMusicPlaying) {
                    setTimeout(playBassNote, 100);
                }
                return;
            }
            
            const note = bassNotes[bassIndex];
            const oscillator = this.audioContext.createOscillator();
            const envelope = this.audioContext.createGain();
            
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(note.freq, this.audioContext.currentTime);
            
            envelope.gain.setValueAtTime(0, this.audioContext.currentTime);
            envelope.gain.linearRampToValueAtTime(0.12, this.audioContext.currentTime + 0.05); // 增加音量
            envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + note.duration);
            
            oscillator.connect(envelope);
            envelope.connect(this.musicGainNode);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + note.duration);
            
            bassIndex = (bassIndex + 1) % bassNotes.length;
            
            const timerId = setTimeout(playBassNote, note.duration * 1000);
            this.musicTimers.push(timerId);
        };
        
        // 稍微延迟低音开始，让它与主旋律错开
        const delayId = setTimeout(playBassNote, 500);
        this.musicTimers.push(delayId);
    }
    
    stopBackgroundMusic() {
        this.isMusicPlaying = false;
        
        // 清除所有音乐定时器
        this.musicTimers.forEach(timerId => clearTimeout(timerId));
        this.musicTimers = [];
        
        // 停止所有正在播放的音轨
        this.currentTracks.forEach(track => {
            if (track.stop) track.stop();
        });
        this.currentTracks = [];
        
        console.log('Background music stopped');
    }
    
    // 播放音效
    playSFX(type) {
        if (!this.isInitialized || !this.sfxEnabled) return;
        
        switch (type) {
            case 'jump':
                this.playJumpSound();
                break;
            case 'coin':
                this.playCoinSound();
                break;
            case 'dash':
                this.playDashSound();
                break;
            case 'hit':
                this.playHitSound();
                break;
            case 'powerup':
                this.playPowerUpSound();
                break;
        }
    }
    
    playJumpSound() {
        const oscillator = this.audioContext.createOscillator();
        const envelope = this.audioContext.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, this.audioContext.currentTime + 0.1);
        
        envelope.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.2);
        
        oscillator.connect(envelope);
        envelope.connect(this.sfxGainNode);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }
    
    playCoinSound() {
        const oscillator = this.audioContext.createOscillator();
        const envelope = this.audioContext.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.05);
        oscillator.frequency.exponentialRampToValueAtTime(1000, this.audioContext.currentTime + 0.1);
        
        envelope.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.15);
        
        oscillator.connect(envelope);
        envelope.connect(this.sfxGainNode);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.15);
    }
    
    playDashSound() {
        const oscillator = this.audioContext.createOscillator();
        const envelope = this.audioContext.createGain();
        
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
        oscillator.frequency.linearRampToValueAtTime(100, this.audioContext.currentTime + 0.3);
        
        envelope.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
        
        oscillator.connect(envelope);
        envelope.connect(this.sfxGainNode);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);
    }
    
    playHitSound() {
        const bufferSize = this.audioContext.sampleRate * 0.3;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const output = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            output[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1);
        }
        
        const noise = this.audioContext.createBufferSource();
        const envelope = this.audioContext.createGain();
        
        noise.buffer = buffer;
        envelope.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
        
        noise.connect(envelope);
        envelope.connect(this.sfxGainNode);
        
        noise.start(this.audioContext.currentTime);
    }
    
    playPowerUpSound() {
        const oscillator1 = this.audioContext.createOscillator();
        const oscillator2 = this.audioContext.createOscillator();
        const envelope = this.audioContext.createGain();
        
        oscillator1.type = 'sine';
        oscillator1.frequency.setValueAtTime(523, this.audioContext.currentTime);
        oscillator1.frequency.exponentialRampToValueAtTime(1047, this.audioContext.currentTime + 0.3);
        
        oscillator2.type = 'sine';
        oscillator2.frequency.setValueAtTime(659, this.audioContext.currentTime);
        oscillator2.frequency.exponentialRampToValueAtTime(1319, this.audioContext.currentTime + 0.3);
        
        envelope.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        envelope.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.4);
        
        oscillator1.connect(envelope);
        oscillator2.connect(envelope);
        envelope.connect(this.sfxGainNode);
        
        oscillator1.start(this.audioContext.currentTime);
        oscillator2.start(this.audioContext.currentTime);
        oscillator1.stop(this.audioContext.currentTime + 0.4);
        oscillator2.stop(this.audioContext.currentTime + 0.4);
    }
    
    // 音量控制
    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        if (this.musicGainNode) {
            this.musicGainNode.gain.setValueAtTime(
                this.musicEnabled ? this.musicVolume : 0,
                this.audioContext.currentTime
            );
        }
        this.saveSettings();
    }
    
    setSFXVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        if (this.sfxGainNode) {
            this.sfxGainNode.gain.setValueAtTime(
                this.sfxEnabled ? this.sfxVolume : 0,
                this.audioContext.currentTime
            );
        }
        this.saveSettings();
    }
    
    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicGainNode) {
            this.musicGainNode.gain.setValueAtTime(
                this.musicEnabled ? this.musicVolume : 0,
                this.audioContext.currentTime
            );
        }
        
        if (this.musicEnabled) {
            // 确保先停止再启动，避免叠加
            this.stopBackgroundMusic();
            setTimeout(() => {
                this.startBackgroundMusic();
            }, 100);
        } else {
            this.stopBackgroundMusic();
        }
        
        this.saveSettings();
    }
    
    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        if (this.sfxGainNode) {
            this.sfxGainNode.gain.setValueAtTime(
                this.sfxEnabled ? this.sfxVolume : 0,
                this.audioContext.currentTime
            );
        }
        this.saveSettings();
    }
    
    // 清理资源
    dispose() {
        this.stopBackgroundMusic();
        if (this.audioContext) {
            this.audioContext.close();
        }
        this.isInitialized = false;
    }
}

// 创建全局音频系统实例
window.audioSystem = new AudioSystem();