document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) { showError('프로젝트 ID가 없습니다.'); return; }

    showLoading();

    try {
        const res = await fetch('./data/projects.json');
        const projects = await res.json();
        const project = projects.find(p => p.id === id);

        if (!project) { showError(`'${id}' 프로젝트를 찾을 수 없습니다.`); return; }

        document.title = project.title;
        hideLoading();
        renderProjectBg(project);
        renderHero(project);
        const sorted = sortByDateDesc(project.systems.filter(s => !s.hidden));
        const mainSystems = sorted.filter(s => ((s.images && s.images.length > 0) || s.featured) && !s.minor);
        const otherSystems = sorted.filter(s => ((!s.images || s.images.length === 0) && !s.featured) || s.minor);
        renderTOC(mainSystems, otherSystems.length);
        renderSystems(mainSystems);
        renderOtherSystems(otherSystems);
        renderMisc(project.misc);
        if (id === 'kingsroad') renderHistoryToggle(sorted);
        initScrollAnimations();
        initLightbox();
        initScrollButtons();

    } catch (e) {
        showError('데이터를 불러오지 못했습니다. build.py를 먼저 실행해주세요.');
        console.error(e);
    }
});

function renderProjectBg(project) {
    if (!project.thumbnail) return;
    const bg = document.createElement('div');
    bg.id = 'project-bg';
    bg.style.cssText = `
        position: fixed; inset: 0; z-index: -1;
        background: url('${project.thumbnail}') center/cover no-repeat;
        opacity: 0.06; filter: blur(2px) saturate(0.4);
        pointer-events: none;
    `;
    document.body.appendChild(bg);
}

function showLoading() {
    document.getElementById('detail-hero').innerHTML = `
        <div class="loading-spinner">
            <div class="spinner"></div>
            <p>불러오는 중...</p>
        </div>
    `;
}

function hideLoading() {
    document.getElementById('detail-hero').innerHTML = '';
}

function renderHero(project) {
    const el = document.getElementById('detail-hero');
    const tagsHtml = project.tags.map(t => `<span class="detail-tag">${t}</span>`).join('');
    el.innerHTML = `
        ${project.badge ? `<div class="detail-badge">${project.badge.split('·').map(b => `<span class="badge-line">${b.trim()}</span>`).join('')}</div>` : ''}
        <h1 class="detail-title">${project.title}</h1>
        ${project.tagline ? `<p class="detail-tagline">${project.tagline}</p>` : ''}
        <div class="detail-tags">${tagsHtml}</div>
        ${project.dev ? `<p class="detail-dev">${project.dev}</p>` : ''}
    `;
}

function parseKoreanDate(str) {
    if (!str) return 0;
    const m = str.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
    if (!m) return 0;
    return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
}

function sortByDateDesc(systems) {
    return [...systems].sort((a, b) => parseKoreanDate(b.date) - parseKoreanDate(a.date));
}

const CATEGORY_LABELS = {
    Core: '코어', Input: '입력', Item: '아이템', Launching: '실행',
    Environment: '환경', Character: '캐릭터', World: '월드', Growth: '성장',
    Trade: '교환', Accomplishment: '달성', Collect: '수집', Dungeon: '전투/던전',
    Social: '소셜', Economy: '경제', Management: '경영', Idle: '방치',
    UX: 'UX', Convenience: '편의성', Guide: '가이드', BM: 'BM', Event: '행사',
    Service: '운영/서비스', Data: '데이터', Misc: '기타'
};
const CATEGORY_ORDER = ['Core','Input','Item','Launching','Environment','Character','World','Growth','Trade','Accomplishment','Collect','Dungeon','Social','Economy','Management','Idle','UX','Convenience','Guide','BM','Service','Event','Data','Misc'];

