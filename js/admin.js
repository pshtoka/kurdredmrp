/* ============================================================
   KURD REDM RP - ADMIN PANEL CORE (Final Stability Overhaul)
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    console.log("INITIALIZING KURD ADMIN...");

    const API_URL = 'api.php';
    const API_SECRET = 'kurd_admin_2025_secret_key';
    const IS_LOCAL = window.location.protocol === 'file:';

    // State
    let currentAdmin = null;
    let tournaments = [];
    let bracketData = [];
    let heroContent = {};
    let serverStats = {};
    let rules = [];
    let shopItems = [];
    let staff = [];
    let alerts = [];
    let adminAccounts = []; // New

    // Selectors
    const adminLayout = document.getElementById('admin-layout');
    const loginOverlay = document.getElementById('login-overlay');
    const consoleEl = document.getElementById('admin-console');
    const bracketList = document.getElementById('admin-bracket-list');
    const tourList = document.getElementById('admin-tournaments-list');
    const tabBtns = document.querySelectorAll('.nav-btn[data-tab]');
    const tabContents = document.getElementsByClassName('admin-tab-content');

    function logConsole(msg, type = 'system') {
        if (!consoleEl) return;
        const line = document.createElement('div');
        line.style.cssText = "margin-bottom:6px; border-left:3px solid #f93838; padding-left:10px; font-size:12px; color:#fff;";
        if (type === 'data') line.style.borderColor = "#2ecc71";
        if (type === 'net') line.style.borderColor = "#3498db";
        line.innerHTML = `<span style="opacity:0.3; margin-right:8px;">${new Date().toLocaleTimeString()}</span> <strong style="color:#f93838;">[${type.toUpperCase()}]</strong> ${msg}`;
        consoleEl.prepend(line);
        if (consoleEl.children.length > 30) consoleEl.lastChild.remove();
    }

    // --- AUTH ---
    const storedAdmin = sessionStorage.getItem('kurd_admin_user');
    if (storedAdmin) {
        currentAdmin = JSON.parse(storedAdmin);
        if (loginOverlay) loginOverlay.style.display = 'none';
        if (adminLayout) adminLayout.style.display = 'grid';
        
        // Show/Hide Admin Mgmt based on role
        const navMgmt = document.getElementById('nav-admin-mgmt');
        if (navMgmt) navMgmt.style.display = currentAdmin.role === 'superadmin' ? 'flex' : 'none';
        
        // Update Profile Info
        const pUser = document.getElementById('profile-display-username');
        const pRole = document.getElementById('profile-display-role');
        if (pUser) pUser.innerText = currentAdmin.username;
        if (pRole) {
            pRole.innerText = currentAdmin.role === 'superadmin' ? 'SUPER ADMIN' : 'ADMIN';
            pRole.style.background = currentAdmin.role === 'superadmin' ? 'var(--red)' : '#3498db';
        }

        loadAllData();
    } else {
        if (loginOverlay) loginOverlay.style.display = 'flex';
    }

    const loginF = document.getElementById('login-form');
    if (loginF) {
        loginF.addEventListener('submit', async (e) => {
            e.preventDefault();
            const u = document.getElementById('username').value;
            const p = document.getElementById('password').value;
            const errEl = document.getElementById('login-error');
            
            try {
                const res = await fetch(API_URL + "?action=login", {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ admin_username: u, admin_password: p })
                });
                
                const text = await res.text();
                let json;
                try {
                    json = JSON.parse(text);
                } catch (e) {
                    console.error("Non-JSON response:", text);
                    if (errEl) {
                        errEl.innerText = 'SERVER ERROR: Make sure database tables are set up. Check api.php is accessible.';
                        errEl.style.display = 'block';
                    }
                    return;
                }
                
                if (json.success) {
                    sessionStorage.setItem('kurd_admin_user', JSON.stringify({
                        username: json.admin.username,
                        role: json.admin.role,
                        p: p 
                    }));
                    window.location.reload();
                } else {
                    if (errEl) {
                        errEl.innerText = json.error || "INVALID USERNAME OR PASSWORD.";
                        errEl.style.display = 'block';
                    }
                }
            } catch (err) {
                console.error("Fetch error:", err);
                if (errEl) {
                    errEl.innerText = 'CONNECTION FAILED: ' + err.message;
                    errEl.style.display = 'block';
                }
            }
        });
    }

    const logoutB = document.getElementById('logout-btn');
    if (logoutB) {
        logoutB.onclick = () => { sessionStorage.removeItem('kurd_admin_user'); window.location.reload(); };
    }

    // Helper for API calls with auth
    async function apiPost(action, data = {}) {
        const admin = JSON.parse(sessionStorage.getItem('kurd_admin_user'));
        const body = {
            ...data,
            admin_username: admin?.username,
            admin_password: admin?.p
        };
        const res = await fetch(`${API_URL}?action=${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        return await res.json();
    }

    // --- TABS ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.tab;
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            for (let c of tabContents) {
                c.style.display = c.id === target ? 'block' : 'none';
            }
            
            // Page Titles & Breadcrumbs
            const titles = {
                'tab-dashboard': 'ANALYTICS <span style="color:var(--red);">DASHBOARD</span>',
                'tab-server-status': 'LIVE <span style="color:var(--red);">TELEMETRY</span>',
                'tab-scoreboard': 'PLAYER <span style="color:var(--red);">RANKINGS</span>',
                'tab-hero': 'HERO <span style="color:var(--red);">CONTENT</span>',
                'tab-site-settings': 'GLOBAL <span style="color:var(--red);">SETTINGS</span>',
                'tab-shop': 'SHOP <span style="color:var(--red);">MANAGER</span>',
                'tab-rules': 'RULES <span style="color:var(--red);">DATABASE</span>',
                'tab-staff': 'STAFF <span style="color:var(--red);">ROSTER</span>',
                'tab-tournaments': 'TOURNAMENT <span style="color:var(--red);">MGMT</span>',
                'tab-bracket-mgmt': 'BRACKET <span style="color:var(--red);">SYSTEM</span>',
                'tab-users': 'USER <span style="color:var(--red);">DATABASE</span>',
                'tab-alerts': 'SYSTEM <span style="color:var(--red);">ALERTS</span>',
                'tab-admin-mgmt': 'ADMIN <span style="color:var(--red);">MANAGEMENT</span>',
                'tab-profile': 'MY <span style="color:var(--red);">PROFILE</span>'
            };
            const breadcrumbs = {
                'tab-dashboard': 'Overview / Analytics',
                'tab-server-status': 'Overview / Live Status',
                'tab-scoreboard': 'Overview / Scoreboard',
                'tab-hero': 'Site Content / Hero Section',
                'tab-site-settings': 'Site Content / Global Settings',
                'tab-shop': 'Site Content / Shop Manager',
                'tab-rules': 'Site Content / Rules',
                'tab-staff': 'Site Content / Staff',
                'tab-tournaments': 'Server Mgmt / Tournaments',
                'tab-bracket-mgmt': 'Server Mgmt / Brackets',
                'tab-users': 'Server Mgmt / Users',
                'tab-alerts': 'Server Mgmt / Alerts',
                'tab-admin-mgmt': 'Management / Admins',
                'tab-profile': 'Management / Profile'
            };

            const pageTitle = document.getElementById('page-title');
            const breadcrumbEl = document.querySelector('.admin-header span');
            
            if (pageTitle && titles[target]) pageTitle.innerHTML = titles[target];
            if (breadcrumbEl && breadcrumbs[target]) breadcrumbEl.innerText = breadcrumbs[target].toUpperCase();

            if (target === 'tab-tournaments') renderTournaments();
            if (target === 'tab-bracket-mgmt') renderBracketAdmin();
            if (target === 'tab-scoreboard') renderScoreboard();
            if (target === 'tab-users') renderUsers();
            if (target === 'tab-hero') loadHeroForm();
            if (target === 'tab-shop') renderShopAdmin();
            if (target === 'tab-admin-mgmt') loadAdmins();
            if (target === 'tab-profile') {
                 document.getElementById('profile-new-pass').value = '';
                 document.getElementById('profile-confirm-pass').value = '';
            }
        });
    });

    // --- FORM LOADING & SAVING ---
    function loadHeroForm() {
        const h = heroContent;
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
        set('hero-top-title', h.topTitle || h.top_title);
        set('hero-highlight-title', h.highlightTitle || h.highlight);
        set('hero-subtitle', h.subtitle);
        set('hero-btn-1-text', h.btnText || h.btn_text);
        set('hero-btn-1-link', h.btnLink || h.btn_link);
    }

    function loadSettingsForm() {
        const set = (id, k) => { const el = document.getElementById(id); if (el) el.value = localStorage.getItem(k) || ''; };
        set('config-server-link', 'kurd_config_server');
        set('config-discord-link', 'kurd_config_discord');
        set('config-announcement', 'kurd_config_announcement');
        const ticker = document.getElementById('config-show-ticker');
        if (ticker) ticker.checked = localStorage.getItem('kurd_config_show_ticker') === 'true';
    }

    // Handle Hero Form Submit
    const heroF = document.getElementById('hero-form');
    if (heroF) {
        heroF.onsubmit = (e) => {
            e.preventDefault();
            heroContent = {
                topTitle: document.getElementById('hero-top-title').value,
                highlightTitle: document.getElementById('hero-highlight-title').value,
                subtitle: document.getElementById('hero-subtitle').value,
                btnText: document.getElementById('hero-btn-1-text').value,
                btnLink: document.getElementById('hero-btn-1-link').value
            };
            saveData('kurd_hero', heroContent);
            logConsole("Hero section synchronized.", "data");
            alert("Hero Content Updated!");
        };
    }

    // Handle Settings Form Submit
    const settingsF = document.getElementById('global-settings-form');
    if (settingsF) {
        settingsF.onsubmit = (e) => {
            e.preventDefault();
            localStorage.setItem('kurd_config_server', document.getElementById('config-server-link').value);
            localStorage.setItem('kurd_config_discord', document.getElementById('config-discord-link').value);
            localStorage.setItem('kurd_config_announcement', document.getElementById('config-announcement').value);
            localStorage.setItem('kurd_config_show_ticker', document.getElementById('config-show-ticker').checked);
            logConsole("Global site configuration saved.", "net");
            alert("Global Settings Saved!");
        };
    }

    // --- DATA MANAGEMENT ---
    async function saveData(key, data) {
        if (IS_LOCAL) {
            localStorage.setItem(key, JSON.stringify(data));
        } else {
            const serverKey = key.replace('kurd_', '');
            try {
                const json = await apiPost('save_all', { [serverKey]: data });
                if (json.success) logConsole(`Sync success: ${serverKey}`, "net");
                else if (json.error === 'Unauthorized') window.location.reload();
            } catch (e) {
                logConsole(`Sync failed: ${serverKey}`, "error");
            }
        }
    }

    // --- ADMIN MANAGEMENT ---
    async function loadAdmins() {
        if (IS_LOCAL) return;
        try {
            const json = await apiPost('get_admins');
            if (json.success) {
                adminAccounts = json.admins;
                renderAdmins();
            }
        } catch (e) { console.error(e); }
    }

    function renderAdmins() {
        const list = document.getElementById('admin-accounts-list');
        if (!list) return;
        list.innerHTML = adminAccounts.map(a => `
            <div class="admin-list-item">
                <div style="display:flex; align-items:center; gap:12px;">
                    <div style="width:32px; height:32px; border-radius:50%; background:rgba(249,56,56,0.1); display:flex; align-items:center; justify-content:center; color:#f93838;">
                        <i class="fas fa-user-shield"></i>
                    </div>
                    <div>
                        <strong style="display:block;">${a.username}</strong>
                        <span style="font-size:10px; color:${a.role === 'superadmin' ? 'var(--red)' : '#3498db'}; font-weight:700;">${a.role.toUpperCase()}</span>
                    </div>
                </div>
                <div style="display:flex; gap:5px;">
                    <button onclick="editAdminAccount(${a.id})" class="btn-primary" style="padding:7px 12px; background:#3498db; box-shadow:none;"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteAdminAccount(${a.id})" class="btn-danger"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');
    }

    const adminMgmtF = document.getElementById('admin-mgmt-form');
    if (adminMgmtF) {
        adminMgmtF.onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('mgmt-admin-id').value;
            const username = document.getElementById('mgmt-admin-user').value;
            const password = document.getElementById('mgmt-admin-pass').value;
            const role = document.getElementById('mgmt-admin-role').value;

            try {
                const json = await apiPost('upsert_admin', { id, username, password, role });
                if (json.success) {
                    alert("Admin Account Saved!");
                    resetAdminMgmtForm();
                    loadAdmins();
                } else {
                    alert("Error: " + json.error);
                }
            } catch (err) { alert("Action Failed."); }
        };
    }

    window.editAdminAccount = (id) => {
        const admin = adminAccounts.find(a => a.id == id);
        if (!admin) return;
        document.getElementById('mgmt-admin-id').value = admin.id;
        document.getElementById('mgmt-admin-user').value = admin.username;
        document.getElementById('mgmt-admin-pass').value = '';
        document.getElementById('mgmt-admin-role').value = admin.role;
        document.getElementById('admin-form-title').innerText = 'EDIT ADMIN ACCOUNT';
        document.getElementById('mgmt-admin-cancel').style.display = 'block';
    };

    window.deleteAdminAccount = async (id) => {
        if (!confirm("Delete this admin account?")) return;
        try {
            const json = await apiPost('delete_admin', { id });
            if (json.success) loadAdmins();
            else alert("Error: " + json.error);
        } catch (e) { alert("Delete Failed."); }
    };

    function resetAdminMgmtForm() {
        if (adminMgmtF) adminMgmtF.reset();
        document.getElementById('mgmt-admin-id').value = '';
        document.getElementById('admin-form-title').innerText = 'CREATE NEW ADMIN';
        document.getElementById('mgmt-admin-cancel').style.display = 'none';
    }

    const cancelAdminMgmtB = document.getElementById('mgmt-admin-cancel');
    if (cancelAdminMgmtB) cancelAdminMgmtB.onclick = resetAdminMgmtForm;

    // --- PROFILE MANAGEMENT ---
    const profilePassF = document.getElementById('profile-password-form');
    if (profilePassF) {
        profilePassF.onsubmit = async (e) => {
            e.preventDefault();
            const p1 = document.getElementById('profile-new-pass').value;
            const p2 = document.getElementById('profile-confirm-pass').value;
            if (p1 !== p2) return alert("Passwords do not match!");

            try {
                const json = await apiPost('change_password', { new_password: p1 });
                if (json.success) {
                    alert("Password Updated Successfully!");
                    profilePassF.reset();
                    // Update the stored password in session for future requests
                    const admin = JSON.parse(sessionStorage.getItem('kurd_admin_user'));
                    admin.p = p1;
                    sessionStorage.setItem('kurd_admin_user', JSON.stringify(admin));
                } else {
                    alert("Error: " + json.error);
                }
            } catch (e) { alert("Update Failed."); }
        };
    }

    // --- RULES MGMT ---
    const ruleF = document.getElementById('rule-form');
    if (ruleF) {
        ruleF.onsubmit = (e) => {
            e.preventDefault();
            const newRule = {
                id: Date.now(),
                title: document.getElementById('rule-title').value,
                category: document.getElementById('rule-cat').value,
                severity: document.getElementById('rule-severity').value,
                content: document.getElementById('rule-desc').value,
                punishment: 'N/A',
                customIcon: '',
                imageUrl: ''
            };
            rules.push(newRule);
            saveData('kurd_rules', rules);
            renderRules();
            ruleF.reset();
            logConsole(`New rule added: ${newRule.title}`, "system");
        };
    }

    function renderRules() {
        const list = document.getElementById('admin-rules-list');
        if (!list) return;
        list.innerHTML = rules.map(r => `
            <div class="admin-list-item">
                <div>
                    <div style="display:flex; gap:8px; margin-bottom:5px;">
                        <span class="badge-severity ${r.severity}">${r.severity}</span>
                        <span style="font-size:10px; background:rgba(255,255,255,0.05); padding:2px 8px; border-radius:4px; font-weight:700; color:rgba(255,255,255,0.5);">${r.category || 'GENERAL'}</span>
                    </div>
                    <strong style="color:#fff;">${r.title}</strong>
                    <p style="font-size:12px; color:rgba(255,255,255,0.4); margin-top:5px;">${r.content || r.description || r.desc || ''}</p>
                </div>
                <button onclick="deleteItem('rules', ${r.id})" class="btn-danger"><i class="fas fa-trash"></i></button>
            </div>
        `).join('');
    }

    // --- SHOP MGMT (STABILITY FIX) ---
    const getShopEl = (id) => document.getElementById(id);
    
    // Upload Handler
    const shopImgFile = getShopEl('shop-image-file');
    if (shopImgFile) {
        shopImgFile.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('image', file);
            
            const admin = JSON.parse(sessionStorage.getItem('kurd_admin_user'));
            if (admin) {
                formData.append('admin_username', admin.username);
                formData.append('admin_password', admin.p);
            }

            try {
                logConsole("Uploading image...", "net");
                const res = await fetch(API_URL + "?action=upload_image", {
                    method: 'POST',
                    body: formData
                });
                const json = await res.json();
                if (json.success) {
                    const pathInput = getShopEl('shop-image-path');
                    const preview = getShopEl('shop-img-preview');
                    const wrap = getShopEl('shop-img-preview-wrap');
                    
                    if (pathInput) pathInput.value = json.path;
                    if (preview) preview.src = json.path;
                    if (wrap) wrap.style.display = 'block';
                    
                    logConsole("Image uploaded successfully.", "data");
                } else {
                    alert("Upload failed: " + (json.error || "Unknown error"));
                }
            } catch (err) {
                console.error("Upload error:", err);
                alert("Upload error. Ensure the 'uploads/' directory is writable on the server.");
            }
        };
    }

    const shopF = getShopEl('shop-form');
    if (shopF) {
        shopF.onsubmit = (e) => {
            e.preventDefault();
            
            // Defensive data collection
            const elTitle = getShopEl('shop-title');
            const elPrice = getShopEl('shop-price');
            const elCat = getShopEl('shop-cat');
            const elPath = getShopEl('shop-image-path');
            const elDesc = getShopEl('shop-desc');
            const elDisc = getShopEl('shop-discount');
            const elEditId = getShopEl('shop-edit-id');

            if (!elTitle || !elPrice) {
                console.error("Critical shop elements missing!");
                return;
            }

            const getValue = (id) => {
                const el = getShopEl(id);
                return el ? el.value : "";
            };

            const editId = getValue('shop-edit-id');
            
            const newItem = {
                id: editId ? parseInt(editId) : Date.now(),
                title: getValue('shop-title'),
                price: parseFloat(getValue('shop-price')) || 0,
                category: getValue('shop-cat') || "OTHER",
                image_url: getValue('shop-image-path'),
                description: getValue('shop-desc'),
                discount: parseInt(getValue('shop-discount')) || 0
            };

            if (!newItem.title) {
                alert("Please enter an item title!");
                return;
            }

            if (editId) {
                const idx = shopItems.findIndex(x => parseInt(x.id) === parseInt(editId));
                if (idx !== -1) {
                    shopItems[idx] = newItem;
                    logConsole(`Shop item updated: ${newItem.title}`, "system");
                }
            } else {
                shopItems.push(newItem);
                logConsole(`New shop item added: ${newItem.title}`, "system");
            }

            saveData('kurd_shop', shopItems);
            resetShopForm();
            renderShopAdmin();
        };
    }

    const shopCancelBtn = getShopEl('shop-cancel-btn');
    if (shopCancelBtn) {
        shopCancelBtn.onclick = () => resetShopForm();
    }

    function resetShopForm() {
        const f = getShopEl('shop-form');
        const eid = getShopEl('shop-edit-id');
        const path = getShopEl('shop-image-path');
        const wrap = getShopEl('shop-img-preview-wrap');
        const sbtn = getShopEl('shop-submit-btn');
        const cbtn = getShopEl('shop-cancel-btn');

        if (f) f.reset();
        if (eid) eid.value = '';
        if (path) path.value = '';
        if (wrap) wrap.style.display = 'none';
        if (sbtn) sbtn.innerHTML = '<i class="fas fa-plus"></i> ADD TO SHOP';
        if (cbtn) cbtn.style.display = 'none';
    }

    window.editShopItem = (id) => {
        const item = shopItems.find(x => parseInt(x.id) === parseInt(id));
        if (!item) return;

        const set = (id, val) => { const el = getShopEl(id); if(el) el.value = val; };
        
        set('shop-title', item.title);
        set('shop-price', item.price);
        set('shop-cat', item.category);
        set('shop-desc', item.description || item.desc || '');
        set('shop-discount', item.discount || 0);
        set('shop-edit-id', item.id);
        
        const imgPath = item.image_url || item.image || '';
        const elPath = getShopEl('shop-image-path');
        const preview = getShopEl('shop-img-preview');
        const wrap = getShopEl('shop-img-preview-wrap');

        if (elPath) elPath.value = imgPath;
        if (imgPath && preview && wrap) {
            preview.src = imgPath;
            wrap.style.display = 'block';
        }

        const sbtn = getShopEl('shop-submit-btn');
        const cbtn = getShopEl('shop-cancel-btn');
        if (sbtn) sbtn.innerHTML = '<i class="fas fa-save"></i> UPDATE ITEM';
        if (cbtn) cbtn.style.display = 'block';
        
        const card = document.querySelector('#tab-shop .admin-card');
        if (card) card.scrollIntoView({ behavior: 'smooth' });
    };

    function renderShopAdmin() {
        const list = document.getElementById('admin-shop-list');
        if (!list) return;
        list.innerHTML = shopItems.map(item => `
            <div class="admin-list-item">
                <div style="display:flex; align-items:center; gap:15px; flex:1;">
                    <img src="${item.image_url || item.image}" style="width:60px; height:40px; object-fit:cover; border-radius:6px; background:#000;" onerror="this.src='https://placehold.co/60x40/111/f93838?text=IMG'">
                    <div>
                        <strong style="display:block;">${item.title}</strong>
                        <span style="font-size:10px; color:var(--red); font-weight:800;">
                            ${item.price}$ 
                            ${item.discount > 0 ? `<span style="color:#2ecc71; margin-left:5px;">(-${item.discount}%)</span>` : ''}
                            - ${item.category}
                        </span>
                    </div>
                </div>
                <div style="display:flex; gap:5px;">
                    <button onclick="editShopItem(${item.id})" class="btn-primary" style="padding:7px 12px; background:#3498db; box-shadow:none;"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteItem('shop', ${item.id})" class="btn-danger"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');
    }

    // --- STAFF MGMT ---
    const staffF = document.getElementById('staff-form');
    if (staffF) {
        staffF.onsubmit = (e) => {
            e.preventDefault();
            const newStaff = {
                id: Date.now(),
                name: document.getElementById('staff-name').value,
                role: document.getElementById('staff-role').value,
                avatar: document.getElementById('staff-avatar').value
            };
            staff.push(newStaff);
            saveData('kurd_staff', staff);
            renderStaff();
            staffF.reset();
            logConsole(`Staff roster updated: ${newStaff.name}`, "system");
        };
    }

    function renderStaff() {
        const list = document.getElementById('admin-staff-list');
        if (!list) return;
        list.innerHTML = staff.map(s => `
            <div class="admin-list-item">
                <div style="display:flex; align-items:center; gap:12px;">
                    <img src="${s.avatar_url || s.avatar}" style="width:32px; height:32px; border-radius:50%; background:var(--bg-3);" onerror="this.src='https://placehold.co/32x32/111/f93838?text=S'">
                    <div>
                        <strong style="display:block;">${s.name}</strong>
                        <span style="font-size:10px; color:var(--red); font-weight:700;">${s.role}</span>
                    </div>
                </div>
                <button onclick="deleteItem('staff', ${s.id})" class="btn-danger"><i class="fas fa-trash"></i></button>
            </div>
        `).join('');
    }

    // --- DELETE LOGIC ---
    window.deleteItem = (type, id) => {
        if (!confirm("Are you sure you want to delete this item?")) return;
        if (type === 'rules') { rules = rules.filter(x => x.id !== id); saveData('kurd_rules', rules); renderRules(); }
        if (type === 'shop') { shopItems = shopItems.filter(x => x.id !== id); saveData('kurd_shop', shopItems); renderShopAdmin(); }
        if (type === 'staff') { staff = staff.filter(x => x.id !== id); saveData('kurd_staff', staff); renderStaff(); }
        logConsole(`Item deleted from ${type}.`, "system");
    }

    // --- TELEMETRY SIMULATION (Simplified) ---
    function simulateStats() {
        const cpuEl = document.getElementById('dash-cpu-load');
        if (cpuEl) cpuEl.innerText = (5 + Math.floor(Math.random() * 10)) + '%';
    }
    setInterval(simulateStats, 5000);

    // --- DATA ---
    async function loadAllData() {
        logConsole("Synchronizing database...", "net");
        try {
            let d;
            if (IS_LOCAL) {
                const parse = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } };
                tournaments = parse('kurd_tournaments', []);
                bracketData = parse('kurd_bracket', []);
                heroContent = parse('kurd_hero', { top_title: 'WELCOME TO', highlight: 'KURD REDM', subtitle: 'Experience the most immersive...', btn_text: 'JOIN NOW', btn_link: '#' });
                rules = parse('kurd_rules', []);
                shopItems = parse('kurd_shop', []);
                staff = parse('kurd_staff', []);
                logConsole(`System data synchronized.`, "data");
            } else {
                const res = await fetch(API_URL + "?action=get_all");
                const json = await res.json();
                if (json.success) {
                    const data = json.data;
                    tournaments = Array.isArray(data.tournaments) ? data.tournaments : Object.values(data.tournaments || {});
                    bracketData = data.bracket || [];
                    heroContent = data.hero || {};
                    serverStats = data.server_stats || {};
                    rules = data.rules || [];
                    shopItems = data.shop || [];
                    staff = data.staff || [];
                    logConsole(`Server data synced successfully.`, "data");
                }
            }
            renderAll();
        } catch (e) {
            logConsole("Connection Error: Sync suspended.", "error");
        }
    }

    function renderAll() {
        renderTournaments();
        renderBracketAdmin();
        updateDashboard();
        renderScoreboard();
        renderUsers();
        renderRules();
        renderShopAdmin();
        renderStaff();
    }

    function updateDashboard() {
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
        set('dash-tour-pending', tournaments.filter(t => t.status === 'pending').length);
        set('dash-tour-accepted', tournaments.filter(t => t.status === 'accepted').length);
    }

    // --- SCOREBOARD ---
    function renderScoreboard() {
        const body = document.getElementById('scoreboard-body');
        if (!body) return;
        const players = [
            { name: "Dilon", kills: 1450, deaths: 230, money: "$1,200,000" },
            { name: "Kurd_Warrior", kills: 980, deaths: 412, money: "$850,000" },
            { name: "RedM_King", kills: 870, deaths: 500, money: "$540,000" },
            { name: "Zagros_Wolf", kills: 630, deaths: 512, money: "$320,000" },
            { name: "Erbil_Boss", kills: 420, deaths: 420, money: "$210,000" }
        ];
        body.innerHTML = players.map((p, i) => `
            <tr style="border-bottom:1px solid rgba(255,255,255,0.03); hover:background:rgba(255,255,255,0.01);">
                <td style="padding:15px; font-weight:800; color:#f93838;">#${i + 1}</td>
                <td style="padding:15px;">${p.name}</td>
                <td style="padding:15px;">${p.kills}</td>
                <td style="padding:15px;">${p.deaths}</td>
                <td style="padding:15px;">${(p.kills/p.deaths).toFixed(2)}</td>
                <td style="padding:15px; color:#2ecc71;">${p.money}</td>
            </tr>
        `).join('');
    }

    // --- USERS ---
    function renderUsers() {
        const grid = document.getElementById('users-list-grid');
        if (!grid) return;
        const users = [
            { id: 1, name: "Dilon", role: "Admin", status: "Online" },
            { id: 2, name: "Hama", role: "User", status: "Online" },
            { id: 3, name: "Karwan", role: "User", status: "Offline" },
            { id: 4, name: "Sana", role: "Moderator", status: "Online" }
        ];
        grid.innerHTML = users.map(u => `
            <div class="admin-card" style="padding:15px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:40px; height:40px; background:rgba(249,56,56,0.1); border-radius:50%; display:flex; align-items:center; justify-content:center; color:#f93838;">
                            <i class="fas fa-user"></i>
                        </div>
                        <div>
                            <h4 style="margin:0; font-size:16px;">${u.name}</h4>
                            <span style="font-size:10px; color:var(--text-3);">${u.role.toUpperCase()}</span>
                        </div>
                    </div>
                    <div style="width:8px; height:8px; background:${u.status === 'Online' ? '#2ecc71' : '#666'}; border-radius:50%;"></div>
                </div>
                <div style="display:flex; gap:5px; margin-top:15px;">
                    <button class="btn-danger" style="flex:1;">KICK</button>
                    <button class="btn-danger" style="flex:1; background:rgba(249,56,56,0.1);">BAN</button>
                </div>
            </div>
        `).join('');
    }

    // --- TOURNAMENTS ---
    function renderTournaments() {
        if (!tourList) return;
        tourList.innerHTML = '';
        if (tournaments.length === 0) {
            tourList.innerHTML = `<div style="text-align:center; padding:50px; opacity:0.3;">NO REGISTRATIONS FOUND.</div>`;
            return;
        }

        tournaments.forEach(t => {
            const el = document.createElement('div');
            el.className = 'admin-list-item';
            el.style.cssText = "background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); padding:15px; border-radius:10px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;";
            const color = t.status === 'accepted' ? '#2ecc71' : (t.status === 'rejected' ? '#e74c3c' : '#f1c40f');
            el.style.borderLeft = `4px solid ${color}`;

            el.innerHTML = `
                <div>
                    <h4 style="margin:0; font-family:'Teko'; font-size:20px;">${t.clan_name} <span style="font-size:10px; opacity:0.5;">(${t.status.toUpperCase()})</span></h4>
                    <p style="margin:5px 0 0 0; font-size:12px; opacity:0.6;">LEADER: ${t.owner_name} | MEMBERS: ${Array.isArray(t.members) ? t.members.length : 0}</p>
                </div>
                <div style="display:flex; gap:5px;">
                    <button onclick="action('${t.id}', 'accepted')" style="background:#2ecc71; border:none; color:#fff; padding:5px 10px; border-radius:4px; cursor:pointer;">ACCEPT</button>
                    <button onclick="action('${t.id}', 'rejected')" style="background:#e74c3c; border:none; color:#fff; padding:5px 10px; border-radius:4px; cursor:pointer;">REJECT</button>
                    <button onclick="action('${t.id}', 'deleted')" style="background:rgba(255,255,255,0.1); border:none; color:#fff; padding:5px 10px; border-radius:4px; cursor:pointer;">DEL</button>
                </div>
            `;
            tourList.appendChild(el);
        });
    }

    window.action = async (id, status) => {
        logConsole(`Processing ${status} for ${id}...`, "system");
        if (IS_LOCAL) {
            const idx = tournaments.findIndex(t => String(t.id) === String(id));
            if (idx !== -1) {
                if (status === 'deleted') tournaments.splice(idx, 1);
                else tournaments[idx].status = status;
                localStorage.setItem('kurd_tournaments', JSON.stringify(tournaments));
                logConsole("Local data updated.", "data");
                renderAll();
            }
        } else {
            const json = await apiPost('tournament_action', { id, status });
            if (json.success) loadAllData();
        }
    }

    // --- BRACKET GENERATION ---
    const btnShuffle = document.getElementById('btn-shuffle-teams');
    const btnReset = document.getElementById('btn-reset-bracket');

    if (btnShuffle) {
        btnShuffle.onclick = () => {
            const accepted = tournaments.filter(t => t.status === 'accepted');
            if (accepted.length < 2) return alert("AT LEAST 2 ACCEPTED TEAMS REQUIRED.");

            logConsole(`Generating bracket for ${accepted.length} teams...`, "system");

            // Randomize
            const shuffled = [...accepted].sort(() => Math.random() - 0.5);
            const entries = [];
            for (let i = 0; i < 16; i++) {
                entries.push(shuffled[i] || { id: `bye-${i}`, clan_name: '--- BYE ---', isBye: true });
            }

            const r1 = [];
            for (let i = 0; i < 16; i += 2) {
                const t1 = entries[i], t2 = entries[i + 1];
                let winner = null;
                if (!t1.isBye && t2.isBye) winner = t1;
                else if (t1.isBye && !t2.isBye) winner = t2;
                r1.push({ matchId: `r1m${i / 2}`, team1: t1, team2: t2, winner });
            }

            const mkRound = (count, rIdx) => Array.from({ length: count }, (_, i) => ({ matchId: `r${rIdx}m${i}`, team1: null, team2: null, winner: null }));

            bracketData = [
                { name: 'ROUND 16', matches: r1 },
                { name: 'QUARTER-FINAL', matches: mkRound(4, 2) },
                { name: 'SEMI-FINAL', matches: mkRound(2, 3) },
                { name: 'GRAND FINAL', matches: mkRound(1, 4) }
            ];

            // Auto-advance
            r1.forEach((m, idx) => { if (m.winner) advance(0, idx, m.winner); });

            saveBracket();
            renderBracketAdmin();
            logConsole("BRACKET GENERATED SUCCESSFULLY.", "data");
        };
    }

    if (btnReset) {
        btnReset.onclick = () => { if (confirm("Wipe all bracket data?")) { bracketData = []; saveBracket(); renderBracketAdmin(); } };
    }

    function advance(rIdx, mIdx, winner) {
        if (rIdx + 1 >= bracketData.length) return;
        const nextMatch = bracketData[rIdx + 1].matches[Math.floor(mIdx / 2)];
        if (mIdx % 2 === 0) nextMatch.team1 = winner; else nextMatch.team2 = winner;
    }

    function renderBracketAdmin() {
        if (!bracketList) return;
        bracketList.innerHTML = '';
        if (bracketData.length === 0) {
            bracketList.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:50px; opacity:0.3;">NO ACTIVE BRACKET. CLICK SHUFFLE.</div>`;
            return;
        }

        bracketData.forEach((round, rIdx) => {
            const rd = document.createElement('div');
            rd.style.cssText = "background:rgba(255,255,255,0.01); border:1px solid rgba(255,255,255,0.03); padding:15px; border-radius:10px;";
            rd.innerHTML = `<h4 style="color:#f93838; margin:0 0 10px 0; border-bottom:1px solid #333;">${round.name}</h4>`;

            round.matches.forEach((m, mIdx) => {
                const mc = document.createElement('div');
                mc.style.cssText = "background:rgba(0,0,0,0.3); padding:8px; border-radius:6px; margin-bottom:8px; font-size:11px;";

                const slot = (t, num) => {
                    const isW = m.winner && t && m.winner.id === t.id;
                    return `
                        <div style="display:flex; justify-content:space-between; padding:3px; background:${isW ? 'rgba(46,204,113,0.1)' : 'transparent'}">
                            <span style="color:${isW ? '#2ecc71' : (t && t.isBye ? '#444' : '#ccc')}">${t ? t.clan_name : 'WAITING...'}</span>
                            ${t && !m.winner && !t.isBye ? `<button onclick="setW(${rIdx}, ${mIdx}, ${num})" style="font-size:9px; background:#2ecc71; border:none; color:#fff; padding:2px 5px; cursor:pointer;">WIN</button>` : ''}
                        </div>
                    `;
                };
                mc.innerHTML = slot(m.team1, 1) + slot(m.team2, 2);
                rd.appendChild(mc);
            });
            bracketList.appendChild(rd);
        });

        // Add Champion Card
        const finalRound = bracketData[bracketData.length - 1];
        const champion = finalRound && finalRound.matches[0] ? finalRound.matches[0].winner : null;

        if (champion) {
            const rd = document.createElement('div');
            rd.style.cssText = "background:rgba(255,215,0,0.05); border:1px solid rgba(255,215,0,0.3); padding:15px; border-radius:10px; box-shadow: 0 0 20px rgba(255,215,0,0.1);";
            rd.innerHTML = `
                <h4 style="color:#ffd700; margin:0 0 10px 0; border-bottom:1px solid rgba(255,215,0,0.2);"><i class="fas fa-crown"></i> TOURNAMENT CHAMPION</h4>
                <div style="background:rgba(0,0,0,0.5); padding:20px; border-radius:6px; text-align:center; font-size:16px; font-family:'Teko'; font-weight:700; color:#ffd700; letter-spacing:2px;">
                    <i class="fas fa-trophy" style="font-size:30px; display:block; margin-bottom:10px;"></i>
                    ${champion.clan_name}
                </div>
            `;
            bracketList.appendChild(rd);
        }
    }

    window.setW = (rIdx, mIdx, num) => {
        const m = bracketData[rIdx].matches[mIdx];
        const w = num === 1 ? m.team1 : m.team2;
        if (!w) return;
        m.winner = w;
        advance(rIdx, mIdx, w);
        saveBracket();
        renderBracketAdmin();
        logConsole(`Match Winner: ${w.clan_name}`, "data");
    };

    function saveBracket() {
        if (IS_LOCAL) localStorage.setItem('kurd_bracket', JSON.stringify(bracketData));
        else apiPost('update_bracket', { bracket: bracketData });
    }

    // --- MOCKS ---
    if (IS_LOCAL && tournaments.length === 0) {
        tournaments = ["KURD KNIGHTS", "ERBIL EAGLES", "SULEMANI KINGS", "DUHOK WOLVES", "ROJHALAT RIDERS", "ZAGROS LIONS", "SHARY KHANDA", "REDM ELITE", "MOUNTAIN CLAN", "DESERT RAVENS", "WILD WEST", "VOLT RP", "OMEGA", "DELTA", "GHOSTS", "NOMADS"].map((n, i) => ({
            id: i + 1, clan_name: n, owner_name: "Leader " + (i + 1), status: 'accepted', members: ["P1", "P2", "P3"]
        }));
        localStorage.setItem('kurd_tournaments', JSON.stringify(tournaments));
        renderTournaments();
    }

    // --- MOBILE SIDEBAR TOGGLE ---
    const mobileToggle = document.getElementById('mobile-toggle');
    const sidebar = document.getElementById('admin-sidebar');
    
    if (mobileToggle && sidebar) {
        mobileToggle.onclick = () => {
            sidebar.classList.toggle('active');
        };
        
        // Close sidebar when clicking a tab on mobile
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (window.innerWidth <= 1024) {
                    sidebar.classList.remove('active');
                }
            });
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024 && 
                sidebar.classList.contains('active') && 
                !sidebar.contains(e.target) && 
                !mobileToggle.contains(e.target)) {
                sidebar.classList.remove('active');
            }
        });
    }
});
