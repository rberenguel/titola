import { Layer } from './Layer.js';

/**
 * Image overlay layer
 */
export class ImageLayer extends Layer {
    constructor(options = {}) {
        super(options);

        this.type = 'image';
        this.name = options.name || 'Image';
        this.image = options.image || null; // HTMLImageElement
        this.imageData = options.imageData || null; // Base64 or URL for serialization
        this.width = options.width || 50; // Width as percentage (0-100)
        this.height = options.height || 0; // Height as percentage, 0 = auto (maintain aspect ratio)
        this.opacity = options.opacity !== undefined ? options.opacity : 1.0;
        this.sizes = options.sizes || {}; // Per-frame size overrides {frameIndex: {width, height}}
    }

    /**
     * Load image from file
     */
    async loadFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    this.image = img;
                    this.imageData = e.target.result; // Store base64 for serialization
                    this.name = file.name;
                    resolve(img);
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * Load image from base64 or URL
     */
    async loadFromData(imageData) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.image = img;
                this.imageData = imageData;
                resolve(img);
            };
            img.onerror = reject;
            img.src = imageData;
        });
    }

    /**
     * Get size for specific frame (handles per-frame overrides)
     */
    getSizeForFrame(frameIndex) {
        // Check if this frame has a specific size
        if (this.sizes && this.sizes[frameIndex]) {
            return this.sizes[frameIndex];
        }

        // Find the most recent frame before this one that has a size
        let lastSetFrame = -1;
        for (let frame in this.sizes) {
            const f = parseInt(frame);
            if (f < frameIndex && f > lastSetFrame) {
                lastSetFrame = f;
            }
        }

        // If found a previous size, use it
        if (lastSetFrame >= 0) {
            return this.sizes[lastSetFrame];
        }

        // Otherwise use default
        return { width: this.width, height: this.height };
    }

    /**
     * Set size for specific frame
     */
    setSizeForFrame(frameIndex, width, height) {
        if (!this.sizes) {
            this.sizes = {};
        }
        this.sizes[frameIndex] = { width, height };
    }

    /**
     * Calculate actual dimensions maintaining aspect ratio
     */
    getActualDimensions(canvasWidth, canvasHeight, frameIndex = 0) {
        if (!this.image) return { width: 0, height: 0 };

        const size = this.getSizeForFrame(frameIndex);
        const actualWidth = (size.width / 100) * canvasWidth;

        // If height is 0, calculate it to maintain aspect ratio
        let actualHeight;
        if (size.height === 0) {
            const aspectRatio = this.image.height / this.image.width;
            actualHeight = actualWidth * aspectRatio;
        } else {
            actualHeight = (size.height / 100) * canvasHeight;
        }

        return { width: actualWidth, height: actualHeight };
    }

    /**
     * Draw image layer on canvas
     */
    draw(ctx, canvasWidth, canvasHeight, frameIndex, isSelected = false) {
        if (!this.image) return;

        const pos = this.getPositionForFrame(frameIndex);
        const x = (pos.x / 100) * canvasWidth;
        const y = (pos.y / 100) * canvasHeight;

        const { width, height } = this.getActualDimensions(canvasWidth, canvasHeight, frameIndex);

        // Save context for opacity
        ctx.save();
        ctx.globalAlpha = this.opacity;

        // Draw image centered on position
        ctx.drawImage(
            this.image,
            x - width / 2,
            y - height / 2,
            width,
            height
        );

        ctx.restore();

        // Draw position marker and bounding box if selected
        if (isSelected) {
            // Draw bounding box
            ctx.strokeStyle = '#859900';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(
                x - width / 2,
                y - height / 2,
                width,
                height
            );
            ctx.setLineDash([]);

            // Draw corner resize handles
            const handleSize = 10;
            ctx.fillStyle = '#859900';
            const corners = this.getCornerPositions(x, y, width, height);

            corners.forEach(corner => {
                ctx.fillRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
                ctx.strokeStyle = '#fdf6e3';
                ctx.lineWidth = 2;
                ctx.strokeRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
            });

            // Draw center marker
            ctx.fillStyle = '#859900';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fdf6e3';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    /**
     * Get corner positions for resize handles
     */
    getCornerPositions(centerX, centerY, width, height) {
        const left = centerX - width / 2;
        const right = centerX + width / 2;
        const top = centerY - height / 2;
        const bottom = centerY + height / 2;

        return [
            { x: left, y: top, corner: 'nw' },
            { x: right, y: top, corner: 'ne' },
            { x: left, y: bottom, corner: 'sw' },
            { x: right, y: bottom, corner: 'se' }
        ];
    }

    /**
     * Check if position is at a corner resize handle
     */
    getCornerAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        if (!this.image) return null;

        const pos = this.getPositionForFrame(frameIndex);
        const centerX = (pos.x / 100) * canvasWidth;
        const centerY = (pos.y / 100) * canvasHeight;
        const { width, height } = this.getActualDimensions(canvasWidth, canvasHeight, frameIndex);

        const corners = this.getCornerPositions(centerX, centerY, width, height);
        const handleSize = 10;
        const xPx = (x / 100) * canvasWidth;
        const yPx = (y / 100) * canvasHeight;

        for (const corner of corners) {
            const dx = Math.abs(corner.x - xPx);
            const dy = Math.abs(corner.y - yPx);
            if (dx <= handleSize / 2 && dy <= handleSize / 2) {
                return corner.corner;
            }
        }

        return null;
    }

    /**
     * Check if position is within image bounds
     */
    isAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        if (!this.image) return false;

        const pos = this.getPositionForFrame(frameIndex);
        const { width, height } = this.getActualDimensions(canvasWidth, canvasHeight, frameIndex);

        const imgLeft = pos.x - (width / canvasWidth * 100) / 2;
        const imgRight = pos.x + (width / canvasWidth * 100) / 2;
        const imgTop = pos.y - (height / canvasHeight * 100) / 2;
        const imgBottom = pos.y + (height / canvasHeight * 100) / 2;

        return x >= imgLeft && x <= imgRight && y >= imgTop && y <= imgBottom;
    }

    /**
     * Serialize to JSON
     */
    toJSON() {
        return {
            ...super.toJSON(),
            type: 'image',
            name: this.name,
            imageData: this.imageData,
            width: this.width,
            height: this.height,
            opacity: this.opacity,
            sizes: this.sizes
        };
    }

    /**
     * Create ImageLayer from JSON
     */
    static async fromJSON(data) {
        const layer = new ImageLayer(data);
        if (data.imageData) {
            await layer.loadFromData(data.imageData);
        }
        return layer;
    }
}
