import { FrameCache } from './FrameCache.js';

/**
 * Loads and parses GIF files
 * Requires omggif library (global GifReader)
 */
export class GifLoader {
    constructor() {
        this.gifReader = null;
    }

    /**
     * Load GIF from file
     */
    async loadFromFile(file) {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);

        // Parse GIF using omggif (global GifReader)
        this.gifReader = new GifReader(uint8Array);

        const frameCount = this.gifReader.numFrames();
        const width = this.gifReader.width;
        const height = this.gifReader.height;

        console.log('GIF loaded:', frameCount, 'frames');
        console.log('Dimensions:', width, 'x', height);

        // Create frame cache
        const frameCache = new FrameCache();
        frameCache.initialize(width, height);

        // Pre-decode all frames with proper composition
        const compositePixels = new Uint8Array(width * height * 4);

        for (let i = 0; i < frameCount; i++) {
            const frameInfo = this.gifReader.frameInfo(i);

            // Decode frame into composite buffer
            this.gifReader.decodeAndBlitFrameRGBA(i, compositePixels);

            // Save a copy of the current composite state
            const frameCopy = new Uint8Array(compositePixels);

            frameCache.addFrame(
                frameCopy,
                frameInfo.delay * 10 || 100, // delay is in centiseconds, convert to ms
                frameInfo.disposal
            );
        }

        return {
            frameCache,
            width,
            height,
            frameCount,
            gifReader: this.gifReader
        };
    }

    /**
     * Get GIF reader
     */
    getGifReader() {
        return this.gifReader;
    }
}