function groupByCategory(systems) {
    const grouped = {};
    systems.forEach((s, i) => {
        const cat = s.category || 'Misc';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push({ ...s, _idx: i });
    });
    // category 순서대로 정렬
    const result = [];
    CATEGORY_ORDER.forEach(cat => {
        if (grouped[cat]) result.push({ cat, label: CATEGORY_LABELS[cat] || cat, systems: grouped[cat] });
    });
    // 정의되지 않은 category 처리
    Object.keys(grouped).forEach(cat => {
        if (!CATEGORY_ORDER.includes(cat)) result.push({ cat, label: cat, systems: grouped[cat] });
    });
    return result;
}

function renderTOC(systems, otherCount = 0) {
    if (!systems || systems.length === 0) return;
    const el = document.getElementById('detail-toc');
    if (!el) return;

    const etcLink = otherCount > 0
        ? `<a href="#detail-misc-systems" class="toc-link toc-etc-link">Etc (${otherCount}건)</a>`
        : '';

    const hasCat = systems.some(s => s.category);
    if (!hasCat) {
        el.innerHTML = `
            <nav class="toc-nav">
                <span class="toc-label">시스템</span>
                <div class="toc-links">
                    ${systems.map((s, i) => `<a href="#system-${i}" class="toc-link">${s.name}</a>`).join('')}
                    ${etcLink}
                </div>
            </nav>
        `;
        return;
    }

    const groups = groupByCategory(systems);
    el.innerHTML = `
        <nav class="toc-nav">
            <span class="toc-label">시스템</span>
            <div class="toc-links">
                ${groups.map(g => `
                    <span class="toc-cat-label">${g.label}</span>
                    ${g.systems.map(s => `<a href="#system-${s._idx}" class="toc-link">${s.name}</a>`).join('')}
                `).join('')}
                ${etcLink}
            </div>
        </nav>
    `;
}

function renderSystems(systems) {
    const el = document.getElementById('detail-systems');
    if (!systems || systems.length === 0) {
        el.innerHTML = '<p class="system-placeholder">등록된 시스템이 없습니다.</p>';
        return;
    }

    const rolesHtml = (roles) => roles.length
        ? `<div class="role-tags">${roles.map(r => `<span class="role-tag">${r}</span>`).join('')}</div>`
        : '';

    const bulletsHtml = (bullets) => bullets.length
        ? `<ul class="system-sub-list">${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`
        : '';

    const imagesHtml = (images) => {
        if (!images || images.length === 0) return '';
        const isDual = images.length >= 2;
        const imgs = images.map(img => `
            <div class="gallery-item" style="cursor:pointer;">
                <img src="${img.file}" alt="${img.caption || ''}" class="system-img gallery-img">
                ${img.caption ? `<p class="img-caption">${img.caption}</p>` : ''}
            </div>
        `).join('');
        return `
            <div class="system-image-container${isDual ? ' dual-image' : ''}">
                ${imgs}
            </div>
        `;
    };

    const systemCardHtml = (s, i) => `
        <div class="system-item fade-in" id="system-${i}">
            <div class="system-header">
                <h3 class="system-name">${s.name}</h3>
                ${rolesHtml(s.roles)}
            </div>
            ${s.date ? `<p class="system-date">${s.date}</p>` : ''}
            ${s.desc ? `<p class="system-desc-main">${s.desc}</p>` : ''}
            ${s.sub ? `<p class="system-desc-sub">${s.sub}</p>` : ''}
            ${bulletsHtml(s.bullets)}
            ${imagesHtml(s.images)}
        </div>
    `;

    const hasCat = systems.some(s => s.category);
    if (!hasCat) {
        el.innerHTML = `
            <h2 class="detail-section-title">Designed</h2>
            <div class="system-list">
                ${systems.map((s, i) => systemCardHtml(s, i)).join('')}
            </div>
        `;
        return;
    }

    const groups = groupByCategory(systems);
    el.innerHTML = `
        <h2 class="detail-section-title">Designed</h2>
        ${groups.map(g => `
            <div class="system-category-group">
                <div class="system-category-header">
                    <span class="system-category-badge">${g.label}</span>
                    <span class="system-category-count">${g.systems.length}</span>
                </div>
                <div class="system-list">
                    ${g.systems.map(s => systemCardHtml(s, s._idx)).join('')}
                </div>
            </div>
        `).join('')}
    `;
}

