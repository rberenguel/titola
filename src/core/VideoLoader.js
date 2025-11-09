import { FrameCache } from './FrameCache.js';

/**
 * Loads and extracts frames from video files using HTML5 Video API
 */
export class VideoLoader {
    constructor() {
        this.video = null;
        this.tempCanvas = null;
        this.tempCtx = null;
    }

    /**
     * Load video from file and extract frames
     * @param {File} file - Video file (MP4, MOV, WebM, etc.)
     * @param {Object} options - Extraction options
     * @param {number} options.targetFps - Target frames per second (default: 5)
     * @param {number} options.maxFrames - Maximum number of frames to extract (default: 100)
     * @param {number} options.startTime - Start time in seconds (default: 0)
     * @param {number} options.endTime - End time in seconds (default: video duration)
     * @param {function} options.onProgress - Progress callback (percentage)
     */
    async loadFromFile(file, options = {}) {
        const targetFps = options.targetFps || 5;
        const maxFrames = options.maxFrames || 100;
        const onProgress = options.onProgress || (() => {});

        // Create video element
        this.video = document.createElement('video');
        this.video.preload = 'auto';
        this.video.muted = true;

        // Load video
        const videoUrl = URL.createObjectURL(file);
        this.video.src = videoUrl;

        // Wait for video metadata to load
        await new Promise((resolve, reject) => {
            this.video.onloadedmetadata = resolve;
            this.video.onerror = () => reject(new Error('Failed to load video'));
        });

        const width = this.video.videoWidth;
        const height = this.video.videoHeight;
        const duration = this.video.duration;

        // Apply trim settings
        const startTime = Math.max(0, options.startTime || 0);
        const endTime = Math.min(duration, options.endTime || duration);
        const trimmedDuration = endTime - startTime;

        console.log('Video loaded:', duration.toFixed(2), 'seconds');
        console.log('Trimmed range:', startTime.toFixed(2), 'to', endTime.toFixed(2), 'seconds');
        console.log('Dimensions:', width, 'x', height);
        console.log('Target FPS:', targetFps);

        // Create temporary canvas for frame extraction
        this.tempCanvas = document.createElement('canvas');
        this.tempCanvas.width = width;
        this.tempCanvas.height = height;
        this.tempCtx = this.tempCanvas.getContext('2d');

        // Calculate frame interval
        const frameInterval = 1 / targetFps;
        const totalFrames = Math.min(Math.floor(trimmedDuration * targetFps), maxFrames);

        console.log('Extracting', totalFrames, 'frames...');

        // Create frame cache
        const frameCache = new FrameCache();
        frameCache.initialize(width, height);

        // Extract frames
        for (let i = 0; i < totalFrames; i++) {
            const time = startTime + (i * frameInterval);

            // Seek to time
            await this.seekTo(time);

            // Draw frame to canvas
            this.tempCtx.clearRect(0, 0, width, height);
            this.tempCtx.drawImage(this.video, 0, 0, width, height);

            // Get pixel data
            const imageData = this.tempCtx.getImageData(0, 0, width, height);
            const pixels = new Uint8Array(imageData.data);

            // Add to cache (use frame interval as delay in ms)
            frameCache.addFrame(pixels, frameInterval * 1000, 0);

            // Update progress
            onProgress((i + 1) / totalFrames);
        }

        // Clean up
        URL.revokeObjectURL(videoUrl);
        this.video = null;

        console.log('Frame extraction complete:', totalFrames, 'frames');

        return {
            frameCache,
            width,
            height,
            frameCount: totalFrames,
            duration,
            gifReader: null // No GIF reader for videos
        };
    }

    /**
     * Get video metadata without extracting frames
     */
    async getVideoMetadata(file) {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.muted = true;

        const videoUrl = URL.createObjectURL(file);
        video.src = videoUrl;

        await new Promise((resolve, reject) => {
            video.onloadedmetadata = resolve;
            video.onerror = () => reject(new Error('Failed to load video'));
        });

        const metadata = {
            width: video.videoWidth,
            height: video.videoHeight,
            duration: video.duration
        };

        URL.revokeObjectURL(videoUrl);
        return metadata;
    }

    /**
     * Seek video to specific time
     */
    async seekTo(time) {
        return new Promise((resolve) => {
            this.video.currentTime = time;
            this.video.onseeked = () => resolve();
        });
    }

    /**
     * Clean up resources
     */
    dispose() {
        if (this.video) {
            this.video.src = '';
            this.video = null;
        }
        this.tempCanvas = null;
        this.tempCtx = null;
    }
}
