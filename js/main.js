document.addEventListener('DOMContentLoaded', () => {
    const rulesContainer = document.getElementById('rules-container');
    const filtersContainer = document.getElementById('category-filters');
    const searchInput = document.getElementById('rule-search');

    // ==========================================
    // API CONFIG
    // ==========================================
    // Change this URL to your server's api.php path when deployed
    const API_URL = 'api.php';

    // ==========================================
    // DATA STATE
    // ==========================================
    let categories = [];
    let categoryIcons = {};
    let rules = [];
    let shopItems = [];
    let staffMembers = [];
    let announcements = [];
    let heroContent = {};
    let serverStats = {};
    let tournaments = [];
    let activeCategory = 'ALL';

    const SERVER_JOIN_CODE = 'q9zjkp';

    // Detect file:// mode (no server) — skip API entirely to avoid CORS errors
    const IS_LOCAL = window.location.protocol === 'file:';

    // ==========================================
    // FETCH ALL DATA FROM SERVER API
    // ==========================================
    async function loadSiteData() {
        try {
            if (IS_LOCAL) throw new Error('file:// mode — using localStorage');
            const res = await fetch(`${API_URL}?action=get_all`, { cache: 'no-cache' });
            if (!res.ok) throw new Error('API unreachable');
            const json = await res.json();
            if (!json.success) throw new Error('API returned failure');

            const d = json.data;
            categories = d.categories || [];
            categoryIcons = d.category_icons || {};
            rules = d.rules || [];
            features = d.features || [];
            staffMembers = d.staff || [];
            announcements = d.alerts || [];
            heroContent = d.hero || {};
            serverStats = d.server_stats || {};
            tournaments = d.tournaments || [];
            shopItems = d.shop || [];

        } catch (e) {
            // file:// mode or server unavailable — use localStorage silently
            categories = JSON.parse(localStorage.getItem('kurd_categories')) || ['GENERAL', 'POLICE', 'MEDIC', 'GANG'];
            categoryIcons = JSON.parse(localStorage.getItem('kurd_category_icons')) || { 'GENERAL': 'gavel', 'POLICE': 'user-nurse', 'MEDIC': 'suitcase-medical', 'GANG': 'skull' };
            rules = JSON.parse(localStorage.getItem('kurd_rules')) || [
                { id: 1, category: 'GENERAL', title: 'Respect Others', content: 'You must respect everyone. No racism or toxicity.', severity: 'High', punishment: 'Perm Ban', customIcon: '', imageUrl: '' },
                { id: 2, category: 'GENERAL', title: 'Fail Roleplay', content: 'Breaking character OOC during RP scenarios is strictly forbidden.', severity: 'Medium', punishment: 'Warning', customIcon: '', imageUrl: '' },
                { id: 3, category: 'GANG', title: 'Random Deathmatch (RDM)', content: 'Attacking or killing someone without proper RP initiation is forbidden.', severity: 'Critical', punishment: 'Temp Ban', customIcon: '', imageUrl: '' },
                { id: 4, category: 'POLICE', title: 'Fear RP & Value of Life', content: 'You must value your life. If a gun is aimed at your head, you must surrender.', severity: 'High', punishment: 'Warning', customIcon: '', imageUrl: '' }
            ];
            shopItems = JSON.parse(localStorage.getItem('kurd_shop')) || [
                { id: 1, title: 'ULTIMATE VIP PLUS', price: '25.00', category: 'VIP', image: 'https://placehold.co/400x250/111/f93838?text=VIP+PACK', desc: 'Get exclusive access to private cars, custom tags, and prioritized queue placement.' },
                { id: 2, title: '1,000,000 COINS', price: '10.00', category: 'COINS', image: 'https://placehold.co/400x250/111/f93838?text=COINS', desc: 'Instantly boost your in-game bank balance with one million server coins.' }
            ];
            staffMembers = JSON.parse(localStorage.getItem('kurd_staff')) || [{ id: 1, name: 'DILON', role: 'OWNER', desc: 'Founder & Lead Developer', status: 'online' }];
            announcements = JSON.parse(localStorage.getItem('kurd_alerts')) || [{ id: 1, text: 'Welcome to the new premium Kurd RedM RP experience!', status: 'active' }];
            heroContent = JSON.parse(localStorage.getItem('kurd_hero_content')) || { topTitle: 'WELCOME TO', highlightTitle: 'KURD REDM', subtitle: "Experience the most immersive Kurdish RedM RP server.", btnText: 'JOIN SERVER NOW', btnLink: 'redm://connect/q9zjkp' };
            serverStats = JSON.parse(localStorage.getItem('kurd_server_stats')) || { jobs: '20+', scripts: '50+', members: '200+' };
            tournaments = JSON.parse(localStorage.getItem('kurd_tournaments')) || [];
        }

        // Render everything after data load
        renderHero();
        renderHeroStats();
        renderShop();
        renderStaffMembers();
        renderFilters();
        renderRules();
        renderAnnouncements();
        renderServerStatus(false);
        renderTournamentsSection();
        fetchStats();
    }

    // ==========================================
    // RENDERERS
    // ==========================================
    function renderHero() {
        const titleEl = document.getElementById('hero-main-title');
        const subtitleEl = document.getElementById('hero-main-subtitle');
        const primaryBtn = document.getElementById('hero-btn-primary');

        if (titleEl) {
            titleEl.innerHTML = `${heroContent.topTitle || 'WELCOME TO'}<br><span class="hero-title-highlight" id="hero-highlight">${heroContent.highlightTitle || 'KURD REDM'}</span><br>ROLEPLAY`;
        }
        if (subtitleEl) {
            subtitleEl.innerText = heroContent.subtitle || '';
        }
        if (primaryBtn) {
            primaryBtn.innerHTML = `<i class="fas fa-horse"></i> ${heroContent.btnText || 'JOIN SERVER NOW'}`;
            primaryBtn.href = `redm://connect/${SERVER_JOIN_CODE}`;
        }
    }

    function renderHeroStats() {
        const container = document.getElementById('hero-stats-container');
        if (!container) return;

        const jobs = serverStats.jobs || '20+';
        const scripts = serverStats.scripts || '50+';
        const members = serverStats.members || '200+';

        container.innerHTML = `
            <div class="hero-stat-item">
                <span class="hero-stat-num" id="hero-stat-players">0</span>
                <span class="hero-stat-label">ONLINE NOW</span>
            </div>
            <div class="hero-stat-divider"></div>
            <div class="hero-stat-item">
                <span class="hero-stat-num">${jobs}</span>
                <span class="hero-stat-label">UNIQUE JOBS</span>
            </div>
            <div class="hero-stat-divider"></div>
            <div class="hero-stat-item">
                <span class="hero-stat-num">${scripts}</span>
                <span class="hero-stat-label">CUSTOM SCRIPTS</span>
            </div>
            <div class="hero-stat-divider"></div>
            <div class="hero-stat-item">
                <span class="hero-stat-num">${members}</span>
                <span class="hero-stat-label">MEMBERS</span>
            </div>
        `;
    }

    function renderServerStatus(isOnline = false, data = null) {
        const container = document.getElementById('server-stats-grid-container');
        if (!container) return;

        const count = data ? (data.players || 0) : 0;
        const statusText = isOnline ? 'ONLINE' : 'OFFLINE';
        const statusColor = isOnline ? '#2ecc71' : '#e74c3c';

        container.innerHTML = `
            <div class="stat-card ${isOnline ? 'online' : ''}">
                <div class="stat-icon"><i class="fas fa-users"></i></div>
                <div class="stat-info">
                    <h3>ACTIVE PLAYERS</h3>
                    <p id="live-player-count">${count} / 128</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background: ${isOnline ? 'rgba(46, 204, 113, 0.1)' : 'rgba(231, 76, 60, 0.1)'}">
                    <i class="fas fa-signal" style="color: ${statusColor}"></i>
                </div>
                <div class="stat-info">
                    <h3>SERVER STATUS</h3>
                    <p style="color: ${statusColor}">${statusText}</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon"><i class="fas fa-microchip"></i></div>
                <div class="stat-info"><h3>SCRIPTS</h3><p>OPTIMIZED</p></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon"><i class="fas fa-clock"></i></div>
                <div class="stat-info"><h3>UPTIME</h3><p>24/7 LIVE</p></div>
            </div>
        `;

        const heroPlayers = document.getElementById('hero-stat-players');
        if (heroPlayers) heroPlayers.innerText = count;
    }

    function renderShop() {
        const grid = document.getElementById('main-shop-grid');
        if (!grid) return;
        grid.innerHTML = '';
        shopItems.forEach(item => {
            const card = document.createElement('div');
            card.className = 'shop-card';
            let itemImage = item.image_url || item.image || 'https://placehold.co/400x250/111/f93838?text=ITEM';
            // If it's a local path from upload, ensure it's accessible
            if (itemImage && !itemImage.startsWith('http') && !itemImage.startsWith('data:')) {
                // No change needed as long as index.html is in the root, 
                // but we can be explicit if needed.
            }
            const itemDesc = item.description || item.desc || 'No description available.';
            
            card.innerHTML = `
                <div class="card-glow"></div>
                <div class="item-img-wrap">
                    <img src="${itemImage}" alt="${item.title}" onerror="this.src='https://placehold.co/400x250/111/f93838?text=ITEM'">
                    <span class="item-category">${item.category}</span>
                </div>
                <div class="item-info">
                    <h3>${item.title}</h3>
                    <p>${itemDesc}</p>
                    <div class="item-footer">
                        <div class="price-container" style="display:flex; flex-direction:column;">
                            ${item.discount > 0 ? `
                                <span class="original-price" style="text-decoration: line-through; opacity: 0.5; font-size: 0.8em; color: var(--premium-text-dim);">${item.price} $</span>
                                <span class="item-price" style="color: #2ecc71;">${(item.price * (1 - item.discount / 100)).toFixed(2)} <small>$</small></span>
                                <span class="sale-badge" style="position: absolute; top: 10px; right: 10px; background: #2ecc71; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; animation: pulse 2s infinite;">-${item.discount}%</span>
                            ` : `
                                <span class="item-price">${item.price} <small>$</small></span>
                            `}
                        </div>
                        <button class="btn-buy" onclick="event.stopPropagation(); window.open('https://discord.gg/yourlink', '_blank')">
                            <i class="fas fa-cart-plus"></i> BUY NOW
                        </button>
                    </div>
                </div>
            `;
            card.onclick = () => openShopModal(item);
            grid.appendChild(card);
        });
    }

    // --- SHOP MODAL LOGIC ---
    window.openShopModal = (item) => {
        const overlay = document.getElementById('shop-modal-overlay');
        if (!overlay) return;

        const modalImg = document.getElementById('modal-item-img');
        const modalImgContainer = modalImg.parentElement;

        modalImg.src = item.image_url || item.image || '';
        document.getElementById('modal-item-cat').innerText = item.category;
        document.getElementById('modal-item-title').innerText = item.title;
        
        // Remove old sale badge if exists
        const oldSale = modalImgContainer.querySelector('.modal-sale-badge');
        if (oldSale) oldSale.remove();

        const priceEl = document.getElementById('modal-item-price');
        if (item.discount > 0) {
            const discounted = (item.price * (1 - item.discount / 100)).toFixed(2);
            priceEl.innerHTML = `<span style="text-decoration:line-through; opacity:0.5; font-size:0.7em;">${item.price} $</span> ${discounted} $`;
            
            // Add new sale badge
            const saleBadge = document.createElement('div');
            saleBadge.className = 'modal-sale-badge';
            saleBadge.innerText = `-${item.discount}%`;
            modalImgContainer.appendChild(saleBadge);
        } else {
            priceEl.innerText = `${item.price} $`;
        }
        document.getElementById('modal-item-desc').innerText = item.description || item.desc || '';

        // Full Image View Logic (Improved)
        modalImgContainer.classList.remove('full-view');
        
        // Remove old listener if any (cloning to clean)
        const newContainer = modalImgContainer.cloneNode(true);
        modalImgContainer.parentNode.replaceChild(newContainer, modalImgContainer);
        
        const finalImg = newContainer.querySelector('#modal-item-img');
        newContainer.addEventListener('click', (e) => {
            e.stopPropagation();
            newContainer.classList.toggle('full-view');
        });

        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    window.closeShopModal = () => {
        const overlay = document.getElementById('shop-modal-overlay');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    const closeBtn = document.getElementById('close-shop-modal');
    if (closeBtn) closeBtn.onclick = closeShopModal;

    const modalOverlay = document.getElementById('shop-modal-overlay');
    if (modalOverlay) {
        modalOverlay.onclick = (e) => {
            if (e.target === modalOverlay) closeShopModal();
        };
    }

    function renderStaffMembers() {
        const grid = document.getElementById('main-staff-grid');
        if (!grid) return;
        grid.innerHTML = '';
        staffMembers.forEach(s => {
            const roleClass = (s.role || 'support').toLowerCase();
            const card = document.createElement('div');
            card.className = 'staff-card';
            card.setAttribute('data-role', s.role);
            const avatarUrl = s.avatar_url || s.avatar;
            const staffDesc = s.description || s.desc || '';
            
            card.innerHTML = `
                <div class="staff-card-bg"></div>
                <div class="staff-avatar ${roleClass}">
                    ${avatarUrl ? `<img src="${avatarUrl}" alt="${s.name}" style="width:100%; height:100%; border-radius:inherit; object-fit:cover;">` : `<i class="fas ${getRoleIcon(s.role)}"></i>`}
                </div>
                <div class="staff-online-badge ${s.status}"></div>
                <div class="staff-info">
                    <h3>${s.name}</h3>
                    <div class="staff-role-badge ${roleClass}-badge"><i class="fas ${getRoleIcon(s.role)}"></i> ${s.role}</div>
                    <p>${staffDesc}</p>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function getRoleIcon(role) {
        switch (role) {
            case 'OWNER': return 'fa-crown';
            case 'CO-OWNER': return 'fa-crown';
            case 'ADMIN': return 'fa-shield-halved';
            case 'MODERATOR': return 'fa-gavel';
            case 'SUPPORT': return 'fa-headset';
            default: return 'fa-user';
        }
    }

    function renderFilters() {
        if (!filtersContainer) return;
        filtersContainer.innerHTML = '';
        const allBtn = document.createElement('button');
        allBtn.className = `filter-btn ${activeCategory === 'ALL' ? 'active' : ''}`;
        allBtn.innerHTML = `<i class="fas fa-layer-group" style="margin-right: 6px;"></i> ALL`;
        allBtn.onclick = () => filterRules('ALL');
        filtersContainer.appendChild(allBtn);

        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `filter-btn ${activeCategory === cat ? 'active' : ''}`;
            let catIcon = categoryIcons[cat] || 'shield-halved';
            let formattedIcon = catIcon.startsWith('fa-') ? catIcon : 'fa-' + catIcon;
            btn.innerHTML = `<i class="fas ${formattedIcon}" style="margin-right: 6px;"></i> ${cat}`;
            btn.onclick = () => filterRules(cat);
            filtersContainer.appendChild(btn);
        });
    }

    function renderRules(searchTerm = '') {
        if (!rulesContainer) return;
        rulesContainer.innerHTML = '';
        const filtered = rules.filter(r => {
            const rTitle = r.title || '';
            const rContent = r.content || '';
            const rCategory = r.category || 'GENERAL';

            const matchesCat = activeCategory === 'ALL' || rCategory === activeCategory;
            const matchesSearch = rTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                rContent.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesCat && matchesSearch;
        });

        if (filtered.length === 0) {
            rulesContainer.innerHTML = `<div style="text-align:center; padding:60px; color:#555;"><h3>NO RULES FOUND</h3></div>`;
            return;
        }

        filtered.forEach((rule, index) => {
            const card = document.createElement('div');
            card.className = 'shop-card premium-card rule-card-modern';

            let catIcon = categoryIcons[rule.category] || 'shield-halved';
            let iconClass = catIcon.startsWith('fa-') ? catIcon : 'fa-' + catIcon;
            
            const customIcon = rule.custom_icon || rule.customIcon;
            const imageUrl = rule.image_url || rule.imageUrl;

            if (customIcon) iconClass = 'fa-' + customIcon.replace(/^fa-/, '');

            let iconHtml = imageUrl
                ? `<img src="${imageUrl}" alt="rule">`
                : `<div class="rule-icon-placeholder"><i class="fas ${iconClass}"></i></div>`;

            const imageHtmlForModal = imageUrl 
                ? `<img src="${imageUrl}" class="rule-actual-image">` 
                : `<i class="fas ${iconClass}"></i>`;

            card.innerHTML = `
                <div class="card-glow"></div>
                <div class="item-img-wrap">
                    ${iconHtml}
                    <span class="item-category">${rule.category}</span>
                </div>
                <div class="item-info">
                    <h3>${rule.title}</h3>
                    <p>${(rule.content || rule.desc || '').length > 120 ? (rule.content || rule.desc || '').substring(0, 120) + '...' : (rule.content || rule.desc || '')}</p>
                    <div class="item-footer">
                        <span class="item-price">RULE <small>#${rule.id}</small></span>
                        <button class="btn-buy view-rule-btn">
                            <i class="fas fa-eye"></i> READ MORE
                        </button>
                    </div>
                </div>
            `;
            
            // Set up click handlers
            const openModal = () => openRuleModal(rule, iconClass, imageHtmlForModal);
            card.onclick = openModal;
            card.querySelector('.view-rule-btn').onclick = (e) => {
                e.stopPropagation();
                openModal();
            };

            rulesContainer.appendChild(card);
        });
    }

    function renderAnnouncements() {
        const container = document.getElementById('announcement-container');
        const textEl = document.getElementById('announcement-text');
        if (!container || !textEl) return;

        const activeAlerts = announcements.filter(a => a.status === 'active');
        if (activeAlerts.length > 0) {
            container.style.display = 'flex';
            let msg = activeAlerts.map(a => `<span style="margin-right:100px;"><i class="fas fa-exclamation-circle"></i> ${a.text}</span>`).join('');
            textEl.innerHTML = msg;

            // Adjust header top if ticker is visible
            const header = document.querySelector('header');
            if (header) header.style.top = '41px';

            // Push overall body content down
            document.body.style.marginTop = '41px';
        } else {
            container.style.display = 'none';
            const header = document.querySelector('header');
            if (header) header.style.top = '0';
            document.body.style.marginTop = '0';
        }
    }

    function renderTournamentsSection() {
        const grid = document.getElementById('main-tournaments-grid');
        if (!grid) return;

        const accepted = tournaments.filter(t => t.status === 'accepted');
        if (accepted.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align:center; padding:60px; color:#555; background:var(--premium-card); border:1px solid var(--premium-border); border-radius:20px; backdrop-filter:blur(10px);">
                    <i class="fas fa-folder-open" style="font-size:40px; margin-bottom:15px; opacity:0.3;"></i>
                    <h3 style="color:#fff; font-family:var(--font-heading); font-size:24px;">NO QUALIFIED CLANS YET</h3>
                    <p style="color:rgba(255,255,255,0.4); font-size:14px; max-width:400px; margin:10px auto;">Register your clan now to be the first one featured here!</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = '';
        accepted.forEach(team => {
            const card = document.createElement('div');
            card.className = 'feature-card'; // Reuse global styles
            card.style.textAlign = 'center';
            card.style.padding = '40px 30px';

            const members = Array.isArray(team.members) ? team.members : [];

            card.innerHTML = `
                <div class="feature-icon-wrap" style="width:70px; height:70px; margin:0 auto 25px; background:rgba(249,56,56,0.1); border:1px solid rgba(249,56,56,0.2); border-radius:18px; display:flex; align-items:center; justify-content:center; color:#f93838; font-size:28px;">
                    <i class="fas fa-shield-halved"></i>
                </div>
                <h3 style="font-size:32px; color:#fff; margin-bottom:5px; font-family:var(--font-heading);">${team.clan_name}</h3>
                <div style="color:#f93838; font-weight:800; margin-bottom:25px; font-size:12px; letter-spacing:1px; text-transform:uppercase;">LEADER: ${team.owner_name}</div>
                
                <div style="background:rgba(0,0,0,0.3); padding:20px; border-radius:12px; text-align:left; border:1px solid rgba(255,255,255,0.05);">
                    <div style="font-size:10px; font-weight:800; color:rgba(255,255,255,0.3); margin-bottom:10px; text-transform:uppercase; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:5px;">ACTIVE ROSTER</div>
                    ${members.map(m => `
                        <div style="font-size:14px; color:#fff; padding:4px 0; display:flex; align-items:center; gap:10px;">
                            <i class="fas fa-check-circle" style="color:#f93838; font-size:10px;"></i> ${m}
                        </div>
                    `).join('')}
                    
                    <div style="font-size:14px; color:#f93838; font-weight:700; padding:4px 0; display:flex; align-items:center; gap:10px; margin-top:5px; border-top:1px solid rgba(255,255,255,0.05); padding-top:10px;">
                        <i class="fas fa-plus-circle" style="font-size:10px;"></i> RESERVE: ${team.reserve || 'NONE'}
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    // ==========================================
    // MODAL & UTILS
    // ==========================================
    window.openRuleModal = (rule, iconClass, imageContent) => {
        let overlay = document.getElementById('rule-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'rule-modal-overlay';
            overlay.className = 'rule-modal-overlay';
            document.body.appendChild(overlay);
            overlay.onclick = (e) => { if (e.target === overlay) closeRuleModal(); };
        }
        overlay.innerHTML = `
            <div class="rule-modal-container" dir="auto">
                <button class="rule-modal-close" onclick="closeRuleModal()"><i class="fas fa-times"></i></button>
                <div class="rule-modal-left"><div class="rule-modal-icon-wrapper">${imageContent}</div></div>
                <div class="rule-modal-right">
                    <div class="rule-modal-category">${rule.category}</div>
                    <h2 class="rule-modal-title">${rule.title}</h2>
                    <div class="rule-modal-content-text" style="unicode-bidi: plaintext;">${rule.content}</div>
                    <div style="margin-top:20px;">
                        <button class="btn-primary" onclick="copyRuleLink('${rule.id}', this)" style="width:100%"><i class="fas fa-link"></i> COPY LINK</button>
                    </div>
                </div>
            </div>
        `;
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    window.closeRuleModal = () => {
        const overlay = document.getElementById('rule-modal-overlay');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    window.copyRuleLink = (id, btn) => {
        const url = window.location.origin + window.location.pathname + '#rule-' + id;
        
        const performCopy = (text) => {
            if (navigator.clipboard && window.isSecureContext) {
                return navigator.clipboard.writeText(text);
            } else {
                // Fallback for non-HTTPS or unsupported browsers
                const textArea = document.createElement("textarea");
                textArea.value = text;
                textArea.style.position = "fixed";
                textArea.style.left = "-9999px";
                textArea.style.top = "0";
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                return new Promise((res, rej) => {
                    document.execCommand('copy') ? res() : rej();
                    textArea.remove();
                });
            }
        };

        performCopy(url).then(() => {
            const raw = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-check"></i> COPIED!';
            btn.style.background = '#2ecc71';
            setTimeout(() => {
                btn.innerHTML = raw;
                btn.style.background = '';
            }, 2000);
        }).catch(err => {
            console.error('Copy failed:', err);
            btn.innerHTML = '<i class="fas fa-times"></i> FAILED';
            setTimeout(() => btn.innerHTML = raw, 2000);
        });
    };

    window.filterRules = (cat) => {
        activeCategory = cat;
        renderFilters();
        renderRules(searchInput ? searchInput.value : '');
    };

    // ==========================================
    // SERVER STATUS FETCH
    // ==========================================
    async function fetchWithTimeout(url, timeoutMs = 5000) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(id);
            return res;
        } catch (e) {
            clearTimeout(id);
            throw e;
        }
    }

    async function fetchStats() {
        const targetUrl = `https://servers-frontend.fivem.net/api/servers/single/${SERVER_JOIN_CODE}`;
        const proxies = [
            'https://api.allorigins.win/raw?url=',
            'https://corsproxy.io/?',
            'https://api.codetabs.com/v1/proxy?quest='
        ];

        for (const proxy of proxies) {
            try {
                const res = await fetchWithTimeout(proxy + encodeURIComponent(targetUrl), 5000);
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.Data) {
                        const count = data.Data.clients || 0;
                        renderServerStatus(true, { players: count });
                        return;
                    }
                }
            } catch (e) {
                // try next proxy
            }
        }
        renderServerStatus(false);
    }

    // ==========================================
    // INITIALIZATION
    // ==========================================
    loadSiteData();
    setInterval(fetchStats, 30000);

    if (searchInput) {
        searchInput.oninput = (e) => renderRules(e.target.value);
    }

    // Tab Switching
    const navBtns = document.querySelectorAll('.nav-btn');
    const sections = ['home', 'server', 'shop', 'staff', 'rules'];

    function showSection(id) {
        sections.forEach(s => {
            const el = document.getElementById(s);
            if (el) el.style.display = (s === id) ? 'block' : 'none';
        });
        navBtns.forEach(b => b.classList.toggle('active', b.dataset.target === id));
    }

    navBtns.forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            showSection(btn.dataset.target);
            window.scrollTo(0, 0);
        };
    });

    showSection('home');

    // Staff Filter
    document.querySelectorAll('.staff-filter-btn').forEach(btn => {
        btn.onclick = () => {
            const role = btn.dataset.role;
            document.querySelectorAll('#main-staff-grid .staff-card').forEach(card => {
                card.style.display = (role === 'ALL' || card.dataset.role === role) ? 'block' : 'none';
            });
            document.querySelectorAll('.staff-filter-btn').forEach(b => b.classList.toggle('active', b === btn));
        };
    });
    // Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinksContainer = document.querySelector('.nav-links');
    
    if (mobileMenuBtn && navLinksContainer) {
        mobileMenuBtn.onclick = (e) => {
            e.stopPropagation();
            navLinksContainer.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars');
                icon.classList.toggle('fa-times');
            }
        };

        // Close menu when clicking a link
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinksContainer.classList.remove('active');
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) {
                    icon.classList.add('fa-bars');
                    icon.classList.remove('fa-times');
                }
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navLinksContainer.contains(e.target) && e.target !== mobileMenuBtn) {
                navLinksContainer.classList.remove('active');
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) {
                    icon.classList.add('fa-bars');
                    icon.classList.remove('fa-times');
                }
            }
        });
    }
});
