import { TextLayer } from '../layers/TextLayer.js';
import { ImageLayer } from '../layers/ImageLayer.js';

/**
 * Manages UI controls and interactions
 */
export class UIController {
    constructor(editor) {
        this.editor = editor;
        this.textListCollapsed = false;
        this.editingLayerId = null;
        this.previewLayer = null;

        this.initElements();
    }

    /**
     * Initialize DOM element references
     */
    initElements() {
        // File inputs
        this.fileInput = document.getElementById('fileInput');
        this.imageInput = document.getElementById('imageInput');
        this.videoInput = document.getElementById('videoInput');

        // Canvas and timeline
        this.canvas = this.editor.renderer.getCanvas();
        this.timeline = document.getElementById('timeline');

        // Form elements
        this.textForm = document.getElementById('textForm');
        this.imageForm = document.getElementById('imageForm');
        this.addNewButton = document.getElementById('addNewButton');
        this.addNewImageButton = document.getElementById('addNewImageButton');

        // Text form fields
        this.textContent = document.getElementById('textContent');
        this.startFrame = document.getElementById('startFrame');
        this.endFrame = document.getElementById('endFrame');
        this.fontSize = document.getElementById('fontSize');
        this.fontFamily = document.getElementById('fontFamily');
        this.textColor = document.getElementById('textColor');
        this.strokeColor = document.getElementById('strokeColor');
        this.strokeWidth = document.getElementById('strokeWidth');
        this.bgColor = document.getElementById('bgColor');
        this.useBgColor = document.getElementById('useBgColor');
        this.bgPadding = document.getElementById('bgPadding');
        this.bgWidth = document.getElementById('bgWidth');
        this.bgHeight = document.getElementById('bgHeight');
        this.textX = document.getElementById('textX');
        this.textY = document.getElementById('textY');

        // Image form fields
        this.imageName = document.getElementById('imageName');
        this.imageStartFrame = document.getElementById('imageStartFrame');
        this.imageEndFrame = document.getElementById('imageEndFrame');
        this.imageWidth = document.getElementById('imageWidth');
        this.imageOpacity = document.getElementById('imageOpacity');
        this.imageX = document.getElementById('imageX');
        this.imageY = document.getElementById('imageY');
        this.imageEditButtons = document.getElementById('imageEditButtons');

        // Layer list
        this.layerList = document.getElementById('textList'); // Rename to layerList in HTML
        this.layerCount = document.getElementById('textCount');
        this.emptyMessage = document.getElementById('emptyTextMessage');
        this.layerListContainer = document.getElementById('textListContainer');
        this.layerListToggle = document.getElementById('textListToggle');

        // Export
        this.exportProgress = document.getElementById('exportProgress');
        this.progressFill = document.getElementById('progressFill');
        this.optimizeSize = document.getElementById('optimizeSize');
        this.loopOnce = document.getElementById('loopOnce');
        this.speedMultiplier = document.getElementById('speedMultiplier');

        // Mode indicators
        this.formModeTitle = document.getElementById('formModeTitle');
        this.editModeIndicator = document.getElementById('editModeIndicator');
        this.addModeButtons = document.getElementById('addModeButtons');
        this.editModeButtons = document.getElementById('editModeButtons');

        // Frame info
        this.currentFrameEl = document.getElementById('currentFrame');
        this.totalFramesEl = document.getElementById('totalFrames');
        this.frameTimeEl = document.getElementById('frameTime');

        // Editor section
        this.editorSection = document.getElementById('editorSection');

        // Video trim controls
        this.videoTrimSection = document.getElementById('videoTrimSection');
        this.videoInfo = document.getElementById('videoInfo');
        this.videoStartTime = document.getElementById('videoStartTime');
        this.videoEndTime = document.getElementById('videoEndTime');

        // Modal
        this.successModal = document.getElementById('successModal');
    }

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        // File input
        this.fileInput.addEventListener('change', (e) => this.editor.loadFile(e));

