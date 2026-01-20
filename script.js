const imageInput = document.getElementById('imageInput');
const dropZone = document.getElementById('dropZone');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const paletteContainer = document.getElementById('paletteContainer');
const exportBtn = document.getElementById('exportBtn');
const resultSection = document.getElementById('resultSection'); // Fixed reference

// Add this to your existing script.js
const plusButton = document.getElementById('plusButton');

// Makes the large plus icon open the file picker
plusButton.addEventListener('click', () => {
    imageInput.click();
});

// Update displayPalette to ensure proper spacing when it appears
function displayPalette(colors) {
    paletteContainer.innerHTML = '';
    
    if (colors.length > 0) {
        resultSection.style.display = 'block';
        exportBtn.style.display = 'inline-block';
        
        // Update dropzone styling to look like a "re-upload" area
        dropZone.style.padding = '40px 20px';
    }

    colors.forEach(hex => {
        const div = document.createElement('div');
        div.className = 'swatch';
        div.style.backgroundColor = hex;
        div.style.color = getContrastColor(hex);
        div.innerHTML = `<span>${hex}</span>`;
        
        div.onclick = () => {
            navigator.clipboard.writeText(hex);
            div.classList.add('copied');
            setTimeout(() => div.classList.remove('copied'), 1000);
        };
        paletteContainer.appendChild(div);
    });
}

let masterColorCounts = {};
let currentPalette = [];

// --- Drag and Drop Logic ---
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.background = '#fff';
    dropZone.style.borderColor = '#007AFF';
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.background = 'rgba(255, 255, 255, 0.8)';
    dropZone.style.borderColor = 'rgba(0,0,0,0.05)';
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
});

imageInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
});

async function handleFiles(files) {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    masterColorCounts = {};
    paletteContainer.innerHTML = '<p style="grid-column: 1/-1;">Analyzing colors...</p>';
    
    resultSection.style.display = 'block';
    exportBtn.style.display = 'block';

    for (const file of fileArray) {
        if (file.type.startsWith('image/')) {
            await processImage(file);
        }
    }
    generateFinalPalette();
    
    window.scrollTo({ top: resultSection.offsetTop - 100, behavior: 'smooth' });
}

function processImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, 600 / Math.max(img.width, img.height));
                canvas.width = img.width * scale;
                canvas.height = img.height * scale;
                
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                
                for (let i = 0; i < imageData.length; i += 100) {
                    const r = imageData[i];
                    const g = imageData[i+1];
                    const b = imageData[i+2];
                    
                    // Logic to skip pure white/black for more vibrant results
                    const brightness = (r + g + b) / 3;
                    if (brightness > 250 || brightness < 15) continue; 

                    const hex = rgbToHex(r, g, b);
                    masterColorCounts[hex] = (masterColorCounts[hex] || 0) + 1;
                }
                resolve();
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function getContrastColor(hex) {
    const r = parseInt(hex.substring(1, 3), 16);
    const g = parseInt(hex.substring(3, 5), 16);
    const b = parseInt(hex.substring(5, 7), 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) > 186 ? '#000000' : '#ffffff';
}

function generateFinalPalette() {
    currentPalette = Object.keys(masterColorCounts)
        .sort((a, b) => masterColorCounts[b] - masterColorCounts[a])
        .slice(0, 20); // Top 20 most frequent vibrant colors
    
    displayPalette(currentPalette);
}

function displayPalette(colors) {
    paletteContainer.innerHTML = '';
    colors.forEach(hex => {
        const div = document.createElement('div');
        div.className = 'swatch';
        div.style.backgroundColor = hex;
        div.style.color = getContrastColor(hex);
        div.innerHTML = `<span>${hex}</span>`;
        
        div.onclick = () => {
            navigator.clipboard.writeText(hex);
            div.classList.add('copied');
            setTimeout(() => div.classList.remove('copied'), 1000);
        };
        paletteContainer.appendChild(div);
    });
}

// Export logic
exportBtn.onclick = () => {
    const exportCanvas = document.createElement('canvas');
    const eCtx = exportCanvas.getContext('2d');
    const cols = 5;
    const rows = Math.ceil(currentPalette.length / cols);
    const size = 300;
    const gap = 40;

    exportCanvas.width = (size * cols) + (gap * (cols + 1));
    exportCanvas.height = (size * rows) + (gap * (rows + 1));

    eCtx.fillStyle = '#F5F5F7';
    eCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    currentPalette.forEach((color, i) => {
        const x = gap + (i % cols) * (size + gap);
        const y = gap + Math.floor(i / cols) * (size + gap);

        eCtx.fillStyle = color;
        eCtx.beginPath();
        eCtx.roundRect(x, y, size, size, 40);
        eCtx.fill();

        // Label
        eCtx.fillStyle = getContrastColor(color);
        eCtx.font = 'bold 24px -apple-system, sans-serif';
        eCtx.textAlign = 'center';
        eCtx.fillText(color, x + size/2, y + size - 40);
    });

    const link = document.createElement('a');
    link.download = 'Palette.png';
    link.href = exportCanvas.toDataURL();
    link.click();
};