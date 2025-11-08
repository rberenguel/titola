// GIF Text Editor Application
class GifTextEditor {
    constructor() {
        this.gifReader = null;
        this.frameCount = 0;
        this.currentFrameIndex = 0;
        this.isPlaying = false;
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.textLayers = [];
        this.playbackInterval = null;
        this.frameCache = []; // Cache decoded frames
        this.selectedLayerId = null;
        this.draggingLayerId = null;
        this.dragOffset = { x: 0, y: 0 };
        this.textListCollapsed = false;
        this.editingLayerId = null; // Track which layer is being edited
        
        this.initEventListeners();
    }
    
    initEventListeners() {
        document.getElementById('fileInput').addEventListener('change', (e) => this.loadGif(e));
        document.getElementById('timeline').addEventListener('input', (e) => this.seekToFrame(parseInt(e.target.value)));
        
        // Canvas interaction for text positioning
        this.canvas.addEventListener('mousedown', (e) => this.onCanvasMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onCanvasMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onCanvasMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.onCanvasMouseUp(e));
    }
    
    async loadGif(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        try {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);
            
            // Parse GIF using omggif
            this.gifReader = new GifReader(uint8Array);
            this.frameCount = this.gifReader.numFrames();
            
            console.log('GIF loaded:', this.frameCount, 'frames');
            console.log('Dimensions:', this.gifReader.width, 'x', this.gifReader.height);
            
            // Set up canvas
            this.canvas.width = this.gifReader.width;
            this.canvas.height = this.gifReader.height;
            
            // Pre-decode all frames with proper composition
            this.frameCache = [];
            
            // Create persistent buffer for frame composition
            const compositePixels = new Uint8Array(this.gifReader.width * this.gifReader.height * 4);
            
            for (let i = 0; i < this.frameCount; i++) {
                const frameInfo = this.gifReader.frameInfo(i);
                
                // Decode frame into composite buffer
                this.gifReader.decodeAndBlitFrameRGBA(i, compositePixels);
                
                // Save a copy of the current composite state
                const frameCopy = new Uint8Array(compositePixels);
                
                this.frameCache.push({
                    pixels: frameCopy,
                    delay: frameInfo.delay * 10 || 100, // delay is in centiseconds
                    disposal: frameInfo.disposal
                });
            }
            
            // Update UI
            document.getElementById('editorSection').classList.add('active');
            document.getElementById('timeline').max = this.frameCount - 1;
            document.getElementById('totalFrames').textContent = this.frameCount;
            document.getElementById('endFrame').max = this.frameCount - 1;
            document.getElementById('endFrame').value = this.frameCount - 1;
            
            // Display first frame
            this.renderFrame(0);
            
        } catch (error) {
            console.error('Error loading GIF:', error);
            alert('Error loading GIF. Please try another file: ' + error.message);
        }
    }
    
    renderFrame(index) {
        if (!this.frameCache[index]) return;
        
        this.currentFrameIndex = index;
        const frame = this.frameCache[index];
        
        // Create ImageData from frame
        const imageData = new ImageData(
            new Uint8ClampedArray(frame.pixels),
            this.gifReader.width,
            this.gifReader.height
        );
        
        // Clear canvas and draw frame
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.putImageData(imageData, 0, 0);
        
        // Draw text layers for this frame
        this.drawTextLayers(index);
        
        // Update UI
        document.getElementById('currentFrame').textContent = index + 1;
        document.getElementById('timeline').value = index;
        document.getElementById('frameTime').textContent = `(${frame.delay}ms)`;
        
        // Update start frame default to current frame (only if not in edit mode)
        if (!this.editingLayerId) {
            document.getElementById('startFrame').value = index;
        }
    }
    
    drawTextLayers(frameIndex) {
        // Draw all active text layers for this frame
        this.textLayers.forEach((layer, layerIndex) => {
            if (frameIndex >= layer.startFrame && frameIndex <= layer.endFrame) {
                this.drawText(layer);
            }
        });
    }
    
    drawText(layer) {
        const ctx = this.ctx;
        
        // Calculate position
        const x = (layer.x / 100) * this.canvas.width;
        const y = (layer.y / 100) * this.canvas.height;
        
        // Set font
        ctx.font = `${layer.fontSize}px ${layer.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Measure text for background
        const metrics = ctx.measureText(layer.text);
        const textWidth = metrics.width;
        const textHeight = layer.fontSize;
        
        // Draw background if enabled
        if (layer.useBgColor) {
            const padding = layer.bgPadding || 8;
            ctx.fillStyle = layer.bgColor;
            ctx.fillRect(
                x - textWidth / 2 - padding,
                y - textHeight / 2 - padding,
                textWidth + padding * 2,
                textHeight + padding * 2
            );
        }
        
        // Draw stroke
        if (layer.strokeWidth > 0) {
            ctx.strokeStyle = layer.strokeColor;
            ctx.lineWidth = layer.strokeWidth;
            ctx.strokeText(layer.text, x, y);
        }
        
        // Draw fill
        ctx.fillStyle = layer.textColor;
        ctx.fillText(layer.text, x, y);
        
        // Draw position marker if selected
        if (layer.id === this.selectedLayerId) {
            ctx.fillStyle = '#4CAF50';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
    
    addText() {
        // Don't allow adding while in edit mode
        if (this.editingLayerId) {
            alert('Please finish editing or cancel first');
            return;
        }
        
        const text = document.getElementById('textContent').value;
        if (!text.trim()) {
            alert('Please enter some text');
            return;
        }
        
        const layer = {
            id: Date.now(),
            text: text,
            startFrame: parseInt(document.getElementById('startFrame').value),
            endFrame: parseInt(document.getElementById('endFrame').value),
            fontSize: parseInt(document.getElementById('fontSize').value),
            fontFamily: document.getElementById('fontFamily').value,
            textColor: document.getElementById('textColor').value,
            strokeColor: document.getElementById('strokeColor').value,
            strokeWidth: parseInt(document.getElementById('strokeWidth').value),
            bgColor: document.getElementById('bgColor').value,
            useBgColor: document.getElementById('useBgColor').checked,
            bgPadding: parseInt(document.getElementById('bgPadding').value),
            x: parseFloat(document.getElementById('textX').value),
            y: parseFloat(document.getElementById('textY').value)
        };
        
        this.textLayers.push(layer);
        this.selectedLayerId = layer.id;
        this.updateTextList();
        this.renderFrame(this.currentFrameIndex);
        
        // Clear only the text input, keep other settings
        document.getElementById('textContent').value = '';
        document.getElementById('textContent').focus();
    }
    
    removeText(layerId) {
        this.textLayers = this.textLayers.filter(layer => layer.id !== layerId);
        
        if (this.selectedLayerId === layerId) {
            this.selectedLayerId = null;
        }
        
        // Exit edit mode if deleting the layer being edited
        if (this.editingLayerId === layerId) {
            this.cancelEdit();
        }
        
        this.updateTextList();
        this.renderFrame(this.currentFrameIndex);
    }
    
    selectLayer(layerId) {
        this.selectedLayerId = layerId;
        this.updateTextList();
        this.renderFrame(this.currentFrameIndex);
        
        // Scroll the layer into view if needed
        const layer = this.textLayers.find(l => l.id === layerId);
        if (layer) {
            // Show in current frame if not visible
            if (this.currentFrameIndex < layer.startFrame || this.currentFrameIndex > layer.endFrame) {
                this.seekToFrame(layer.startFrame);
            }
        }
    }
    
    editText(layerId) {
        const layer = this.textLayers.find(l => l.id === layerId);
        if (!layer) return;
        
        // Enter edit mode
        this.editingLayerId = layerId;
        this.selectedLayerId = layerId;
        
        // Populate form with layer values
        document.getElementById('textContent').value = layer.text;
        document.getElementById('startFrame').value = layer.startFrame;
        document.getElementById('endFrame').value = layer.endFrame;
        document.getElementById('fontSize').value = layer.fontSize;
        document.getElementById('fontFamily').value = layer.fontFamily;
        document.getElementById('textColor').value = layer.textColor;
        document.getElementById('strokeColor').value = layer.strokeColor;
        document.getElementById('strokeWidth').value = layer.strokeWidth;
        document.getElementById('bgColor').value = layer.bgColor;
        document.getElementById('useBgColor').checked = layer.useBgColor;
        document.getElementById('bgPadding').value = layer.bgPadding;
        document.getElementById('textX').value = layer.x;
        document.getElementById('textY').value = layer.y;
        
        // Show edit mode UI
        document.getElementById('addModeButtons').style.display = 'none';
        document.getElementById('editModeButtons').style.display = 'block';
        document.getElementById('editModeIndicator').style.display = 'inline';
        document.getElementById('formModeTitle').textContent = 'Edit Text';
        
        // Scroll to top to show form
        document.querySelector('.controls-panel').scrollTop = 0;
        
        // Navigate to frame where text is visible
        if (this.currentFrameIndex < layer.startFrame || this.currentFrameIndex > layer.endFrame) {
            this.seekToFrame(layer.startFrame);
        } else {
            this.renderFrame(this.currentFrameIndex);
        }
    }
    
    updateText() {
        if (!this.editingLayerId) return;
        
        const layer = this.textLayers.find(l => l.id === this.editingLayerId);
        if (!layer) return;
        
        const text = document.getElementById('textContent').value;
        if (!text.trim()) {
            alert('Please enter some text');
            return;
        }
        
        // Update layer properties
        layer.text = text;
        layer.startFrame = parseInt(document.getElementById('startFrame').value);
        layer.endFrame = parseInt(document.getElementById('endFrame').value);
        layer.fontSize = parseInt(document.getElementById('fontSize').value);
        layer.fontFamily = document.getElementById('fontFamily').value;
        layer.textColor = document.getElementById('textColor').value;
        layer.strokeColor = document.getElementById('strokeColor').value;
        layer.strokeWidth = parseInt(document.getElementById('strokeWidth').value);
        layer.bgColor = document.getElementById('bgColor').value;
        layer.useBgColor = document.getElementById('useBgColor').checked;
        layer.bgPadding = parseInt(document.getElementById('bgPadding').value);
        layer.x = parseFloat(document.getElementById('textX').value);
        layer.y = parseFloat(document.getElementById('textY').value);
        
        // Exit edit mode
        this.cancelEdit();
        
        this.updateTextList();
        this.renderFrame(this.currentFrameIndex);
    }
    
    cancelEdit() {
        this.editingLayerId = null;
        
        // Show add mode UI
        document.getElementById('addModeButtons').style.display = 'block';
        document.getElementById('editModeButtons').style.display = 'none';
        document.getElementById('editModeIndicator').style.display = 'none';
        document.getElementById('formModeTitle').textContent = 'Add Text';
        
        // Clear form
        document.getElementById('textContent').value = '';
        
        this.renderFrame(this.currentFrameIndex);
    }
    
    toggleTextList() {
        this.textListCollapsed = !this.textListCollapsed;
        const container = document.getElementById('textListContainer');
        const toggle = document.getElementById('textListToggle');
        
        if (this.textListCollapsed) {
            container.classList.add('collapsed');
            toggle.textContent = '▶';
        } else {
            container.classList.remove('collapsed');
            toggle.textContent = '▼';
        }
    }
    
    setEndFrameToCurrent() {
        document.getElementById('endFrame').value = this.currentFrameIndex;
    }
    
    onCanvasMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        
        // Check if clicking on existing text in current frame
        const clickedLayer = this.findLayerAtPosition(x, y, this.currentFrameIndex);
        
        if (clickedLayer) {
            // Start dragging
            this.draggingLayerId = clickedLayer.id;
            this.selectedLayerId = clickedLayer.id;
            this.dragOffset = {
                x: clickedLayer.x - x,
                y: clickedLayer.y - y
            };
            this.canvas.classList.add('dragging');
            this.updateTextList();
        } else {
            // Place new text position
            document.getElementById('textX').value = Math.round(x);
            document.getElementById('textY').value = Math.round(y);
        }
    }
    
    onCanvasMouseMove(e) {
        if (!this.draggingLayerId) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        
        const layer = this.textLayers.find(l => l.id === this.draggingLayerId);
        if (layer) {
            layer.x = Math.max(0, Math.min(100, x + this.dragOffset.x));
            layer.y = Math.max(0, Math.min(100, y + this.dragOffset.y));
            
            // If editing this layer, update form fields
            if (this.editingLayerId === this.draggingLayerId) {
                document.getElementById('textX').value = Math.round(layer.x);
                document.getElementById('textY').value = Math.round(layer.y);
            }
            
            this.renderFrame(this.currentFrameIndex);
        }
    }
    
    onCanvasMouseUp(e) {
        if (this.draggingLayerId) {
            this.draggingLayerId = null;
            this.canvas.classList.remove('dragging');
        }
    }
    
    findLayerAtPosition(x, y, frameIndex) {
        // Check layers in reverse order (top to bottom)
        for (let i = this.textLayers.length - 1; i >= 0; i--) {
            const layer = this.textLayers[i];
            
            // Skip if not visible in current frame
            if (frameIndex < layer.startFrame || frameIndex > layer.endFrame) {
                continue;
            }
            
            // Simple hit test - check if within reasonable distance
            const dx = Math.abs(layer.x - x);
            const dy = Math.abs(layer.y - y);
            
            // Hit area is roughly proportional to font size
            const hitRadius = (layer.fontSize / this.canvas.height) * 100 * 0.5;
            
            if (dx < hitRadius && dy < hitRadius) {
                return layer;
            }
        }
        return null;
    }
    
    updateTextList() {
        const listEl = document.getElementById('textList');
        const emptyMsg = document.getElementById('emptyTextMessage');
        const countEl = document.getElementById('textCount');
        
        listEl.innerHTML = '';
        countEl.textContent = this.textLayers.length;
        
        if (this.textLayers.length === 0) {
            emptyMsg.style.display = 'block';
            return;
        }
        
        emptyMsg.style.display = 'none';
        
        this.textLayers.forEach((layer, index) => {
            const li = document.createElement('li');
            li.className = 'text-item';
            if (layer.id === this.selectedLayerId) {
                li.classList.add('selected');
            }
            
            const isEditing = layer.id === this.editingLayerId;
            const editButtonText = isEditing ? 'Editing...' : 'Edit';
            const editButtonDisabled = isEditing ? 'disabled' : '';
            
            li.innerHTML = `
                <div class="text-item-header">
                    <strong>Text ${index + 1}</strong>
                    <div>
                        <button onclick="app.editText(${layer.id}); event.stopPropagation();" ${editButtonDisabled}>${editButtonText}</button>
                        <button onclick="app.removeText(${layer.id}); event.stopPropagation();">Delete</button>
                    </div>
                </div>
                <div class="text-item-content">
                    "${layer.text}"<br>
                    Frames: ${layer.startFrame}-${layer.endFrame}
                </div>
            `;
            
            li.onclick = () => this.selectLayer(layer.id);
            listEl.appendChild(li);
        });
    }
    
    seekToFrame(index) {
        if (this.isPlaying) {
            this.togglePlayback();
        }
        this.renderFrame(index);
    }
    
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
    
    playNextFrame() {
        if (!this.isPlaying) return;
        
        const nextIndex = (this.currentFrameIndex + 1) % this.frameCount;
        this.renderFrame(nextIndex);
        
        const delay = this.frameCache[this.currentFrameIndex].delay;
        this.playbackInterval = setTimeout(() => this.playNextFrame(), delay);
    }
    
    previousFrame() {
        const prevIndex = this.currentFrameIndex > 0 ? this.currentFrameIndex - 1 : this.frameCount - 1;
        this.seekToFrame(prevIndex);
    }
    
    nextFrame() {
        const nextIndex = (this.currentFrameIndex + 1) % this.frameCount;
        this.seekToFrame(nextIndex);
    }
    
    async exportGif() {
        if (!this.gifReader) {
            alert('No GIF loaded');
            return;
        }
        
        const progressEl = document.getElementById('exportProgress');
        const progressFill = document.getElementById('progressFill');
        progressEl.style.display = 'block';
        
        try {
            const gif = new GIF({
                workers: 2,
                quality: 10,
                width: this.canvas.width,
                height: this.canvas.height,
                workerScript: './libs/gif.worker.js'
            });
            
            // Progress callback
            gif.on('progress', (p) => {
                const percent = Math.round(p * 100);
                progressFill.style.width = percent + '%';
                progressFill.textContent = percent + '%';
            });
            
            // Finished callback
            gif.on('finished', (blob) => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'edited-gif.gif';
                a.click();
                URL.revokeObjectURL(url);
                
                progressEl.style.display = 'none';
                progressFill.style.width = '0%';
                alert('GIF exported successfully!');
            });
            
            // Create a temporary canvas for rendering
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.canvas.width;
            tempCanvas.height = this.canvas.height;
            const tempCtx = tempCanvas.getContext('2d');
            
            // Add each frame with text overlays
            for (let i = 0; i < this.frameCount; i++) {
                const frame = this.frameCache[i];
                
                // Draw original frame
                const imageData = new ImageData(
                    new Uint8ClampedArray(frame.pixels),
                    this.gifReader.width,
                    this.gifReader.height
                );
                tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
                tempCtx.putImageData(imageData, 0, 0);
                
                // Draw text layers
                this.textLayers.forEach(layer => {
                    if (i >= layer.startFrame && i <= layer.endFrame) {
                        this.drawTextOnContext(tempCtx, layer);
                    }
                });
                
                // Add frame to GIF
                gif.addFrame(tempCanvas, {
                    delay: frame.delay,
                    copy: true
                });
            }
            
            // Start rendering
            gif.render();
            
        } catch (error) {
            console.error('Error exporting GIF:', error);
            alert('Error exporting GIF: ' + error.message);
            progressEl.style.display = 'none';
        }
    }
    
    drawTextOnContext(ctx, layer) {
        // Calculate position
        const x = (layer.x / 100) * ctx.canvas.width;
        const y = (layer.y / 100) * ctx.canvas.height;
        
        // Set font
        ctx.font = `${layer.fontSize}px ${layer.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Measure text for background
        const metrics = ctx.measureText(layer.text);
        const textWidth = metrics.width;
        const textHeight = layer.fontSize;
        
        // Draw background if enabled
        if (layer.useBgColor) {
            const padding = layer.bgPadding || 8;
            ctx.fillStyle = layer.bgColor;
            ctx.fillRect(
                x - textWidth / 2 - padding,
                y - textHeight / 2 - padding,
                textWidth + padding * 2,
                textHeight + padding * 2
            );
        }
        
        // Draw stroke
        if (layer.strokeWidth > 0) {
            ctx.strokeStyle = layer.strokeColor;
            ctx.lineWidth = layer.strokeWidth;
            ctx.strokeText(layer.text, x, y);
        }
        
        // Draw fill
        ctx.fillStyle = layer.textColor;
        ctx.fillText(layer.text, x, y);
    }
}

// Initialize app
const app = new GifTextEditor();