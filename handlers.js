import { app } from './app.js';

function setupEventListeners() {
    // Header
    document.querySelector('h1 a').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.reload();
    });

    // File inputs
    document.getElementById('fileInput').addEventListener('change', (e) => app.loadFile(e));
    const imageInput = document.getElementById('imageInput');
    if (imageInput) {
        imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                app.loadImageOverlay(file);
                imageInput.value = ''; // Reset input
            }
        });
    }

    // Timeline
    document.getElementById('timeline').addEventListener('input', (e) => {
        app.seekToFrame(parseInt(e.target.value));
    });

    // Canvas interaction
    const canvas = document.getElementById('canvas');
    canvas.addEventListener('mousedown', (e) => app.ui.onCanvasMouseDown(e));
    canvas.addEventListener('mousemove', (e) => app.ui.onCanvasMouseMove(e));
    canvas.addEventListener('mouseup', (e) => app.ui.onCanvasMouseUp(e));
    canvas.addEventListener('mouseleave', (e) => app.ui.onCanvasMouseUp(e));

    // Live preview for text form
    const formInputs = [
        'textContent', 'fontSize', 'fontFamily', 'textColor',
        'strokeColor', 'strokeWidth', 'bgColor', 'useBgColor',
        'bgPadding', 'bgWidth', 'bgHeight', 'textX', 'textY'
    ];

    formInputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => app.ui.updatePreview());
            el.addEventListener('change', () => app.ui.updatePreview());
        }
    });

    // Upload section
    document.querySelector('.upload-btn').addEventListener('click', () => {
        document.getElementById('fileInput').click();
    });

    document.getElementById('processVideoButton').addEventListener('click', () => app.processVideo());

    // Playback controls
    document.getElementById('togglePlaybackBtn').addEventListener('click', () => app.togglePlayback());
    document.getElementById('previousFrameBtn').addEventListener('click', () => app.previousFrame());
    document.getElementById('nextFrameBtn').addEventListener('click', () => app.nextFrame());

    // Controls panel
    document.querySelector('#addNewButton button').addEventListener('click', () => app.ui.showAddTextForm());

    document.querySelector('#addNewImageButton button').addEventListener('click', () => {
        document.getElementById('imageInput').click();
    });

    // Image Form
    document.getElementById('setImageStartFrameBtn').addEventListener('click', () => app.ui.setStartFrameToCurrent());
    document.getElementById('setImageEndFrameBtn').addEventListener('click', () => app.ui.setEndFrameToCurrent());
    document.querySelector('#imageEditButtons .success').addEventListener('click', () => app.ui.updateImageLayer());
    document.querySelector('#imageEditButtons button:not(.success)').addEventListener('click', () => app.ui.cancelImageEdit());

    // Text Form
    document.getElementById('setTextStartFrameBtn').addEventListener('click', () => app.ui.setStartFrameToCurrent());
    document.getElementById('setTextEndFrameBtn').addEventListener('click', () => app.ui.setEndFrameToCurrent());
    document.querySelector('#addModeButtons .success').addEventListener('click', () => app.ui.addText());
    document.querySelector('#addModeButtons button:not(.success)').addEventListener('click', () => app.ui.hideTextForm());
    document.querySelector('#editModeButtons .success').addEventListener('click', () => app.ui.updateLayer());
    document.querySelector('#editModeButtons button:not(.success)').addEventListener('click', () => app.ui.cancelEdit());

    // Layer list
    document.getElementById('toggleLayerListBtn').addEventListener('click', () => app.ui.toggleLayerList());

    // Delegated event listener for the layer list
    document.getElementById('textList').addEventListener('click', (e) => {
        const target = e.target;
        const layerItem = target.closest('.text-item');
        const editButton = target.closest('.edit-layer-btn');
        const removeButton = target.closest('.remove-layer-btn');

        if (editButton) {
            e.stopPropagation();
            const layerId = parseFloat(editButton.dataset.layerId);
            app.ui.editLayer(layerId);
        } else if (removeButton) {
            e.stopPropagation();
            const layerId = parseFloat(removeButton.dataset.layerId);
            app.ui.removeLayer(layerId);
        } else if (layerItem) {
            const layerId = parseFloat(layerItem.dataset.layerId);
            app.ui.selectLayer(layerId);
        }
    });

    // Export
    document.getElementById('exportGifBtn').addEventListener('click', () => app.exportGif());

    // Success Modal
    document.getElementById('hideSuccessModalBtn').addEventListener('click', () => app.ui.hideSuccessModal());
}

document.addEventListener('DOMContentLoaded', setupEventListeners);
