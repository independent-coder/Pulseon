// Pulseon Music Visualizer - Professional Grade Version

class PulseonVisualizer {
    constructor() {
        // DOM Elements
        this.audioFile = document.getElementById('audioFile');
        this.audioPlayer = document.getElementById('audioPlayer');
        this.canvas = document.getElementById('visualizer');
        this.ctx = this.canvas.getContext('2d');
        this.backgroundImage = document.getElementById('backgroundImage');
        this.backgroundHueFilter = document.getElementById('backgroundHueFilter');
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.volumeSlider = document.getElementById('volumeSlider');
        this.volumeValue = document.getElementById('volumeValue');
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInfo = document.getElementById('fileInfo');
        this.fileName = document.getElementById('fileName');
        this.progressFill = document.getElementById('progressFill');
        this.currentTimeEl = document.getElementById('currentTime');
        this.durationEl = document.getElementById('duration');

        // Audio Context and Analysis
        this.audioContext = null;
        this.analyser = null;
        this.source = null;
        this.dataArray = null;
        this.bufferLength = null;

        // Visualization State
        this.isPlaying = false;
        this.animationId = null;
        this.visualizationMode = 'spectrum';
        
        // Professional Effects
        this.time = 0;
        this.bassIntensity = 0;
        this.midIntensity = 0;
        this.trebleIntensity = 0;
        this.overallIntensity = 0;
        this.currentHueRotation = 0;
        this.hueRotationSpeed = 2; // degrees per frame
        
        // Particle Systems
        this.particles = [];
        this.stars = [];
        this.energyBursts = [];
        
        // Waveform Data
        this.waveformData = null;
        this.frequencyData = null;
        
        // Visual Settings
        this.settings = {
            particleCount: 150,
            starCount: 100,
            glowIntensity: 1.5,
            colorSaturation: 0.8,
            smoothingFactor: 0.85,
            bloomEnabled: true,
            particlesEnabled: true,
            wavesEnabled: true
        };

        // Initialize
        this.init();
    }

