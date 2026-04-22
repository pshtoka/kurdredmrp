document.addEventListener('DOMContentLoaded', () => {
    // --- MOBILE MENU TOGGLE (Prioritized) ---
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinksContainer = document.getElementById('nav-links');
    const tabLinks = document.querySelectorAll('.nav-link[data-tab]');

    if (mobileToggle && navLinksContainer) {
        mobileToggle.addEventListener('click', (e) => {
            console.log("Mobile toggle clicked");
            e.preventDefault();
            e.stopPropagation();
            navLinksContainer.classList.toggle('active');
            const isActive = navLinksContainer.classList.contains('active');
            mobileToggle.innerHTML = isActive ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
        });

        // Close on link click
        tabLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    navLinksContainer.classList.remove('active');
                    mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
                }
            });
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (navLinksContainer.classList.contains('active') && !navLinksContainer.contains(e.target) && !mobileToggle.contains(e.target)) {
                navLinksContainer.classList.remove('active');
                mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
            }
        });
    }

    let activeTab = 'register';

    // Selectors
    const tournamentForm = document.getElementById('tournament-form');
    const formMsg = document.getElementById('form-msg');
    const mainTeamsGrid = document.getElementById('main-teams-grid');
    const tabContents = document.querySelectorAll('.tab-content');
    const startRegisterBtn = document.querySelector('.btn-primary-tourney');

    const API_URL = 'api.php';
    const IS_LOCAL = window.location.protocol === 'file:';

    // ... (rest of the functions)
    async function loadTournamentData() {
        if (!mainTeamsGrid) return;
        try {
            if (IS_LOCAL) throw new Error('file:// mode');
            const res = await fetch(`${API_URL}?action=get_all`);
            const json = await res.json();
            if (json.success && json.data.tournaments) {
                const accepted = json.data.tournaments.filter(t => t.status === 'accepted');
                renderActiveTeams(accepted);
            }
        } catch (e) {
            const localData = JSON.parse(localStorage.getItem('kurd_tournaments')) || [];
            renderActiveTeams(localData.filter(t => t.status === 'accepted'));
        }
    }

    function renderActiveTeams(teams) {
        if (!mainTeamsGrid) return;
        if (!teams || teams.length === 0) {
            mainTeamsGrid.innerHTML = `<div style="grid-column:1/-1; text-align:center; opacity:0.3; padding:50px;">NO CLANS QUALIFIED YET.</div>`;
            return;
        }
        mainTeamsGrid.innerHTML = '';
        teams.forEach(team => {
            const card = document.createElement('div');
            card.className = 'team-card-tourney bounce-in';
            card.innerHTML = `
                <div class="team-logo-wrap"><i class="fas fa-shield-halved"></i></div>
                <h3 class="team-title">${team.clan_name}</h3>
                <div class="team-leader">LEADER: ${team.owner_name}</div>
                <div class="roster-list">
                    ${(team.members || []).map(m => `<div class="roster-item"><i class="fas fa-check-circle"></i> ${m}</div>`).join('')}
                    <div class="roster-item" style="color:#f93838; font-weight:700;"><i class="fas fa-plus-circle"></i> ${team.reserve} (RESERVE)</div>
                </div>
            `;
            mainTeamsGrid.appendChild(card);
        });
    }

    if (tournamentForm) {
        tournamentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('submit-btn');
            const formData = {
                clan_name: document.getElementById('clan_name').value,
                owner_name: document.getElementById('owner_name').value,
                reserve: document.getElementById('reserve_name').value,
                members: [
                    document.getElementById('member_1').value,
                    document.getElementById('member_2').value,
                    document.getElementById('member_3').value
                ]
            };

            submitBtn.disabled = true;
            try {
                if (IS_LOCAL) {
                    const local = JSON.parse(localStorage.getItem('kurd_tournaments')) || [];
                    local.push({ ...formData, id: Date.now(), status: 'pending', date: new Date().toISOString() });
                    localStorage.setItem('kurd_tournaments', JSON.stringify(local));
                    formMsg.textContent = 'REGISTRATION SAVED (LOCAL MODE)';
                } else {
                    const res = await fetch(`${API_URL}?action=tournament_register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(formData)
                    });
                    const json = await res.json();
                    if (json.success) formMsg.textContent = 'REGISTRATION SUCCESSFUL!';
                }
                tournamentForm.reset();
                formMsg.className = 'notification success';
            } catch (err) {
                formMsg.textContent = 'ERROR SUBMITTING REGISTRATION.';
                formMsg.className = 'notification error';
            }
            formMsg.style.display = 'block';
            submitBtn.disabled = false;
        });
    }

    function showTab(tabId) {
        activeTab = tabId;
        tabContents.forEach(c => c.style.display = c.id === tabId ? 'block' : 'none');
        tabLinks.forEach(l => l.classList.toggle('active', l.dataset.tab === tabId));
        if (tabId === 'teams') loadTournamentData();
        if (tabId === 'bracket') loadBracketData();
    }

    tabLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showTab(link.dataset.tab);
        });
    });

    if (startRegisterBtn) {
        startRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showTab('register');
        });
    }

    async function loadBracketData() {
        try {
            let data = [];
            if (IS_LOCAL) {
                data = JSON.parse(localStorage.getItem('kurd_bracket')) || [];
            } else {
                const res = await fetch(`${API_URL}?action=get_all`);
                const json = await res.json();
                data = json.data.bracket || [];
            }
            renderBracket(data);
        } catch (e) { console.error(e); }
    }

    function renderBracket(rounds) {
        const bracketDisplay = document.getElementById('bracket-display');
        if (!bracketDisplay) return;

        if (!rounds || rounds.length === 0) {
            bracketDisplay.innerHTML = `<div style="text-align:center; padding:100px 0; opacity:0.3;">BRACKET NOT YET GENERATED</div>`;
            return;
        }

        bracketDisplay.innerHTML = '';
        const wrapper = document.createElement('div');
        wrapper.className = 'bracket-inner';

        rounds.forEach((round, rIdx) => {
            const roundEl = document.createElement('div');
            roundEl.className = `round round-${rIdx + 1}`;

            const matchesContainer = document.createElement('div');
            matchesContainer.className = 'round-matches';

            const renderMatch = (match, isFirst) => {
                const matchEl = document.createElement('div');
                matchEl.className = 'match';
                const t1 = match.team1 || { clan_name: '---', isBye: true };
                const t2 = match.team2 || { clan_name: '---', isBye: true };
                const t1Winner = match.winner && match.team1 && match.winner.id === match.team1.id;
                const t2Winner = match.winner && match.team2 && match.winner.id === match.team2.id;

                let headerHtml = '';
                if (isFirst) {
                    headerHtml = `<div class="round-header"><span>${round.name}</span></div>`;
                }

                matchEl.innerHTML = `
                    ${headerHtml}
                    <div class="match-team ${t1Winner ? 'winner' : (match.winner ? 'loser' : '')}"><span>${t1.clan_name}</span></div>
                    <div class="match-team ${t2Winner ? 'winner' : (match.winner ? 'loser' : '')}"><span>${t2.clan_name}</span></div>
                `;
                return matchEl;
            };

            for (let i = 0; i < round.matches.length; i += 2) {
                const pairEl = document.createElement('div');
                pairEl.className = 'match-pair';

                pairEl.appendChild(renderMatch(round.matches[i], i === 0));

                if (round.matches[i + 1]) {
                    pairEl.appendChild(renderMatch(round.matches[i + 1]));
                } else {
                    pairEl.classList.add('single-match');
                }

                matchesContainer.appendChild(pairEl);
            }

            roundEl.appendChild(matchesContainer);
            wrapper.appendChild(roundEl);
        });

        const finalRound = rounds[rounds.length - 1];
        const champion = finalRound && finalRound.matches[0] ? finalRound.matches[0].winner : null;

        if (champion) {
            const champEl = document.createElement('div');
            champEl.className = `round round-champion`;
            champEl.innerHTML = `
                <div class="round-matches">
                    <div class="match-pair single-match">
                        <div class="match" style="border-color:#ffd700; box-shadow: 0 0 20px rgba(255,215,0,0.2); background: rgba(255,215,0,0.05); transform: scale(1.05);">
                            <div class="round-header"><span style="color:#ffd700; border-bottom: 2px solid #ffd700; text-shadow:0 0 10px rgba(255,215,0,0.5);"><i class="fas fa-crown"></i> CHAMPION</span></div>
                            <div class="match-team winner" style="color:#ffd700; justify-content:center; text-align:center; padding:15px; font-size:16px;">
                                <span><i class="fas fa-trophy" style="margin-right:8px;"></i> ${champion.clan_name}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            wrapper.appendChild(champEl);
        }

        bracketDisplay.appendChild(wrapper);
    }

    setInterval(() => {
        if (activeTab === 'bracket') loadBracketData();
    }, 10000);

    showTab('register');
});
