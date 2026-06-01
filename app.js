// --- Global Configuration ---
const totalFrames = 240;
const framesDirectory = 'extracted_frames';
const images = [];
let loadedCount = 0;

// Easing variables for smooth scroll interpolation
let currentFrameIndex = 0;
let targetFrameIndex = 0;
const scrollEasing = 0.12; // Lower = smoother/slower, Higher = snappier

// Canvas References
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');

// --- Preload Images ---
function preloadImages() {
    const loaderProgressBar = document.getElementById('loader-progress-bar');
    const loaderPercentage = document.getElementById('loader-percentage');
    const loader = document.getElementById('loader');

    for (let i = 1; i <= totalFrames; i++) {
        const img = new Image();
        // File padding to 3 digits (e.g. ezgif-frame-001.jpg)
        const frameNum = String(i).padStart(3, '0');
        img.src = `${framesDirectory}/ezgif-frame-${frameNum}.jpg`;
        
        img.onload = () => {
            loadedCount++;
            
            // Calculate progress percentage
            const progress = Math.round((loadedCount / totalFrames) * 100);
            
            // Update UI elements
            if (loaderProgressBar) loaderProgressBar.style.width = `${progress}%`;
            if (loaderPercentage) loaderPercentage.textContent = `${progress}%`;
            
            if (loadedCount === totalFrames) {
                // All frames loaded! Hide loader
                setTimeout(() => {
                    loader.classList.add('loaded');
                    // Render first frame immediately
                    renderFrame(0);
                    // Start render loop
                    requestAnimationFrame(animationLoop);
                }, 400); // Small delay for visual satisfaction
            }
        };

        img.onerror = () => {
            console.error(`Failed to load image frame: ezgif-frame-${frameNum}.jpg`);
            // Increment anyway to prevent blocking the loader in case of a missing file
            loadedCount++;
            if (loadedCount === totalFrames) {
                loader.classList.add('loaded');
            }
        };

        images.push(img);
    }
}

// --- Canvas Cover Auto-Scaling ---
function resizeCanvas() {
    // Set internal resolution of canvas matching CSS bounds
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Draw current frame after resize
    if (images.length > 0) {
        renderFrame(Math.round(currentFrameIndex));
    }
}

// Draw frame using Cover Fit algorithm
function renderFrame(index) {
    const img = images[index];
    if (!img || !img.complete) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.width;
    const imgHeight = img.height;

    // Calculate aspect ratios
    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;

    let drawWidth, drawHeight, drawX, drawY;

    if (canvasRatio > imgRatio) {
        // Canvas is wider than image (landscape screen)
        drawWidth = canvasWidth;
        drawHeight = canvasWidth / imgRatio;
        drawX = 0;
        drawY = (canvasHeight - drawHeight) / 2;
    } else {
        // Canvas is taller than image (portrait screen)
        drawWidth = canvasHeight * imgRatio;
        drawHeight = canvasHeight;
        drawX = (canvasWidth - drawWidth) / 2;
        drawY = 0;
    }

    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

// --- Scroll Logic ---
function updateScrollPosition() {
    const trigger = document.getElementById('animation-trigger');
    if (!trigger) return;

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const triggerTop = trigger.offsetTop;
    const triggerHeight = trigger.offsetHeight;
    const viewportHeight = window.innerHeight;

    const startScroll = triggerTop;
    const endScroll = triggerTop + triggerHeight - viewportHeight;
    const scrollRange = endScroll - startScroll;

    if (scrollRange <= 0) return;

    let scrollFraction = (scrollTop - startScroll) / scrollRange;
    scrollFraction = Math.max(0, Math.min(1, scrollFraction));

    // Set target frame mapping scroll percentage [0, 1] to frame array indexes [0, 239]
    targetFrameIndex = scrollFraction * (totalFrames - 1);

    // Calculate opacity based on scroll percentage (fade to 0 at 30% scroll fraction)
    const textOverlay = document.getElementById('animation-text-overlay');
    const scrollPrompt = document.getElementById('scroll-prompt');
    const fadeLimit = 0.30;
    const opacity = Math.max(0, 1 - (scrollFraction / fadeLimit));

    if (textOverlay) {
        textOverlay.style.opacity = opacity;
    }
    if (scrollPrompt) {
        scrollPrompt.style.opacity = opacity;
    }

    // Toggle navigation bar background style when scrolling past the first section
    const header = document.querySelector('header');
    if (header) {
        if (scrollTop > viewportHeight * 0.8) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }
}

// --- Silk Smooth Animation Loop ---
function animationLoop() {
    // Easing formula: current = current + (target - current) * easeFactor
    const diff = targetFrameIndex - currentFrameIndex;
    
    // If the difference is extremely tiny, snap to target to avoid continuous rendering
    if (Math.abs(diff) < 0.01) {
        currentFrameIndex = targetFrameIndex;
    } else {
        currentFrameIndex += diff * scrollEasing;
    }

    renderFrame(Math.round(currentFrameIndex));
    requestAnimationFrame(animationLoop);
}

// --- Active Section Observer ---
function setupIntersectionObserver() {
    const sections = document.querySelectorAll('.scroll-section');
    
    const observerOptions = {
        root: null,
        rootMargin: '-30% 0px -30% 0px', // Trigger activation near the center viewport
        threshold: 0.05
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active-section');
            } else {
                // Keep the active state once scrolling forward, or toggle depending on scroll direction
                // For a more dynamic feel, we toggle it off when scrolling away
                entry.target.classList.remove('active-section');
            }
        });
    }, observerOptions);

    sections.forEach(section => {
        observer.observe(section);
    });
}

// --- Nutrition Tab Switching ---
window.switchTab = function(tabId) {
    // Find all tab buttons and panels
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    // Remove active status
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabPanes.forEach(pane => pane.classList.remove('active'));
    
    // Locate the active elements
    const clickedButton = Array.from(tabButtons).find(btn => btn.getAttribute('onclick').includes(tabId));
    const targetPane = document.getElementById(`tab-${tabId}`);
    
    if (clickedButton) clickedButton.classList.add('active');
    if (targetPane) targetPane.classList.add('active');
};

// --- Modal Purchases Confirmation Dialog ---
window.triggerPurchaseAnimation = function() {
    const modal = document.getElementById('purchase-modal');
    if (modal) {
        modal.classList.add('active');
    }
};

window.closeModal = function() {
    const modal = document.getElementById('purchase-modal');
    if (modal) {
        modal.classList.remove('active');
    }
};

// Close modal when clicking outside contents
window.onclick = function(event) {
    const modal = document.getElementById('purchase-modal');
    if (event.target === modal) {
        modal.classList.remove('active');
    }
};

// --- Initialize Event Listeners ---
window.addEventListener('resize', resizeCanvas);
window.addEventListener('scroll', updateScrollPosition);

// Run initialization
preloadImages();
resizeCanvas();
setupIntersectionObserver();
