/**
 * Manages frame caching for GIF/video playback
 */
export class FrameCache {
    constructor() {
        this.frames = [];
        this.width = 0;
        this.height = 0;
    }

    /**
     * Initialize cache with dimensions
     */
    initialize(width, height) {
        this.width = width;
        this.height = height;
        this.frames = [];
    }

    /**
     * Add a frame to the cache
     */
    addFrame(pixels, delay, disposal = 0) {
        this.frames.push({
            pixels: pixels,  // Uint8Array of RGBA pixel data
            delay: delay,    // Frame duration in milliseconds
            disposal: disposal
        });
    }

    /**
     * Get a frame by index
     */
    getFrame(index) {
        return this.frames[index];
    }

    /**
     * Get frame count
     */
    getFrameCount() {
        return this.frames.length;
    }

    /**
     * Get dimensions
     */
    getDimensions() {
        return {
            width: this.width,
            height: this.height
        };
    }

    /**
     * Clear all cached frames
     */
    clear() {
        this.frames = [];
        this.width = 0;
        this.height = 0;
    }

    /**
     * Get ImageData for a frame
     */
    getImageData(index) {
        const frame = this.frames[index];
        if (!frame) return null;

        return new ImageData(
            new Uint8ClampedArray(frame.pixels),
            this.width,
            this.height
        );
    }
}
