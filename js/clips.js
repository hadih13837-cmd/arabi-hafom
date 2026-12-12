// ============================================================
// clips.js — مدیریت کلیپ‌های آموزشی داخل برنامه
// ============================================================

let clipsData = [];
let currentClip = null;

async function loadClipsList() {
    const container = document.getElementById('video-list-container');
    if (!container) return;
    
    container.innerHTML = '<div style="text-align:center; padding:40px; color:#90a4ae; font-weight:bold;">در حال بارگذاری...</div>';
    
    try {
        const response = await fetch('./clips/index.json?t=' + Date.now());
        if (!response.ok) throw new Error('خطا در بارگذاری کلیپ‌ها');
        const data = await response.json();
        clipsData = data.items || [];
        
        renderClipsAccordion();
    } catch (error) {
        console.error('خطا در لود کلیپ‌ها:', error);
        container.innerHTML = '<div style="text-align:center; padding:40px; color:#c62828; font-weight:bold;">خطا در بارگذاری کلیپ‌ها</div>';
    }
}

function renderClipsAccordion() {
    const container = document.getElementById('video-list-container');
    
    if (clipsData.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:#90a4ae; font-weight:bold;">هنوز کلیپی اضافه نشده</div>';
        return;
    }

    let html = '';
    clipsData.forEach((clip) => {
        html += `
            <div class="video-accordion" data-title="${clip.title}" onclick="toggleClipAccordion(this, event)">
                <div class="video-accordion-header">
                    <div class="video-accordion-thumb">
                        <img src="${clip.thumbnail}" alt="${clip.title}" onerror="this.src='https://cdn.imgurl.ir/uploads/x99593_InShot_20260909_143524520.png'">
                        <div class="video-accordion-duration">
                            <svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            <span>${clip.duration}</span>
                        </div>
                    </div>
                    
                    <div class="video-accordion-info">
                        <div class="video-accordion-badge ${clip.badgeColor || 'badge-purple'}">${clip.badge || 'آموزشی'}</div>
                        <div class="video-accordion-title">${clip.title}</div>
                        <div class="video-accordion-desc">${clip.description}</div>
                    </div>
                    
                    <div class="video-accordion-action">
                        <div class="video-accordion-arrow">
                            <svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
                        </div>
                    </div>
                </div>
                
                <div class="video-accordion-body">
                    <div class="video-accordion-inner">
                        <div class="video-frame">
                            <video controls playsinline preload="metadata" controlsList="nodownload" poster="${clip.thumbnail}">
                                <source src="${clip.videoUrl}" type="video/mp4">
                            </video>
                        </div>
                        
                        <div class="video-info-card">
                            <div class="video-info-title-box">
                                <svg viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
                                <div class="video-info-title-text">${clip.title}</div>
                            </div>
                            
                            <div class="video-info-items">
                                <div class="video-info-item">
                                    <div class="video-info-item-icon purple"><svg viewBox="0 0 24 24"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"/><polyline points="14 2 14 8 20 8"/></svg></div>
                                    <div class="video-info-item-content">
                                        <div class="video-info-item-label">توضیحات کلیپ</div>
                                        <div class="video-info-item-value">${clip.info_desc || '---'}</div>
                                    </div>
                                </div>
                                <div class="video-info-item">
                                    <div class="video-info-item-icon blue"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
                                    <div class="video-info-item-content">
                                        <div class="video-info-item-label">موضوع کلیپ</div>
                                        <div class="video-info-item-value">${clip.info_topic || '---'}</div>
                                    </div>
                                </div>
                                <div class="video-info-item">
                                    <div class="video-info-item-icon green"><svg viewBox="0 0 24 24"><path d="M9 11L12 14L22 4"/><path d="M21 12V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H16"/></svg></div>
                                    <div class="video-info-item-content">
                                        <div class="video-info-item-label">در این کلیپ یاد می‌گیری</div>
                                        <div class="video-info-item-value">${clip.info_learn || '---'}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function toggleClipAccordion(element, event) {
    if (event && event.target) {
        const tag = event.target.tagName;
        if (tag === 'VIDEO' || event.target.closest('video') || event.target.closest('.video-frame')) {
            return;
        }
    }
    
    const isOpen = element.classList.contains('open');
    
    document.querySelectorAll('.video-accordion').forEach(acc => {
        if (acc !== element) {
            acc.classList.remove('open');
            const v = acc.querySelector('video');
            if (v && !v.paused) v.pause();
        }
    });
    
    if (isOpen) {
        element.classList.remove('open');
        const v = element.querySelector('video');
        if (v && !v.paused) v.pause();
    } else {
        element.classList.add('open');
    }
}

function searchClips(query) {
    query = query.toLowerCase().trim();
    const accordions = document.querySelectorAll('.video-accordion');
    const noResults = document.getElementById('clips-no-results');
    const arabinoCard = document.getElementById('arabino-card');
    let visibleCount = 0;
    
    accordions.forEach(acc => {
        const title = (acc.dataset.title || '').toLowerCase();
        const textContent = acc.textContent.toLowerCase();
        
        if (!query || title.includes(query) || textContent.includes(query)) {
            acc.style.display = '';
            visibleCount++;
        } else {
            acc.style.display = 'none';
        }
    });
    
    if (query) arabinoCard.style.display = 'none';
    else arabinoCard.style.display = '';
    
    if (visibleCount === 0) noResults.style.display = 'flex';
    else noResults.style.display = 'none';
}

// 🆕 باز کردن صفحه کلیپ (به صورت تمام صفحه)
function openClipViewer(clipId) {
    const clip = clipsData.find(c => c.id === clipId);
    if (!clip) return;
    
    document.getElementById('clip-viewer-title').textContent = clip.title;
    
    const content = document.getElementById('clip-viewer-content');
    content.innerHTML = `
        <div class="clip-viewer-video-wrapper">
            <video controls autoplay playsinline>
                <source src="${clip.videoUrl}" type="video/mp4">
            </video>
        </div>
    `;
    
    goToScreen('clip-viewer-page');
}

function closeClipViewer() {
    const video = document.querySelector('#clip-viewer-content video');
    if (video) video.pause();
    goToScreen('screen-clips');
}