function renderOtherSystems(systems) {
    if (!systems || systems.length === 0) return;
    const el = document.getElementById('detail-misc-systems');
    if (!el) return;

    const groups = groupByCategory(systems);

    el.innerHTML = `
        <h2 class="detail-section-title">Etc</h2>
        ${groups.map(g => `
            <div class="other-category-group">
                <span class="other-category-label">${g.label}</span>
                <ul class="other-system-list">
                    ${g.systems.map(s => {
                        const hasImg = s.images && s.images.length > 0;
                        const imgSrcs = hasImg ? JSON.stringify(s.images.map(i => i.file)) : '[]';
                        return `
                        <li class="other-system-item${hasImg ? ' has-preview' : ''}"
                            ${hasImg ? `data-imgs='${imgSrcs}' data-desc="${(s.desc || '').replace(/"/g, '&quot;')}" data-date="${s.date || ''}"` : ''}>
                            <span class="other-system-name">${s.name}${hasImg ? '<span class="other-system-has-img">+</span>' : ''}</span>
                            ${s.date ? `<span class="other-system-date">${s.date}</span>` : ''}
                        </li>`;
                    }).join('')}
                </ul>
            </div>
        `).join('')}
    `;
    el.style.display = 'block';
    initOtherSystemPopup();
}

function initOtherSystemPopup() {
    let popup = document.getElementById('other-preview-popup');
    if (!popup) {
        popup = document.createElement('div');
        popup.id = 'other-preview-popup';
        popup.innerHTML = `
            <div id="other-preview-imgs"></div>
            <div id="other-preview-info">
                <p id="other-preview-desc"></p>
                <span id="other-preview-date"></span>
            </div>
        `;
        document.body.appendChild(popup);
    }

    const isMobile = () => window.matchMedia('(hover: none)').matches;
    let activeItem = null;

    const positionDesktop = (mouseX, mouseY) => {
        const popupW = 560;
        const offset = 14;
        let left = mouseX + offset + window.scrollX;
        if (left + popupW > window.innerWidth - 16) left = mouseX - popupW - offset + window.scrollX;
        popup.style.left = left + 'px';
        popup.style.top = (mouseY - 20 + window.scrollY) + 'px';
    };

    const show = (item, mouseX, mouseY) => {
        const imgs = JSON.parse(item.dataset.imgs || '[]');
        const container = document.getElementById('other-preview-imgs');
        container.innerHTML = imgs.map(src => `<img src="${src}" alt="" class="other-preview-img-item">`).join('');
        document.getElementById('other-preview-desc').textContent = item.dataset.desc;
        document.getElementById('other-preview-date').textContent = item.dataset.date;
        popup.classList.add('visible');
        if (!isMobile()) positionDesktop(mouseX, mouseY);
    };
    const move = (item, mouseX, mouseY) => {
        if (!popup.classList.contains('visible') || isMobile()) return;
        positionDesktop(mouseX, mouseY);
    };
    const hide = () => { popup.classList.remove('visible'); activeItem = null; };

    document.querySelectorAll('.other-system-item.has-preview').forEach(item => {
        if (!isMobile()) {
            item.addEventListener('mouseenter', (e) => show(item, e.clientX, e.clientY));
            item.addEventListener('mousemove', (e) => move(item, e.clientX, e.clientY));
            item.addEventListener('mouseleave', hide);
        } else {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                if (activeItem === item) { hide(); return; }
                activeItem = item;
                show(item);
            });
        }
    });

    document.addEventListener('click', () => {
        if (activeItem) hide();
    });
}

function renderMisc(misc) {
    if (!misc || misc.length === 0) return;
    const section = document.getElementById('detail-misc');
    const grid = document.getElementById('misc-grid');
    grid.innerHTML = misc.map(img => `
        <div class="improvement-card gallery-item" style="cursor:pointer;">
            <img src="${img.file}" alt="${img.caption || ''}" class="gallery-img">
            ${img.caption ? `<div class="card-overlay"><span>${img.caption}</span></div>` : ''}
        </div>
    `).join('');
    section.style.display = 'block';
}

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    document.querySelectorAll('.system-item').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        observer.observe(el);
    });
}

function initLightbox() {
    const modal = document.getElementById('lightbox');
    const modalImg = document.getElementById('lightbox-img');
    const closeBtn = document.querySelector('.lightbox-close');

    document.body.addEventListener('click', (e) => {
        const item = e.target.closest('.gallery-item');
        if (item) {
            const img = item.querySelector('.gallery-img');
            if (img) { modal.style.display = 'flex'; modalImg.src = img.src; }
        }
    });

    closeBtn.addEventListener('click', () => modal.style.display = 'none');
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.style.display = 'none'; });
}

function initScrollButtons() {
    const btnTop = document.getElementById('btn-top');
    const btnBottom = document.getElementById('btn-bottom');
    if (!btnTop || !btnBottom) return;

    window.addEventListener('scroll', () => {
        const scrolled = window.scrollY > 300;
        const atBottom = window.scrollY + window.innerHeight >= document.body.scrollHeight - 100;
        btnTop.classList.toggle('visible', scrolled);
        btnBottom.classList.toggle('visible', !atBottom);
    });

    btnTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    btnBottom.addEventListener('click', () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
}

function renderHistoryToggle(allSystems) {
    const toggle = document.getElementById('detail-view-toggle');
    const historySection = document.getElementById('detail-history');
    const categoryEls = ['detail-toc', 'detail-systems', 'detail-misc-systems', 'detail-misc'];

    toggle.style.display = 'flex';

    // 히스토리 렌더링
    const withDate = allSystems.filter(s => s.date);
    const noDate = allSystems.filter(s => !s.date);

    const rows = withDate.map(s => {
        const catLabel = CATEGORY_LABELS[s.category] || s.category || '';
        const tag = s.minor ? '<span class="history-tag">기타</span>' : '';
        return `
        <div class="history-row">
            <span class="history-date">${s.date.replace(/ · /g, '<br class="date-break">')}</span>
            <span class="history-cat">${catLabel}</span>
            <span class="history-name">${s.name}${tag}</span>
        </div>`;
    }).join('');

    const noDateRows = noDate.length ? `
        <div class="history-group-label">날짜 미상</div>
        ${noDate.map(s => {
            const catLabel = CATEGORY_LABELS[s.category] || s.category || '';
            const tag = s.minor ? '<span class="history-tag">기타</span>' : '';
            return `<div class="history-row">
                <span class="history-date">—</span>
                <span class="history-cat">${catLabel}</span>
                <span class="history-name">${s.name}${tag}</span>
            </div>`;
        }).join('')}` : '';

    historySection.innerHTML = `<div class="history-list">${rows}${noDateRows}</div>`;

    // 탭 토글
    const tabCat = document.getElementById('tab-category');
    const tabHist = document.getElementById('tab-history');

    const showCategory = () => {
        categoryEls.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = '';
        });
        historySection.style.display = 'none';
        tabCat.classList.add('active');
        tabHist.classList.remove('active');
    };

    const showHistory = () => {
        categoryEls.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
        historySection.style.display = 'block';
        tabHist.classList.add('active');
        tabCat.classList.remove('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    tabCat.addEventListener('click', showCategory);
    tabHist.addEventListener('click', showHistory);
}

function showError(msg) {
    hideLoading();
    document.getElementById('detail-systems').innerHTML = `<p class="system-placeholder">${msg}</p>`;
}
