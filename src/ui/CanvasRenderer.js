/**
 * Handles canvas rendering of frames and layers
 */
export class CanvasRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
    }

    /**
     * Set canvas dimensions
     */
    setDimensions(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
    }

    /**
     * Clear canvas
     */
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Render a frame with all layers
     */
    renderFrame(frameCache, frameIndex, layerManager, previewLayer = null, editingLayerId = null) {
        const frame = frameCache.getFrame(frameIndex);
        if (!frame) return;

        // Clear and draw frame
        this.clear();
        const imageData = frameCache.getImageData(frameIndex);
        this.ctx.putImageData(imageData, 0, 0);

        // Get all layers visible in this frame
        const visibleLayers = layerManager.getVisibleLayers(frameIndex);

        // Draw each layer
        visibleLayers.forEach(layer => {
            // Skip text layer being edited (preview will show it instead)
            // But don't skip image layers, as they don't have live preview
            if (layer.id === editingLayerId && layer.type === 'text') {
                return;
            }

            // Only show selection/edit indicators when actually editing
            const isSelected = layer.id === editingLayerId;
            layer.draw(this.ctx, this.canvas.width, this.canvas.height, frameIndex, isSelected);
        });

        // Draw preview layer if active
        if (previewLayer && previewLayer.isVisibleInFrame(frameIndex)) {
            previewLayer.draw(this.ctx, this.canvas.width, this.canvas.height, frameIndex, true);
        }
    }

    /**
     * Render frame with layers to a different context (for export)
     */
    renderFrameToContext(ctx, frameCache, frameIndex, layerManager) {
        const frame = frameCache.getFrame(frameIndex);
        if (!frame) return;

        // Clear and draw frame
        const imageData = frameCache.getImageData(frameIndex);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.putImageData(imageData, 0, 0);

        // Get all layers visible in this frame
        const visibleLayers = layerManager.getVisibleLayers(frameIndex);

        // Draw each layer (no selection markers for export)
        visibleLayers.forEach(layer => {
            layer.draw(ctx, ctx.canvas.width, ctx.canvas.height, frameIndex, false);
        });
    }

    /**
     * Get canvas
     */
    getCanvas() {
        return this.canvas;
    }

    /**
     * Get context
     */
    getContext() {
        return this.ctx;
    }
}
