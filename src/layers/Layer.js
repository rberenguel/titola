/**
 * Base Layer class for all overlay types (text, image, etc.)
 */
export class Layer {
    constructor(options = {}) {
        this.id = options.id || Date.now() + Math.random();
        this.startFrame = options.startFrame || 0;
        this.endFrame = options.endFrame || 0;
        this.x = options.x !== undefined ? options.x : 50; // Position as percentage (0-100)
        this.y = options.y !== undefined ? options.y : 50;
        this.positions = options.positions || {}; // Per-frame position overrides
    }

    /**
     * Check if layer is visible in given frame
     */
    isVisibleInFrame(frameIndex) {
        return frameIndex >= this.startFrame && frameIndex <= this.endFrame;
    }

    /**
     * Get position for specific frame (handles per-frame overrides)
     */
    getPositionForFrame(frameIndex) {
        // If no positions object, use default x/y
        if (!this.positions || Object.keys(this.positions).length === 0) {
            return { x: this.x, y: this.y };
        }

        // Check if this frame has a specific position
        if (this.positions[frameIndex]) {
            return this.positions[frameIndex];
        }

        // Find the most recent frame before this one that has a position
        let lastSetFrame = -1;
        for (let frame in this.positions) {
            const f = parseInt(frame);
            if (f < frameIndex && f > lastSetFrame) {
                lastSetFrame = f;
            }
        }

        // If found a previous position, use it
        if (lastSetFrame >= 0) {
            return this.positions[lastSetFrame];
        }

        // Otherwise use default
        return { x: this.x, y: this.y };
    }

    /**
     * Set position for specific frame
     */
    setPositionForFrame(frameIndex, x, y) {
        if (!this.positions) {
            this.positions = {};
        }
        this.positions[frameIndex] = { x, y };
    }

    /**
     * Check if layer has animated positions or sizes
     */
    hasAnimation() {
        const hasPositions = this.positions && Object.keys(this.positions).length > 0;
        const hasSizes = this.sizes && Object.keys(this.sizes).length > 0;
        return hasPositions || hasSizes;
    }

    /**
     * Abstract method to be implemented by subclasses
     * Draw the layer on the canvas context at the given frame
     */
    draw(ctx, canvasWidth, canvasHeight, frameIndex) {
        throw new Error('draw() must be implemented by subclass');
    }

    /**
     * Abstract method to be implemented by subclasses
     * Check if position (x, y as percentages) is within this layer's bounds
     */
    isAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        throw new Error('isAtPosition() must be implemented by subclass');
    }

    /**
     * Serialize layer to JSON
     */
    toJSON() {
        return {
            id: this.id,
            startFrame: this.startFrame,
            endFrame: this.endFrame,
            x: this.x,
            y: this.y,
            positions: this.positions
        };
    }
}
