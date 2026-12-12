// ============================================================
// jozve.js — مدیریت جزوه‌ها و کلمات داخل برنامه
// ============================================================

let jozveItems = [];
let filteredJozveItems = [];
let currentJozveItem = null;
let currentJozveFiles = [];
let currentJozveFileIndex = 0;
let jozveSearchQuery = '';

async function loadJozveList() {
    const grid = document.getElementById('jozve-grid');
    if (!grid) return;
    
    grid.innerHTML = '<div style="text-align:center; padding:40px; color:#90a4ae; font-weight:bold;">در حال بارگذاری...</div>';
    
    try {
        const response = await fetch('./jozve/index.json?t=' + Date.now());
        if (!response.ok) throw new Error('خطا در بارگذاری');
        
        const data = await response.json();
        jozveItems = data.items || [];
        filteredJozveItems = [...jozveItems];
        
        renderJozveGrid();
    } catch (error) {
        console.error('خطا:', error);
        grid.innerHTML = '<div style="text-align:center; padding:40px; color:#c62828; font-weight:bold;">خطا در بارگذاری جزوه‌ها</div>';
    }
}

function searchJozve(query) {
    jozveSearchQuery = query.toLowerCase().trim();
    
    if (!jozveSearchQuery) {
        filteredJozveItems = [...jozveItems];
    } else {
        filteredJozveItems = jozveItems.filter(item => {
            const title = (item.title || '').toLowerCase();
            const subtitle = (item.subtitle || '').toLowerCase();
            return title.includes(jozveSearchQuery) || subtitle.includes(jozveSearchQuery);
        });
    }
    
    renderJozveGrid();
}

function renderJozveGrid() {
    const grid = document.getElementById('jozve-grid');
    if (!grid) return;
    
    if (filteredJozveItems.length === 0) {
        grid.innerHTML = '<div style="text-align:center; padding:40px; color:#90a4ae; font-weight:bold;">جزوه‌ای یافت نشد</div>';
        return;
    }
    
    let html = '';
    filteredJozveItems.forEach((item) => {
        const originalIndex = jozveItems.indexOf(item);
        const hasFile = item.pdfFile || (item.imageFiles && item.imageFiles.length > 0);
        
        const subtitleNoteHTML = item.subtitleNote 
            ? `<div class="jozve-card-subtitle-note">📝 ${item.subtitleNote}</div>` 
            : '';
        
        let buttonsHTML = '';
        if (hasFile) {
            buttonsHTML = `
                <button class="jozve-card-btn view" onclick="event.stopPropagation(); openJozveViewer(${originalIndex})">
                    <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    مشاهده
                </button>
                <button class="jozve-card-btn download" onclick="event.stopPropagation(); downloadJozveFromCard(${originalIndex})">
                    <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    دانلود
                </button>
            `;
        }
        
        html += `
            <div class="jozve-card">
                <img src="${item.background}" alt="" class="jozve-card-bg" onerror="this.style.display='none'; this.parentElement.style.background='linear-gradient(135deg, #1976d2, #6a1b9a)';" loading="lazy">
                <div class="jozve-card-overlay"></div>
                <div class="jozve-card-title-wrapper">
                    <div class="jozve-card-title">${item.title}</div>
                    ${subtitleNoteHTML}
                </div>
                <div class="jozve-card-actions">
                    ${buttonsHTML}
                </div>
            </div>
        `;
    });
    grid.innerHTML = html;
}

function openJozveViewer(index) {
    const item = jozveItems[index];
    if (!item) return;
    
    currentJozveItem = item;
    currentJozveFiles = [];
    currentJozveFileIndex = 0;
    
    if (item.pdfFile) {
        currentJozveFiles.push({ type: 'pdf', title: 'جزوه 📄', url: item.pdfFile, filename: sanitizeFilename(item.title) + '.pdf' });
    }
    if (item.imageFiles && item.imageFiles.length > 0) {
        item.imageFiles.forEach((url, i) => {
            currentJozveFiles.push({ type: 'image', title: item.imageFiles.length > 1 ? `تصویر ${i + 1} 📝` : 'تصویر 📝', url: url, filename: sanitizeFilename(item.title) + '_image_' + (i + 1) + '.png' });
        });
    }
    
    if (currentJozveFiles.length === 0) {
        showModal('خطا', 'فایلی برای این کارت وجود نداره', '❌');
        return;
    }
    
    document.getElementById('jozve-viewer-page-title').textContent = item.title;
    showJozveFile(0);
    goToScreen('jozve-viewer-page');
}

function showJozveFile(index) {
    if (index < 0 || index >= currentJozveFiles.length) return;
    currentJozveFileIndex = index;
    const file = currentJozveFiles[index];
    const body = document.getElementById('jozve-viewer-page-body');
    
    if (file.type === 'pdf') {
        body.innerHTML = `<iframe src="${file.url}#toolbar=1&navpanes=0&scrollbar=1" type="application/pdf"></iframe>`;
    } else {
        body.innerHTML = `<img src="${file.url}" alt="${file.title}">`;
    }
}

function downloadCurrentJozveFile() {
    if (currentJozveFiles.length === 0) return;
    const file = currentJozveFiles[currentJozveFileIndex];
    downloadJozveFile(file.url, file.filename);
}

function downloadJozveFromCard(index) {
    const item = jozveItems[index];
    if (!item) return;
    if (item.pdfFile) downloadJozveFile(item.pdfFile, sanitizeFilename(item.title) + '.pdf');
    else if (item.imageFiles && item.imageFiles.length > 0) downloadJozveFile(item.imageFiles[0], sanitizeFilename(item.title) + '.png');
}

function sanitizeFilename(name) {
    if (!name) return 'jozve';
    return name.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, '_').substring(0, 100);
}

function downloadJozveFile(url, filename) {
    fetch(url, { mode: 'cors' })
        .then(response => { if (!response.ok) throw new Error('Network error'); return response.blob(); })
        .then(blob => {
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(blobUrl);
        })
        .catch(error => {
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        });
}

function closeJozveViewer() {
    document.getElementById('jozve-viewer-page-body').innerHTML = '';
    currentJozveItem = null;
    currentJozveFiles = [];
    currentJozveFileIndex = 0;
    goToScreen('screen-jozve');
}