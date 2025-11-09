import { TextLayer } from './TextLayer.js';
import { ImageLayer } from './ImageLayer.js';

/**
 * Manages all layers (text, image, etc.)
 */
export class LayerManager {
    constructor() {
        this.layers = [];
        this.selectedLayerId = null;
        this.draggingLayerId = null;
        this.dragOffset = { x: 0, y: 0 };
        this.resizingLayerId = null;
        this.resizingCorner = null;
        this.resizeStartPos = null;
        this.resizeStartSize = null;
    }

    /**
     * Add a layer
     */
    addLayer(layer) {
        this.layers.push(layer);
        this.selectedLayerId = layer.id;
        return layer;
    }

    /**
     * Remove a layer by ID
     */
    removeLayer(layerId) {
        this.layers = this.layers.filter(layer => layer.id !== layerId);
        if (this.selectedLayerId === layerId) {
            this.selectedLayerId = null;
        }
        if (this.draggingLayerId === layerId) {
            this.draggingLayerId = null;
        }
    }

    /**
     * Get layer by ID
     */
    getLayer(layerId) {
        return this.layers.find(layer => layer.id === layerId);
    }

    /**
     * Get all layers
     */
    getAllLayers() {
        return this.layers;
    }

    /**
     * Get layers visible in a specific frame
     */
    getVisibleLayers(frameIndex) {
        return this.layers.filter(layer => layer.isVisibleInFrame(frameIndex));
    }

    /**
     * Get text layers
     */
    getTextLayers() {
        return this.layers.filter(layer => layer.type === 'text');
    }

    /**
     * Get image layers
     */
    getImageLayers() {
        return this.layers.filter(layer => layer.type === 'image');
    }

    /**
     * Find layer at position (top to bottom based on z-order)
     */
    findLayerAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        // Check layers in reverse order (last added = on top)
        for (let i = this.layers.length - 1; i >= 0; i--) {
            const layer = this.layers[i];

            // Skip if not visible in current frame
            if (!layer.isVisibleInFrame(frameIndex)) {
                continue;
            }

            if (layer.isAtPosition(x, y, frameIndex, canvasWidth, canvasHeight)) {
                return layer;
            }
        }
        return null;
    }

    /**
     * Select a layer
     */
    selectLayer(layerId) {
        this.selectedLayerId = layerId;
    }

    /**
     * Get selected layer
     */
    getSelectedLayer() {
        return this.getLayer(this.selectedLayerId);
    }

    /**
     * Start dragging a layer
     */
    startDragging(layerId, dragOffset) {
        this.draggingLayerId = layerId;
        this.dragOffset = dragOffset;
    }

    /**
     * Stop dragging
     */
    stopDragging() {
        this.draggingLayerId = null;
    }

    /**
     * Update dragging layer position
     */
    updateDraggingPosition(x, y, frameIndex) {
        if (!this.draggingLayerId) return null;

        const layer = this.getLayer(this.draggingLayerId);
        if (!layer) return null;

        const newX = Math.max(0, Math.min(100, x + this.dragOffset.x));
        const newY = Math.max(0, Math.min(100, y + this.dragOffset.y));

        layer.setPositionForFrame(frameIndex, newX, newY);

        return { x: newX, y: newY };
    }

    /**
     * Check if position is at a resize corner (only for selected image layer)
     */
    findCornerAtPosition(x, y, frameIndex, canvasWidth, canvasHeight) {
        const layer = this.getSelectedLayer();
        if (!layer || layer.type !== 'image') return null;
        if (!layer.isVisibleInFrame(frameIndex)) return null;

        const corner = layer.getCornerAtPosition(x, y, frameIndex, canvasWidth, canvasHeight);
        if (corner) {
            return { layerId: layer.id, corner };
        }
        return null;
    }

    /**
     * Start resizing a layer
     */
    startResizing(layerId, corner, startPos, startSize) {
        this.resizingLayerId = layerId;
        this.resizingCorner = corner;
        this.resizeStartPos = startPos;
        this.resizeStartSize = startSize;
    }

    /**
     * Stop resizing
     */
    stopResizing() {
        this.resizingLayerId = null;
        this.resizingCorner = null;
        this.resizeStartPos = null;
        this.resizeStartSize = null;
    }

    /**
     * Update resizing layer size
     */
    updateResizingSize(x, y, frameIndex, canvasWidth, canvasHeight) {
        if (!this.resizingLayerId) return null;

        const layer = this.getLayer(this.resizingLayerId);
        if (!layer || layer.type !== 'image') return null;

        const dx = x - this.resizeStartPos.x;
        const dy = y - this.resizeStartPos.y;

        let newWidth = this.resizeStartSize.width;
        let newHeight = this.resizeStartSize.height;

        // Calculate new size based on corner being dragged
        const aspectRatio = layer.image.height / layer.image.width;

        switch (this.resizingCorner) {
            case 'se': // bottom-right
                newWidth = this.resizeStartSize.width + dx;
                newHeight = 0; // auto
                break;
            case 'sw': // bottom-left
                newWidth = this.resizeStartSize.width - dx;
                newHeight = 0;
                break;
            case 'ne': // top-right
                newWidth = this.resizeStartSize.width + dx;
                newHeight = 0;
                break;
            case 'nw': // top-left
                newWidth = this.resizeStartSize.width - dx;
                newHeight = 0;
                break;
        }

        // Ensure minimum size
        newWidth = Math.max(5, newWidth);

        layer.setSizeForFrame(frameIndex, newWidth, newHeight);

        return { width: newWidth, height: newHeight };
    }

    /**
     * Clear all layers
     */
    clearAll() {
        this.layers = [];
        this.selectedLayerId = null;
        this.draggingLayerId = null;
    }

    /**
     * Get layer count
     */
    getLayerCount() {
        return this.layers.length;
    }

    /**
     * Serialize all layers to JSON
     */
    toJSON() {
        return {
            layers: this.layers.map(layer => layer.toJSON()),
            selectedLayerId: this.selectedLayerId
        };
    }

    /**
     * Load layers from JSON
     */
    async fromJSON(data) {
        this.layers = [];
        for (const layerData of data.layers || []) {
            let layer;
            if (layerData.type === 'text') {
                layer = TextLayer.fromJSON(layerData);
            } else if (layerData.type === 'image') {
                layer = await ImageLayer.fromJSON(layerData);
            }
            if (layer) {
                this.layers.push(layer);
            }
        }
        this.selectedLayerId = data.selectedLayerId || null;
    }
}
