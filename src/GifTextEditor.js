import { GifLoader } from './core/GifLoader.js';
import { VideoLoader } from './core/VideoLoader.js';
import { FrameCache } from './core/FrameCache.js';
import { LayerManager } from './layers/LayerManager.js';
import { CanvasRenderer } from './ui/CanvasRenderer.js';
import { UIController } from './ui/UIController.js';
import { GifExporter } from './export/GifExporter.js';
import { ImageLayer } from './layers/ImageLayer.js';

/**
 * Main GIF Text Editor application
 */
export class GifTextEditor {
    constructor() {
        // Core components
        this.frameCache = new FrameCache();
        this.layerManager = new LayerManager();
        this.renderer = new CanvasRenderer(document.getElementById('canvas'));
        this.gifLoader = new GifLoader();
        this.videoLoader = new VideoLoader();
        this.exporter = new GifExporter();

        // UI controller (depends on editor being initialized)
        this.ui = new UIController(this);

        // Playback state
        this.currentFrameIndex = 0;
        this.frameCount = 0;
        this.isPlaying = false;
        this.playbackInterval = null;

        // File metadata
        this.gifReader = null;
        this.pendingVideoFile = null;
        this.videoMetadata = null;

        // Initialize
        this.ui.initEventListeners();
    }

    /**
     * Load file (GIF or video)
     */
    async loadFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        const fileType = file.type;

        try {
            if (fileType === 'image/gif') {
                const result = await this.gifLoader.loadFromFile(file);
                this.finalizeLoad(result);
            } else if (fileType.startsWith('video/')) {
                // For videos, first show trim controls
                this.pendingVideoFile = file;
                this.videoMetadata = await this.videoLoader.getVideoMetadata(file);
                this.ui.showVideoTrimControls(this.videoMetadata);
            } else {
                alert('Unsupported file type. Please upload a GIF or video file.');
                return;
            }
        } catch (error) {
            console.error('Error loading file:', error);
            alert('Error loading file. Please try another: ' + error.message);
        }
    }

    /**
     * Process video with trim settings
     */
    async processVideo() {
        if (!this.pendingVideoFile || !this.videoMetadata) return;

        const startTime = parseFloat(document.getElementById('videoStartTime').value) || 0;
        const endTime = parseFloat(document.getElementById('videoEndTime').value) || this.videoMetadata.duration;

        try {
            this.ui.hideVideoTrimControls();

            const result = await this.videoLoader.loadFromFile(this.pendingVideoFile, {
                targetFps: 5,
                maxFrames: 100,
                startTime: startTime,
                endTime: endTime,
                onProgress: (p) => {
                    console.log('Video extraction progress:', Math.round(p * 100) + '%');
                }
            });

            this.pendingVideoFile = null;
            this.videoMetadata = null;

            this.finalizeLoad(result);
        } catch (error) {
            console.error('Error processing video:', error);
            alert('Error processing video: ' + error.message);
        }
    }

    /**
     * Finalize loading after frames are ready
     */
    finalizeLoad(result) {
        // Store results
        this.frameCache = result.frameCache;
        this.frameCount = result.frameCount;
        this.gifReader = result.gifReader;

        // Set up canvas
        this.renderer.setDimensions(result.width, result.height);

        // Update UI
        this.ui.showEditor();
        this.ui.updateTimeline(this.frameCount);

        // Display first frame
        this.seekToFrame(0);
    }

    /**
     * Load image overlay
     */
    async loadImageOverlay(file) {
        try {
            const layer = new ImageLayer({
                startFrame: this.currentFrameIndex,
                endFrame: this.frameCount - 1,
                x: 50,
                y: 50,
                width: 25, // 25% of canvas width
                opacity: 1.0
            });

            await layer.loadFromFile(file);
            this.layerManager.addLayer(layer);
            this.ui.updateLayerList();
            this.render();

            // Show edit form for the new image
            this.ui.editImageLayer(layer);
            this.ui.editingLayerId = layer.id;

            return layer;
        } catch (error) {
            console.error('Error loading image:', error);
            alert('Error loading image: ' + error.message);
        }
    }

    /**
     * Render current frame
     */
    render() {
        const frame = this.frameCache.getFrame(this.currentFrameIndex);
        if (!frame) return;

        this.renderer.renderFrame(
            this.frameCache,
            this.currentFrameIndex,
            this.layerManager,
            this.ui.previewLayer,
            this.ui.editingLayerId
        );

        this.ui.updateFrameInfo(this.currentFrameIndex, this.frameCount, frame.delay);
    }

    /**
     * Seek to specific frame
     */
    seekToFrame(index) {
        if (this.isPlaying) {
            this.togglePlayback();
        }
        this.currentFrameIndex = index;
        this.render();
    }

    /**
     * Toggle playback
     */
    togglePlayback() {
        this.isPlaying = !this.isPlaying;

        if (this.isPlaying) {
            this.playNextFrame();
        } else {
            if (this.playbackInterval) {
                clearTimeout(this.playbackInterval);
            }
        }
    }

    /**
     * Play next frame
     */
    playNextFrame() {
        if (!this.isPlaying) return;

        const nextIndex = (this.currentFrameIndex + 1) % this.frameCount;
        this.currentFrameIndex = nextIndex;
        this.render();

        const delay = this.frameCache.getFrame(this.currentFrameIndex).delay;
        this.playbackInterval = setTimeout(() => this.playNextFrame(), delay);
    }

    /**
     * Previous frame
     */
    previousFrame() {
        const prevIndex = this.currentFrameIndex > 0 ?
            this.currentFrameIndex - 1 :
            this.frameCount - 1;
        this.seekToFrame(prevIndex);
    }

    /**
     * Next frame
     */
    nextFrame() {
        const nextIndex = (this.currentFrameIndex + 1) % this.frameCount;
        this.seekToFrame(nextIndex);
    }

    /**
     * Export GIF with layers
     */
    async exportGif() {
        if (this.frameCount === 0) {
            alert('No file loaded');
            return;
        }

        const options = this.ui.getExportOptions();

        this.ui.showExportProgress();

        try {
            await this.exporter.export(
                this.frameCache,
                this.layerManager,
                this.renderer,
                {
                    ...options,
                    onProgress: (p) => this.ui.updateExportProgress(p),
                    onFinished: (blob) => {
                        this.ui.hideExportProgress();
                        alert('GIF exported successfully!');
                    }
                }
            );
        } catch (error) {
            console.error('Error exporting GIF:', error);
            alert('Error exporting GIF: ' + error.message);
            this.ui.hideExportProgress();
        }
    }
}
