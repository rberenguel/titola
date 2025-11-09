import { Layer } from './Layer.js';

/**
 * Text overlay layer
 */
export class TextLayer extends Layer {
    constructor(options = {}) {
        super(options);

        this.type = 'text';
        this.text = options.text || '';
        this.fontSize = options.fontSize || 32;
        this.fontFamily = options.fontFamily || 'Arial';
        this.textColor = options.textColor || '#ffffff';
        this.strokeColor = options.strokeColor || '#000000';
        this.strokeWidth = options.strokeWidth !== undefined ? options.strokeWidth : 2;
        this.bgColor = options.bgColor || '#000000';
        this.useBgColor = options.useBgColor !== undefined ? options.useBgColor : true;
        this.bgPadding = options.bgPadding !== undefined ? options.bgPadding : 8;
        this.bgWidth = options.bgWidth || 0; // 0 = auto
        this.bgHeight = options.bgHeight || 0; // 0 = auto
    }

    /**
     * Draw text layer on canvas
     */
    draw(ctx, canvasWidth, canvasHeight, frameIndex, isSelected = false) {
        const pos = this.getPositionForFrame(frameIndex);
        const x = (pos.x / 100) * canvasWidth;
        const y = (pos.y / 100) * canvasHeight;

        // Set font
        ctx.font = `${this.fontSize}px ${this.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Measure text for background
        const metrics = ctx.measureText(this.text);
        const textWidth = metrics.width;
        const textHeight = this.fontSize;

        // Draw background if enabled
        if (this.useBgColor) {
            const padding = this.bgPadding || 8;

            // Use custom dimensions if specified, otherwise auto-size
            let bgWidth, bgHeight;
            if (this.bgWidth && this.bgWidth > 0) {
                bgWidth = (this.bgWidth / 100) * canvasWidth;
            } else {
                bgWidth = textWidth + padding * 2;
            }

            if (this.bgHeight && this.bgHeight > 0) {
                bgHeight = (this.bgHeight / 100) * canvasHeight;
            } else {
                bgHeight = textHeight + padding * 2;
            }

            ctx.fillStyle = this.bgColor;
            ctx.fillRect(
                x - bgWidth / 2,
                y - bgHeight / 2,
                bgWidth,
                bgHeight
            );
        }

        // Draw stroke
        if (this.strokeWidth > 0) {
            ctx.strokeStyle = this.strokeColor;
            ctx.lineWidth = this.strokeWidth;
            ctx.strokeText(this.text, x, y);
        }

        // Draw fill
        ctx.fillStyle = this.textColor;
        ctx.fillText(this.text, x, y);

        // Draw position marker if selected
        if (isSelected) {
            ctx.fillStyle = this.id === 'preview' ? '#cb4b16' : '#859900';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fdf6e3';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    /**
     * Check if position is within text bounds
     */
    isAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        const pos = this.getPositionForFrame(frameIndex);

        // Create temporary canvas to measure text
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.font = `${this.fontSize}px ${this.fontFamily}`;
        const metrics = tempCtx.measureText(this.text);
        const textWidth = metrics.width;
        const textHeight = this.fontSize;

        // Calculate background dimensions (same as draw method)
        let bgWidth, bgHeight;
        if (this.useBgColor) {
            const padding = this.bgPadding || 8;
            if (this.bgWidth && this.bgWidth > 0) {
                bgWidth = this.bgWidth;
            } else {
                bgWidth = (textWidth / canvasWidth) * 100 + (padding * 2 / canvasWidth) * 100;
            }
            if (this.bgHeight && this.bgHeight > 0) {
                bgHeight = this.bgHeight;
            } else {
                bgHeight = (textHeight / canvasHeight) * 100 + (padding * 2 / canvasHeight) * 100;
            }
        } else {
            // No background, use text dimensions
            bgWidth = (textWidth / canvasWidth) * 100;
            bgHeight = (textHeight / canvasHeight) * 100;
        }

        // Check if click is within the text/background bounds
        const left = pos.x - bgWidth / 2;
        const right = pos.x + bgWidth / 2;
        const top = pos.y - bgHeight / 2;
        const bottom = pos.y + bgHeight / 2;

        return x >= left && x <= right && y >= top && y <= bottom;
    }

    /**
     * Serialize to JSON
     */
    toJSON() {
        return {
            ...super.toJSON(),
            type: 'text',
            text: this.text,
            fontSize: this.fontSize,
            fontFamily: this.fontFamily,
            textColor: this.textColor,
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            bgColor: this.bgColor,
            useBgColor: this.useBgColor,
            bgPadding: this.bgPadding,
            bgWidth: this.bgWidth,
            bgHeight: this.bgHeight
        };
    }

    /**
     * Create TextLayer from JSON
     */
    static fromJSON(data) {
        return new TextLayer(data);
    }
}