        // Image input
        if (this.imageInput) {
            this.imageInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    this.editor.loadImageOverlay(file);
                    this.imageInput.value = ''; // Reset input
                }
            });
        }

        // Timeline
        this.timeline.addEventListener('input', (e) => {
            this.editor.seekToFrame(parseInt(e.target.value));
        });

        // Canvas interaction
        this.canvas.addEventListener('mousedown', (e) => this.onCanvasMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onCanvasMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onCanvasMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.onCanvasMouseUp(e));

        // Live preview for text form
        const formInputs = [
            'textContent', 'fontSize', 'fontFamily', 'textColor',
            'strokeColor', 'strokeWidth', 'bgColor', 'useBgColor',
            'bgPadding', 'bgWidth', 'bgHeight', 'textX', 'textY'
        ];

        formInputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => this.updatePreview());
                el.addEventListener('change', () => this.updatePreview());
            }
        });
    }

    /**
     * Show editor UI after file is loaded
     */
    showEditor() {
        this.editorSection.classList.add('active');
        this.textForm.style.display = 'none';
        if (this.imageForm) this.imageForm.style.display = 'none';
        this.addNewButton.style.display = 'block';
        if (this.addNewImageButton) this.addNewImageButton.style.display = 'block';
    }

    /**
     * Update timeline UI
     */
    updateTimeline(frameCount) {
        this.timeline.max = frameCount - 1;
        this.totalFramesEl.textContent = frameCount;
        this.endFrame.max = frameCount - 1;
        this.endFrame.value = frameCount - 1;
        if (this.imageEndFrame) {
            this.imageEndFrame.max = frameCount - 1;
            this.imageEndFrame.value = frameCount - 1;
        }
    }

    /**
     * Update frame info display
     */
    updateFrameInfo(frameIndex, totalFrames, delay) {
        this.currentFrameEl.textContent = frameIndex + 1;
        this.timeline.value = frameIndex;
        this.frameTimeEl.textContent = `(${delay}ms)`;

        // Update position fields if editing or preview is active
        if (this.editingLayerId) {
            const layer = this.editor.layerManager.getLayer(this.editingLayerId);
            if (layer) {
                const pos = layer.getPositionForFrame(frameIndex);
                if (layer.type === 'text') {
                    this.textX.value = Math.round(pos.x);
                    this.textY.value = Math.round(pos.y);
                } else if (layer.type === 'image') {
                    if (this.imageX) this.imageX.value = Math.round(pos.x);
                    if (this.imageY) this.imageY.value = Math.round(pos.y);
                }
            }
        } else if (this.previewLayer) {
            const pos = this.previewLayer.getPositionForFrame(frameIndex);
            if (this.previewLayer.type === 'text') {
                this.textX.value = Math.round(pos.x);
                this.textY.value = Math.round(pos.y);
            } else if (this.previewLayer.type === 'image') {
                if (this.imageX) this.imageX.value = Math.round(pos.x);
                if (this.imageY) this.imageY.value = Math.round(pos.y);
            }
        }
    }

    /**
     * Canvas mouse down handler
     */
    onCanvasMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        // PRIORITY 1: Check if clicking on preview (highest priority when editing)
        if (this.previewLayer && this.previewLayer.isVisibleInFrame(this.editor.currentFrameIndex)) {
            const previewClickable = this.previewLayer.isAtPosition(
                x, y, this.editor.currentFrameIndex,
                this.canvas.width, this.canvas.height
            );
            if (previewClickable) {
                const previewPos = this.previewLayer.getPositionForFrame(this.editor.currentFrameIndex);
                this.editor.layerManager.startDragging('preview', {
                    x: previewPos.x - x,
                    y: previewPos.y - y
                });
                this.canvas.classList.add('dragging');
                return;
            }
        }

        // PRIORITY 2: Check if clicking on resize corner (only if editing an image)
        if (this.editingLayerId && !this.previewLayer) {
            const editingLayer = this.editor.layerManager.getLayer(this.editingLayerId);
            if (editingLayer && editingLayer.type === 'image') {
                const cornerInfo = this.editor.layerManager.findCornerAtPosition(
                    x, y, this.editor.currentFrameIndex,
                    this.canvas.width, this.canvas.height
                );

                if (cornerInfo) {
                    // Start resizing
                    const size = editingLayer.getSizeForFrame(this.editor.currentFrameIndex);
                    this.editor.layerManager.startResizing(cornerInfo.layerId, cornerInfo.corner, { x, y }, size);
                    this.canvas.classList.add('resizing');
                    return;
                }
            }
        }

        // PRIORITY 3: Check if clicking on layer being edited (if not preview)
        if (this.editingLayerId && !this.previewLayer) {
            const editingLayer = this.editor.layerManager.getLayer(this.editingLayerId);
            if (editingLayer &&
                editingLayer.isVisibleInFrame(this.editor.currentFrameIndex) &&
                editingLayer.isAtPosition(x, y, this.editor.currentFrameIndex, this.canvas.width, this.canvas.height)) {
                const layerPos = editingLayer.getPositionForFrame(this.editor.currentFrameIndex);
                this.editor.layerManager.startDragging(editingLayer.id, {
                    x: layerPos.x - x,
                    y: layerPos.y - y
                });
                this.canvas.classList.add('dragging');
                return;
            }
        }

        // PRIORITY 4: Check if clicking on existing layer (but only to select, not drag)
        const clickedLayer = this.editor.layerManager.findLayerAtPosition(
            x, y, this.editor.currentFrameIndex,
            this.canvas.width, this.canvas.height
        );

        if (clickedLayer) {
            // Only select the layer, don't drag it unless it's being edited
            this.editor.layerManager.selectLayer(clickedLayer.id);
            this.updateLayerList();
            return;
        }

        // PRIORITY 5: Empty canvas click - set position if editing
        if (this.previewLayer || this.editingLayerId) {
            // If preview is active or editing, clicking sets position
            if (this.previewLayer && this.previewLayer.type === 'text') {
                this.textX.value = Math.round(x);
                this.textY.value = Math.round(y);
            } else if (this.previewLayer && this.previewLayer.type === 'image') {
                if (this.imageX) this.imageX.value = Math.round(x);
                if (this.imageY) this.imageY.value = Math.round(y);
            }
            this.updatePreview();
        } else {
            // Place new layer position
            this.textX.value = Math.round(x);
            this.textY.value = Math.round(y);
            if (this.imageX) this.imageX.value = Math.round(x);
            if (this.imageY) this.imageY.value = Math.round(y);
        }
    }

    /**
     * Canvas mouse move handler
     */
    onCanvasMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        // Handle resizing
        if (this.editor.layerManager.resizingLayerId) {
            this.editor.layerManager.updateResizingSize(
                x, y, this.editor.currentFrameIndex,
                this.canvas.width, this.canvas.height
            );
            this.editor.render();
            return;
        }

        // Handle dragging
        if (!this.editor.layerManager.draggingLayerId) return;

        if (this.editor.layerManager.draggingLayerId === 'preview') {
            // Dragging preview - calculate new position
            const newX = Math.max(0, Math.min(100, x + this.editor.layerManager.dragOffset.x));
            const newY = Math.max(0, Math.min(100, y + this.editor.layerManager.dragOffset.y));

            if (this.previewLayer) {
                this.previewLayer.setPositionForFrame(this.editor.currentFrameIndex, newX, newY);

                if (this.previewLayer.type === 'text') {
                    this.textX.value = Math.round(newX);
                    this.textY.value = Math.round(newY);
                } else if (this.previewLayer.type === 'image') {
                    if (this.imageX) this.imageX.value = Math.round(newX);
                    if (this.imageY) this.imageY.value = Math.round(newY);
                }
            }
        } else {
            // Dragging real layer
            const pos = this.editor.layerManager.updateDraggingPosition(x, y, this.editor.currentFrameIndex);

            // If editing this layer, update form fields
            if (this.editingLayerId === this.editor.layerManager.draggingLayerId && pos) {
                const layer = this.editor.layerManager.getLayer(this.editingLayerId);
                if (layer && layer.type === 'text') {
                    this.textX.value = Math.round(pos.x);
                    this.textY.value = Math.round(pos.y);
                } else if (layer && layer.type === 'image') {
                    if (this.imageX) this.imageX.value = Math.round(pos.x);
                    if (this.imageY) this.imageY.value = Math.round(pos.y);
                }
            }
        }

        this.editor.render();
    }

    /**
     * Canvas mouse up handler
     */
    onCanvasMouseUp(e) {
        if (this.editor.layerManager.resizingLayerId) {
            this.editor.layerManager.stopResizing();
            this.canvas.classList.remove('resizing');
        }
        if (this.editor.layerManager.draggingLayerId) {
            this.editor.layerManager.stopDragging();
            this.canvas.classList.remove('dragging');
        }
    }

    /**
     * Show text add form
     */
    showAddTextForm() {
        this.textForm.style.display = 'block';
        this.addNewButton.style.display = 'none';
        this.startFrame.value = this.editor.currentFrameIndex;
        this.endFrame.value = this.editor.frameCount - 1;
        this.textContent.focus();
    }

    /**
     * Hide text form
     */
    hideTextForm() {
        this.textContent.value = '';
        this.previewLayer = null;
        this.textForm.style.display = 'none';
        this.addNewButton.style.display = 'block';
        this.editor.render();
    }

    /**
     * Update preview layer
     */
    updatePreview() {
        const text = this.textContent.value;

        if (!text.trim()) {
            this.previewLayer = null;
            this.editor.render();
            return;
        }

        // Preserve existing positions if preview already exists
        const existingPositions = this.previewLayer?.positions || {};

        // Create/update preview layer
        this.previewLayer = new TextLayer({
            id: 'preview',
            text: text,
            startFrame: parseInt(this.startFrame.value),
            endFrame: parseInt(this.endFrame.value),
            fontSize: parseInt(this.fontSize.value),
            fontFamily: this.fontFamily.value,
            textColor: this.textColor.value,
            strokeColor: this.strokeColor.value,
            strokeWidth: parseInt(this.strokeWidth.value),
            bgColor: this.bgColor.value,
            useBgColor: this.useBgColor.checked,
            bgPadding: parseInt(this.bgPadding.value),
            bgWidth: parseInt(this.bgWidth.value) || 0,
            bgHeight: parseInt(this.bgHeight.value) || 0,
            x: parseFloat(this.textX.value),
            y: parseFloat(this.textY.value),
            positions: {...existingPositions}
        });

        // If editing, merge position overrides from the layer being edited
        if (this.editingLayerId) {
            const editingLayer = this.editor.layerManager.getLayer(this.editingLayerId);
            if (editingLayer && editingLayer.positions) {
                this.previewLayer.positions = {...editingLayer.positions, ...this.previewLayer.positions};
            }
        }

        this.editor.render();
    }

    /**
     * Add text layer
     */
    addText() {
        if (this.editingLayerId) {
            alert('Please finish editing or cancel first');
            return;
        }

        const text = this.textContent.value;
        if (!text.trim()) {
            alert('Please enter some text');
            return;
        }

        const layer = new TextLayer({
            text: text,
            startFrame: parseInt(this.startFrame.value),
            endFrame: parseInt(this.endFrame.value),
            fontSize: parseInt(this.fontSize.value),
            fontFamily: this.fontFamily.value,
            textColor: this.textColor.value,
            strokeColor: this.strokeColor.value,
            strokeWidth: parseInt(this.strokeWidth.value),
            bgColor: this.bgColor.value,
            useBgColor: this.useBgColor.checked,
            bgPadding: parseInt(this.bgPadding.value),
            bgWidth: parseInt(this.bgWidth.value) || 0,
            bgHeight: parseInt(this.bgHeight.value) || 0,
            x: parseFloat(this.textX.value),
            y: parseFloat(this.textY.value),
            positions: this.previewLayer?.positions ? {...this.previewLayer.positions} : {}
        });

        this.editor.layerManager.addLayer(layer);
        this.updateLayerList();
        this.editor.render();
        this.hideTextForm();
    }

    /**
     * Edit layer
     */
    editLayer(layerId) {
        const layer = this.editor.layerManager.getLayer(layerId);
        if (!layer) return;

        this.editingLayerId = layerId;
        this.editor.layerManager.selectLayer(layerId);

        if (layer.type === 'text') {
            // Show text form
            this.textForm.style.display = 'block';
            this.addNewButton.style.display = 'none';
            if (this.imageForm) this.imageForm.style.display = 'none';
            if (this.addNewImageButton) this.addNewImageButton.style.display = 'none';

            // Populate form
            this.textContent.value = layer.text;
            this.startFrame.value = layer.startFrame;
            this.endFrame.value = layer.endFrame;
            this.fontSize.value = layer.fontSize;
            this.fontFamily.value = layer.fontFamily;
            this.textColor.value = layer.textColor;
            this.strokeColor.value = layer.strokeColor;
            this.strokeWidth.value = layer.strokeWidth;
            this.bgColor.value = layer.bgColor;
            this.useBgColor.checked = layer.useBgColor;
            this.bgPadding.value = layer.bgPadding;
            this.bgWidth.value = layer.bgWidth || 0;
            this.bgHeight.value = layer.bgHeight || 0;

            const pos = layer.getPositionForFrame(this.editor.currentFrameIndex);
            this.textX.value = pos.x;
            this.textY.value = pos.y;

            this.updatePreview();

            // Show edit mode UI
            this.addModeButtons.style.display = 'none';
            this.editModeButtons.style.display = 'block';
            this.editModeIndicator.style.display = 'inline';
            this.formModeTitle.textContent = 'Edit Text';
        } else if (layer.type === 'image') {
            this.editImageLayer(layer);
        }

        // Navigate to visible frame
        if (this.editor.currentFrameIndex < layer.startFrame || this.editor.currentFrameIndex > layer.endFrame) {
            this.editor.seekToFrame(layer.startFrame);
        } else {
            this.editor.render();
        }
    }

    /**
     * Edit image layer
     */
    editImageLayer(layer) {
        if (this.textForm) this.textForm.style.display = 'none';
        if (this.addNewButton) this.addNewButton.style.display = 'none';
        if (this.addNewImageButton) this.addNewImageButton.style.display = 'none';
        if (this.imageForm) this.imageForm.style.display = 'block';

        // Populate form
        this.imageName.value = layer.name;
        this.imageStartFrame.value = layer.startFrame;
        this.imageEndFrame.value = layer.endFrame;

        const size = layer.getSizeForFrame(this.editor.currentFrameIndex);
        this.imageWidth.value = size.width;
        this.imageOpacity.value = layer.opacity;

        const pos = layer.getPositionForFrame(this.editor.currentFrameIndex);
        this.imageX.value = pos.x;
        this.imageY.value = pos.y;

        this.editModeIndicator.style.display = 'inline';
        this.formModeTitle.textContent = 'Edit Image';
    }

    /**
     * Update image layer
     */
    updateImageLayer() {
        if (!this.editingLayerId) return;

        const layer = this.editor.layerManager.getLayer(this.editingLayerId);
        if (!layer || layer.type !== 'image') return;

        layer.startFrame = parseInt(this.imageStartFrame.value);
        layer.endFrame = parseInt(this.imageEndFrame.value);
        layer.width = parseFloat(this.imageWidth.value);
        layer.opacity = parseFloat(this.imageOpacity.value);
        layer.x = parseFloat(this.imageX.value);
        layer.y = parseFloat(this.imageY.value);

        this.cancelImageEdit();
        this.updateLayerList();
        this.editor.render();
    }

    /**
     * Cancel image edit
     */
    cancelImageEdit() {
        this.editingLayerId = null;
        this.editModeIndicator.style.display = 'none';
        this.formModeTitle.textContent = 'Add Text';
        if (this.imageForm) this.imageForm.style.display = 'none';
        if (this.addNewButton) this.addNewButton.style.display = 'block';
        if (this.addNewImageButton) this.addNewImageButton.style.display = 'block';
        this.editor.render();
    }

    /**
     * Update layer
     */
    updateLayer() {
        if (!this.editingLayerId) return;

        const layer = this.editor.layerManager.getLayer(this.editingLayerId);
        if (!layer) return;

        if (layer.type === 'text') {
            const text = this.textContent.value;
            if (!text.trim()) {
                alert('Please enter some text');
                return;
            }

            layer.text = text;
            layer.startFrame = parseInt(this.startFrame.value);
            layer.endFrame = parseInt(this.endFrame.value);
            layer.fontSize = parseInt(this.fontSize.value);
            layer.fontFamily = this.fontFamily.value;
            layer.textColor = this.textColor.value;
            layer.strokeColor = this.strokeColor.value;
            layer.strokeWidth = parseInt(this.strokeWidth.value);
            layer.bgColor = this.bgColor.value;
            layer.useBgColor = this.useBgColor.checked;
            layer.bgPadding = parseInt(this.bgPadding.value);
            layer.bgWidth = parseInt(this.bgWidth.value) || 0;
            layer.bgHeight = parseInt(this.bgHeight.value) || 0;
            layer.x = parseFloat(this.textX.value);
            layer.y = parseFloat(this.textY.value);

            if (this.previewLayer?.positions) {
                layer.positions = {...layer.positions, ...this.previewLayer.positions};
            }
        }

        this.cancelEdit();
        this.updateLayerList();
        this.editor.render();
    }

    /**
     * Cancel edit
     */
    cancelEdit() {
        const layer = this.editor.layerManager.getLayer(this.editingLayerId);
        if (layer && layer.type === 'image') {
            this.cancelImageEdit();
        } else {
            this.editingLayerId = null;
            this.addModeButtons.style.display = 'block';
            this.editModeButtons.style.display = 'none';
            this.editModeIndicator.style.display = 'none';
            this.formModeTitle.textContent = 'Add Text';
            this.hideTextForm();
            this.editor.render();
        }
    }

    /**
     * Remove layer
     */
    removeLayer(layerId) {
        this.editor.layerManager.removeLayer(layerId);
        if (this.editingLayerId === layerId) {
            this.cancelEdit();
        }
        this.updateLayerList();
        this.editor.render();
    }

    /**
     * Select layer
     */
    selectLayer(layerId) {
        this.editor.layerManager.selectLayer(layerId);
        this.updateLayerList();
        this.editor.render();

        // Scroll to visible frame if needed
        const layer = this.editor.layerManager.getLayer(layerId);
        if (layer) {
            if (this.editor.currentFrameIndex < layer.startFrame ||
                this.editor.currentFrameIndex > layer.endFrame) {
                this.editor.seekToFrame(layer.startFrame);
            }
        }
    }

    /**
     * Update layer list UI
     */
    updateLayerList() {
        this.layerList.innerHTML = '';
        const layers = this.editor.layerManager.getAllLayers();
        this.layerCount.textContent = layers.length;

        if (layers.length === 0) {
            this.emptyMessage.style.display = 'block';
            return;
        }

        this.emptyMessage.style.display = 'none';

        layers.forEach((layer, index) => {
            const li = document.createElement('li');
            li.className = 'text-item';
            if (layer.id === this.editor.layerManager.selectedLayerId) {
                li.classList.add('selected');
            }

            const isEditing = layer.id === this.editingLayerId;
            const editButtonText = isEditing ? 'Editing...' : 'Edit';
            const editButtonDisabled = isEditing ? 'disabled' : '';

            const hasAnimation = layer.hasAnimation();
            const animIcon = hasAnimation ? ' <i class="iconoir-keyframe-plus" style="font-size: 14px;"></i>' : '';

            const typeIcon = layer.type === 'text' ? '<i class="iconoir-text" style="font-size: 14px;"></i>' : '<i class="iconoir-media-image" style="font-size: 14px;"></i>';
            const displayName = layer.type === 'text' ?
                `"${layer.text}"` :
                `${layer.name}`;

            li.innerHTML = `
                <div class="text-item-header">
                    <strong>${typeIcon} ${layer.type.charAt(0).toUpperCase() + layer.type.slice(1)} ${index + 1}${animIcon}</strong>
                    <div>
                        <button onclick="app.ui.editLayer(${layer.id}); event.stopPropagation();" ${editButtonDisabled}><i class="iconoir-edit-pencil"></i>${editButtonText}</button>
                        <button class="danger" onclick="app.ui.removeLayer(${layer.id}); event.stopPropagation();"><i class="iconoir-trash"></i>Delete</button>
                    </div>
                </div>
                <div class="text-item-content">
                    ${displayName}<br>
                    Frames: ${layer.startFrame}-${layer.endFrame}
                </div>
            `;

            li.onclick = () => this.selectLayer(layer.id);
            this.layerList.appendChild(li);
        });
    }

    /**
     * Toggle layer list
     */
    toggleLayerList() {
        this.textListCollapsed = !this.textListCollapsed;

        if (this.textListCollapsed) {
            this.layerListContainer.classList.add('collapsed');
            this.layerListToggle.innerHTML = '<i class="iconoir-nav-arrow-right" style="font-size: 14px;"></i>';
        } else {
            this.layerListContainer.classList.remove('collapsed');
            this.layerListToggle.innerHTML = '<i class="iconoir-nav-arrow-down" style="font-size: 14px;"></i>';
        }
    }

    /**
     * Set start frame to current
     */
    setStartFrameToCurrent() {
        this.startFrame.value = this.editor.currentFrameIndex;
        if (this.imageStartFrame) {
            this.imageStartFrame.value = this.editor.currentFrameIndex;
        }
    }

    /**
     * Set end frame to current
     */
    setEndFrameToCurrent() {
        this.endFrame.value = this.editor.currentFrameIndex;
        if (this.imageEndFrame) {
            this.imageEndFrame.value = this.editor.currentFrameIndex;
        }
    }

    /**
     * Show export progress
     */
    showExportProgress() {
        this.exportProgress.style.display = 'block';
    }

    /**
     * Hide export progress
     */
    hideExportProgress() {
        this.exportProgress.style.display = 'none';
        this.progressFill.style.width = '0%';
    }

    /**
     * Update export progress
     */
    updateExportProgress(percent) {
        const p = Math.round(percent * 100);
        this.progressFill.style.width = p + '%';
        this.progressFill.textContent = p + '%';
    }

    /**
     * Get export options
     */
    getExportOptions() {
        return {
            optimizeSize: this.optimizeSize.checked,
            loopOnce: this.loopOnce.checked,
            speedMultiplier: parseFloat(this.speedMultiplier.value) || 1.0
        };
    }

    /**
     * Show video trim controls
     */
    showVideoTrimControls(metadata) {
        const duration = metadata.duration;
        const defaultEnd = Math.min(duration, 10);

        this.videoInfo.textContent = `Duration: ${duration.toFixed(1)}s | Size: ${metadata.width}x${metadata.height}`;
        this.videoStartTime.max = duration;
        this.videoStartTime.value = 0;
        this.videoEndTime.max = duration;
        this.videoEndTime.value = defaultEnd;

        this.videoTrimSection.style.display = 'block';
    }

    /**
     * Hide video trim controls
     */
    hideVideoTrimControls() {
        this.videoTrimSection.style.display = 'none';
    }

    /**
     * Show success modal
     */
    showSuccessModal() {
        this.successModal.classList.add('active');
    }

    /**
     * Hide success modal
     */
    hideSuccessModal() {
        this.successModal.classList.remove('active');
    }
}
