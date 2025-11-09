/**
 * Exports frames with layers to GIF
 * Requires gif.js library (global GIF)
 */
export class GifExporter {
    constructor() {
        this.gif = null;
    }

    /**
     * Export frames with layers to GIF
     * @param {FrameCache} frameCache - Frame cache
     * @param {LayerManager} layerManager - Layer manager
     * @param {CanvasRenderer} renderer - Canvas renderer
     * @param {Object} options - Export options
     */
    async export(frameCache, layerManager, renderer, options = {}) {
        const {
            optimizeSize = false,
            loopOnce = false,
            speedMultiplier = 1.0,
            onProgress = () => {},
            onFinished = () => {}
        } = options;

        const exportQuality = optimizeSize ? 20 : 10; // 10 = high, 20 = lower
        const repeat = loopOnce ? -1 : 0; // -1 = play once, 0 = loop forever

        const { width, height } = frameCache.getDimensions();
        const frameCount = frameCache.getFrameCount();

        // Create GIF encoder
        this.gif = new GIF({
            workers: 2,
            quality: exportQuality,
            width: width,
            height: height,
            workerScript: 'libs/gif.worker.js',
            repeat: repeat
        });

        // Progress callback
        this.gif.on('progress', (p) => {
            onProgress(p);
        });

        // Finished callback
        this.gif.on('finished', (blob) => {
            this.downloadBlob(blob, 'edited-gif.gif');
            onFinished(blob);
        });

        // Create temporary canvas for rendering
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d');

        // Add each frame with layers
        for (let i = 0; i < frameCount; i++) {
            const frame = frameCache.getFrame(i);

            // Draw frame and layers to temp canvas
            renderer.renderFrameToContext(tempCtx, frameCache, i, layerManager);

            // Calculate new delay
            const newDelay = Math.max(10, Math.round(frame.delay / speedMultiplier));

            // Add frame to GIF
            this.gif.addFrame(tempCanvas, {
                delay: newDelay,
                copy: true
            });
        }

        // Start rendering
        this.gif.render();
    }

    /**
     * Download blob as file
     */
    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Abort export
     */
    abort() {
        if (this.gif) {
            this.gif.abort();
            this.gif = null;
        }
    }
}