    init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.initializeParticles();
        this.animate();
    }

    setupCanvas() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight || 500;
    }

    setupEventListeners() {
        // File upload events
        this.audioFile.addEventListener('change', (e) => this.handleFileUpload(e));
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));

        // Audio control events
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.volumeSlider.addEventListener('input', (e) => this.updateVolume(e));

        // Audio player events
        this.audioPlayer.addEventListener('timeupdate', () => this.updateProgress());
        this.audioPlayer.addEventListener('loadedmetadata', () => this.updateDuration());
        this.audioPlayer.addEventListener('ended', () => this.handleAudioEnded());

        // Progress bar click
        this.progressFill.parentElement.addEventListener('click', (e) => this.seekTo(e));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    initializeParticles() {
        // Initialize background stars
        for (let i = 0; i < this.settings.starCount; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.5,
                twinkleSpeed: Math.random() * 0.02 + 0.01
            });
        }
    }

    handleKeyPress(e) {
        switch(e.key.toLowerCase()) {
            case 'v':
                this.cycleVisualizationMode();
                break;
            case 'p':
                this.settings.particlesEnabled = !this.settings.particlesEnabled;
                break;
            case 'b':
                this.settings.bloomEnabled = !this.settings.bloomEnabled;
                break;
            case 'w':
                this.settings.wavesEnabled = !this.settings.wavesEnabled;
                break;
        }
    }

    cycleVisualizationMode() {
        const modes = ['spectrum', 'circular', 'waveform', 'particles', 'galaxy'];
        const currentIndex = modes.indexOf(this.visualizationMode);
        this.visualizationMode = modes[(currentIndex + 1) % modes.length];
    }

    // File Handling Methods
    handleFileUpload(event) {
        const file = event.target.files[0];
        if (file && file.type.startsWith('audio/')) {
            this.loadAudioFile(file);
        }
    }

    handleDragOver(event) {
        event.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(event) {
        event.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(event) {
        event.preventDefault();
        this.uploadArea.classList.remove('dragover');
        
        const file = event.dataTransfer.files[0];
        if (file && file.type.startsWith('audio/')) {
            this.loadAudioFile(file);
        }
    }

    loadAudioFile(file) {
        this.fileName.textContent = file.name;
        this.fileInfo.style.display = 'block';
        
        const url = URL.createObjectURL(file);
        this.audioPlayer.src = url;
        
        this.playPauseBtn.disabled = false;
        this.volumeSlider.disabled = false;
        
        this.setupAudioContext();
    }

    setupAudioContext() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048; // High resolution
        this.analyser.smoothingTimeConstant = this.settings.smoothingFactor;
        this.bufferLength = this.analyser.frequencyBinCount;
        this.dataArray = new Uint8Array(this.bufferLength);
        this.waveformData = new Uint8Array(this.bufferLength);

        if (this.source) {
            this.source.disconnect();
        }

        this.source = this.audioContext.createMediaElementSource(this.audioPlayer);
        this.source.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
    }

    // Audio Control Methods
    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        this.audioPlayer.play();
        this.isPlaying = true;
        this.updatePlayPauseButton();
    }

    pause() {
        this.audioPlayer.pause();
        this.isPlaying = false;
        this.updatePlayPauseButton();
    }

    updatePlayPauseButton() {
        const icon = this.playPauseBtn.querySelector('.btn-icon');
        const text = this.playPauseBtn.querySelector('.btn-text');
        
        if (this.isPlaying) {
            icon.textContent = '⏸️';
            text.textContent = 'Pause';
        } else {
            icon.textContent = '▶️';
            text.textContent = 'Play';
        }
    }

    updateVolume(event) {
        const volume = event.target.value;
        this.audioPlayer.volume = volume / 100;
        this.volumeValue.textContent = `${volume}%`;
    }

    updateProgress() {
        const progress = (this.audioPlayer.currentTime / this.audioPlayer.duration) * 100;
        this.progressFill.style.width = `${progress}%`;
        this.currentTimeEl.textContent = this.formatTime(this.audioPlayer.currentTime);
    }

    updateDuration() {
        this.durationEl.textContent = this.formatTime(this.audioPlayer.duration);
    }

    handleAudioEnded() {
        this.isPlaying = false;
        this.updatePlayPauseButton();
        this.audioPlayer.currentTime = 0;
        this.updateProgress();
    }

    seekTo(event) {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const width = rect.width;
        const percentage = x / width;
        this.audioPlayer.currentTime = percentage * this.audioPlayer.duration;
    }

    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const minutes = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }

    // Main Animation Loop
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        this.time += 0.016; // ~60fps
        
        // Clear canvas with trail effect
        this.ctx.fillStyle = 'rgba(5, 5, 15, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Get audio data
        if (this.analyser && this.isPlaying) {
            this.analyser.getByteFrequencyData(this.dataArray);
            this.analyser.getByteTimeDomainData(this.waveformData);
            this.updateIntensities();
            this.updateParticles();
        }
        
        // Draw visualization
        this.drawBackground();
        this.drawVisualization();
        
        if (this.settings.particlesEnabled) {
            this.drawParticles();
        }
        
        if (this.settings.bloomEnabled) {
            this.applyBloomEffect();
        }
        
        // Update background hue based on bass
        this.updateBackgroundHue();
    }

    updateIntensities() {
        // Calculate frequency band intensities
        const bassRange = Math.floor(this.bufferLength * 0.1);
        const midRange = Math.floor(this.bufferLength * 0.4);
        const trebleRange = this.bufferLength;
        
        let bassSum = 0, midSum = 0, trebleSum = 0;
        
        for (let i = 0; i < bassRange; i++) {
            bassSum += this.dataArray[i];
        }
        for (let i = bassRange; i < midRange; i++) {
            midSum += this.dataArray[i];
        }
        for (let i = midRange; i < trebleRange; i++) {
            trebleSum += this.dataArray[i];
        }
        
        this.bassIntensity = (bassSum / bassRange) / 255;
        this.midIntensity = (midSum / (midRange - bassRange)) / 255;
        this.trebleIntensity = (trebleSum / (trebleRange - midRange)) / 255;
        this.overallIntensity = (this.bassIntensity + this.midIntensity + this.trebleIntensity) / 3;
    }

    drawBackground() {
        // Animated starfield
        this.stars.forEach(star => {
            const twinkle = Math.sin(this.time * star.twinkleSpeed) * 0.5 + 0.5;
            const brightness = star.brightness * twinkle;
            
            this.ctx.fillStyle = `rgba(255, 255, 255, ${brightness * 0.8})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        // Subtle gradient overlay
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
        );
        
        const hue = (this.time * 20) % 360;
        gradient.addColorStop(0, `hsla(${hue}, 70%, 20%, 0.1)`);
        gradient.addColorStop(1, 'rgba(5, 5, 15, 0.3)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawVisualization() {
        switch(this.visualizationMode) {
            case 'spectrum':
                this.drawSpectrumBars();
                break;
            case 'circular':
                this.drawCircularSpectrum();
                break;
            case 'waveform':
                this.drawWaveform();
                break;
            case 'particles':
                this.drawParticleVisualization();
                break;
            case 'galaxy':
                this.drawGalaxyVisualization();
                break;
        }
    }

    drawSpectrumBars() {
        const barCount = 128;
        const barWidth = this.canvas.width / barCount;
        const barGap = 2;
        
        for (let i = 0; i < barCount; i++) {
            const dataIndex = Math.floor(i * this.bufferLength / barCount);
            const value = this.dataArray[dataIndex] / 255;
            const barHeight = value * this.canvas.height * 0.7;
            
            const x = i * barWidth;
            const y = this.canvas.height - barHeight;
            
            // Create gradient for each bar
            const gradient = this.ctx.createLinearGradient(x, y, x, this.canvas.height);
            const hue = (i / barCount * 360 + this.time * 50) % 360;
            
            gradient.addColorStop(0, `hsla(${hue}, ${this.settings.colorSaturation * 100}%, 60%, 0.9)`);
            gradient.addColorStop(0.5, `hsla(${hue + 30}, ${this.settings.colorSaturation * 100}%, 50%, 0.7)`);
            gradient.addColorStop(1, `hsla(${hue + 60}, ${this.settings.colorSaturation * 100}%, 40%, 0.5)`);
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x + barGap/2, y, barWidth - barGap, barHeight);
            
            // Add glow effect for intense bars
            if (value > 0.7) {
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = `hsla(${hue}, 100%, 60%, ${value})`;
                this.ctx.fillRect(x + barGap/2, y, barWidth - barGap, barHeight);
                this.ctx.shadowBlur = 0;
            }
        }
    }

    drawCircularSpectrum() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const radius = Math.min(centerX, centerY) * 0.3;
        const barCount = 180;
        const angleStep = (Math.PI * 2) / barCount;
        
        for (let i = 0; i < barCount; i++) {
            const angle = angleStep * i - Math.PI / 2;
            const dataIndex = Math.floor(i * this.bufferLength / barCount);
            const value = this.dataArray[dataIndex] / 255;
            const barHeight = value * radius * 2;
            
            const x1 = centerX + Math.cos(angle) * radius;
            const y1 = centerY + Math.sin(angle) * radius;
            const x2 = centerX + Math.cos(angle) * (radius + barHeight);
            const y2 = centerY + Math.sin(angle) * (radius + barHeight);
            
            const hue = (i / barCount * 360 + this.time * 50) % 360;
            const gradient = this.ctx.createLinearGradient(x1, y1, x2, y2);
            
            gradient.addColorStop(0, `hsla(${hue}, ${this.settings.colorSaturation * 100}%, 50%, 0.8)`);
            gradient.addColorStop(1, `hsla(${hue + 60}, ${this.settings.colorSaturation * 100}%, 70%, 1)`);
            
            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 2 + value * 3;
            this.ctx.lineCap = 'round';
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.stroke();
        }
        
        // Draw center circle
        const centerGradient = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        centerGradient.addColorStop(0, `hsla(${this.time * 50 % 360}, 80%, 60%, 0.3)`);
        centerGradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
        
        this.ctx.fillStyle = centerGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius * 0.8, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawWaveform() {
        const sliceWidth = this.canvas.width / this.bufferLength;
        let x = 0;
        
        // Draw multiple waveform layers
        for (let layer = 0; layer < 3; layer++) {
            this.ctx.beginPath();
            this.ctx.lineWidth = 3 - layer;
            
            const hue = (this.time * 30 + layer * 120) % 360;
            this.ctx.strokeStyle = `hsla(${hue}, ${this.settings.colorSaturation * 100}%, 60%, ${0.7 - layer * 0.2})`;
            
            for (let i = 0; i < this.bufferLength; i++) {
                const v = this.waveformData[i] / 128.0;
                const y = v * this.canvas.height / 2 + (layer - 1) * this.overallIntensity * 50;
                
                if (i === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
                
                x += sliceWidth;
            }
            
            this.ctx.stroke();
        }
    }

    drawParticleVisualization() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        for (let i = 0; i < this.bufferLength; i += 4) {
            const value = this.dataArray[i] / 255;
            if (value > 0.1) {
                const angle = (i / this.bufferLength) * Math.PI * 2 + this.time;
                const distance = 100 + value * 200;
                
                const x = centerX + Math.cos(angle) * distance;
                const y = centerY + Math.sin(angle) * distance;
                const size = 2 + value * 8;
                
                const hue = (i / this.bufferLength * 360 + this.time * 50) % 360;
                
                // Glow effect
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = `hsla(${hue}, 100%, 60%, ${value})`;
                
                this.ctx.fillStyle = `hsla(${hue}, ${this.settings.colorSaturation * 100}%, 60%, ${value})`;
                this.ctx.beginPath();
                this.ctx.arc(x, y, size, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.shadowBlur = 0;
            }
        }
    }

    drawGalaxyVisualization() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Spiral galaxy effect
        for (let i = 0; i < this.bufferLength; i += 2) {
            const value = this.dataArray[i] / 255;
            const angle = (i / this.bufferLength) * Math.PI * 4 + this.time;
            const distance = (i / this.bufferLength) * 300 + value * 100;
            
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;
            const size = 1 + value * 4;
            
            const hue = (i / this.bufferLength * 360 + this.time * 30 + distance * 0.5) % 360;
            
            this.ctx.fillStyle = `hsla(${hue}, ${this.settings.colorSaturation * 100}%, 70%, ${value * 0.8})`;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // Central core
        const coreGradient = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 100);
        coreGradient.addColorStop(0, `hsla(${this.time * 40 % 360}, 100%, 80%, ${this.overallIntensity})`);
        coreGradient.addColorStop(0.5, `hsla(${(this.time * 40 + 180) % 360}, 80%, 60%, ${this.overallIntensity * 0.5})`);
        coreGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        this.ctx.fillStyle = coreGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 100, 0, Math.PI * 2);
        this.ctx.fill();
    }

    updateParticles() {
        // Add new particles based on intensity
        if (this.overallIntensity > 0.3 && this.particles.length < this.settings.particleCount) {
            const particleCount = Math.floor(this.overallIntensity * 5);
            
            for (let i = 0; i < particleCount; i++) {
                this.particles.push({
                    x: this.canvas.width / 2 + (Math.random() - 0.5) * 100,
                    y: this.canvas.height / 2 + (Math.random() - 0.5) * 100,
                    vx: (Math.random() - 0.5) * this.overallIntensity * 10,
                    vy: (Math.random() - 0.5) * this.overallIntensity * 10,
                    size: Math.random() * 3 + 1,
                    life: 1,
                    hue: Math.random() * 360,
                    brightness: Math.random() * 0.5 + 0.5
                });
            }
        }
        
        // Update existing particles
        this.particles = this.particles.filter(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life -= 0.01;
            particle.vx *= 0.98; // Friction
            particle.vy *= 0.98;
            
            return particle.life > 0 && 
                   particle.x > 0 && particle.x < this.canvas.width &&
                   particle.y > 0 && particle.y < this.canvas.height;
        });
    }

    drawParticles() {
        this.particles.forEach(particle => {
            this.ctx.globalAlpha = particle.life;
            
            // Glow effect
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = `hsla(${particle.hue}, 100%, 60%, ${particle.life})`;
            
            this.ctx.fillStyle = `hsla(${particle.hue}, ${this.settings.colorSaturation * 100}%, 60%, ${particle.life * particle.brightness})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.shadowBlur = 0;
            this.ctx.globalAlpha = 1;
        });
    }

    applyBloomEffect() {
        // Create bloom overlay
        this.ctx.globalCompositeOperation = 'screen';
        this.ctx.globalAlpha = 0.3 * this.settings.glowIntensity;
        
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
        );
        
        const hue = (this.time * 20) % 360;
        gradient.addColorStop(0, `hsla(${hue}, 100%, 50%, ${this.overallIntensity * 0.5})`);
        gradient.addColorStop(0.5, `hsla(${hue + 60}, 80%, 40%, ${this.overallIntensity * 0.3})`);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = 1;
    }

    updateBackgroundHue() {
        if (this.backgroundImage && this.isPlaying) {
            // Continuous hue rotation that cycles through entire spectrum
            this.currentHueRotation += this.hueRotationSpeed;
            
            // Ensure endless looping - use modulo for perfect wrap-around
            this.currentHueRotation = this.currentHueRotation % 360;
            
            // Base hue rotation (continuous cycling)
            const baseHueRotation = this.currentHueRotation;
            
            // Bass-influenced hue shift (adds to base rotation)
            const bassHueShift = this.bassIntensity * 180; // 0-180 degrees based on bass
            
            // Combined hue rotation with modulo to ensure endless loop
            const totalHueRotation = (baseHueRotation + bassHueShift) % 360;
            
            // Dynamic saturation and brightness
            const saturation = 100 + this.bassIntensity * 50; // 100-150% saturation
            const brightness = 0.8 + this.bassIntensity * 0.4; // 0.8-1.2 brightness
            const contrast = 1 + this.bassIntensity * 0.3; // 1-1.3 contrast
            
            // Apply dynamic hue filter directly to background image
            this.backgroundImage.style.filter = `
                hue-rotate(${totalHueRotation}deg) 
                saturate(${saturation}%) 
                brightness(${brightness})
                contrast(${contrast})
            `;
            
            // Add subtle pulsing scale effect
            const pulseScale = 1 + this.bassIntensity * 0.05;
            this.backgroundImage.style.transform = `scale(${pulseScale})`;
            
            // Beat detection for more dramatic effects
            if (this.bassIntensity > 0.7) {
                // Strong bass hit - add extra effects and speed up rotation
                this.hueRotationSpeed = 4; // Double speed during heavy bass
                this.backgroundImage.style.filter += ` sepia(${this.bassIntensity * 20}%)`;
            } else {
                // Normal speed
                this.hueRotationSpeed = 2;
            }
            
        } else if (this.backgroundImage && !this.isPlaying) {
            // Reset to default when not playing
            this.backgroundImage.style.filter = 'hue-rotate(0deg) saturate(100%) brightness(0.8) contrast(1)';
            this.backgroundImage.style.transform = 'scale(1)';
            this.currentHueRotation = 0; // Reset hue rotation
            this.hueRotationSpeed = 2; // Reset speed
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.pulseonVisualizer = new PulseonVisualizer();
});
