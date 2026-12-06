// Dashboard page logic
(function () {
    renderNav('dashboard');
    if (!requireAuth()) return;

    const userNameEl = document.getElementById('userName');
    const errorBanner = document.getElementById('dashboardError');
    const errorMsgEl = document.getElementById('dashboardErrorMsg');
    const retryBtn = document.getElementById('dashboardRetryBtn');

    let checkInBound = false;
    let countdownInterval = null;

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function setStatText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    function setLoadingState() {
        const cachedUser = api.getUser();
        if (userNameEl && cachedUser) {
            userNameEl.textContent = cachedUser.displayName || cachedUser.username || '';
        }
        if (errorBanner) errorBanner.classList.add('hidden');
        const battlesEl = document.getElementById('recentBattlesList');
        if (battlesEl) {
            battlesEl.innerHTML = '<div class="cc-state-box">Loading recent battles...</div>';
        }
    }

    async function loadDashboard() {
        setLoadingState();

        const eventsPromise = fetchAndEnhanceEvents();

        try {
            const dash = await api.getDashboard();

            if (userNameEl) {
                userNameEl.textContent = dash.displayName || dash.username || '';
            }

            const cachedUser = api.getUser();
            if (cachedUser && (dash.displayName || dash.username)) {
                localStorage.setItem('cc_user', JSON.stringify({
                    ...cachedUser,
                    username: dash.username || cachedUser.username,
                    displayName: dash.displayName || cachedUser.displayName
                }));
            }

            const rankText = `#${(dash.userRank ?? 1).toLocaleString()}`;
            setStatText('totalCoins', (dash.totalCoins ?? 0).toLocaleString());
            setStatText('userRank', rankText);
            setStatText('totalXp', (dash.totalXp ?? 0).toLocaleString());
            setStatText('playerLevel', (dash.level ?? 1).toLocaleString());

            setStatText('leaderboardRank', rankText);
            if (dash.totalUsers != null) {
                setStatText('leaderboardTotalUsers', `of ${dash.totalUsers.toLocaleString()} players`);
            }

            renderProgression(dash);
            renderRecentBattles((dash.recentBattles || []).slice(0, 3));
            renderMissions(dash);
            initCheckIn(dash.checkInTimer);
        } catch (err) {
            console.error('Dashboard Error:', err);
            if (errorBanner && errorMsgEl) {
                errorMsgEl.textContent = err?.message || 'Unable to load dashboard data.';
                errorBanner.classList.remove('hidden');
            }
            const battlesEl = document.getElementById('recentBattlesList');
            if (battlesEl) {
                battlesEl.innerHTML = '<div class="cc-state-box">Could not load recent battles.</div>';
            }
            const statusText = document.getElementById('checkInStatus');
            if (statusText) statusText.textContent = 'Unavailable right now.';
        }

        await eventsPromise;
    }

    function renderProgression(dash) {
        const level = dash.level || 1;
        const currentXp = dash.currentLevelXp || 0;
        const nextXp = dash.nextLevelXp || 250;
        const percent = Math.min(100, Math.max(0, dash.xpProgressPercent || 0));

        setStatText('levelBadgeNum', level);
        setStatText('currentLevelXp', `${currentXp} XP`);
        setStatText('nextLevelXp', `${nextXp} XP`);

        const needed = Math.max(0, nextXp - currentXp);
        setStatText('xpNeededTag', `(${needed} XP to Level ${level + 1})`);

        const fillEl = document.getElementById('progressionBarFill');
        if (fillEl) fillEl.style.width = `${percent}%`;
    }

    function renderRecentBattles(battles) {
        const container = document.getElementById('recentBattlesList');
        if (!container) return;

        if (!battles || battles.length === 0) {
            container.innerHTML = `
                <div class="cc-state-box">
                    <span>No battles fought yet.</span>
                    <a href="battle.html" class="btn btn-primary btn-sm">Start First Battle</a>
                </div>
            `;
            return;
        }

        container.innerHTML = battles.slice(0, 3).map(b => {
            const isWin = b.result === 'WON';
            const isDraw = b.result === 'DRAW';
            const isCancel = b.result === 'CANCELLED';

            const badgeClass = isWin
                ? 'cc-res-won'
                : (isDraw ? 'cc-res-draw' : (isCancel ? 'cc-res-cancel' : 'cc-res-lost'));
            const resultLabel = isWin
                ? 'VICTORY'
                : (isDraw ? 'DRAW' : (isCancel ? 'CANCELLED' : (b.result === 'IN_PROGRESS' ? 'LIVE' : 'DEFEAT')));

            const dateStr = b.date ? new Date(b.date).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            }) : 'Recently';

            const modeBadge = b.mode ? b.mode.toUpperCase() : '1V1';
            const opponent = escapeHtml(b.opponentName || 'Opponent');

            return `
                <div class="cc-battle-item">
                    <div class="cc-battle-left">
                        <span class="cc-battle-mode">${escapeHtml(modeBadge)}</span>
                        <div class="cc-battle-meta">
                            <div class="cc-battle-opp">vs. ${opponent}</div>
                            <div class="cc-battle-date">${dateStr}</div>
                        </div>
                    </div>
                    <span class="cc-battle-badge ${badgeClass}">${resultLabel}</span>
                </div>
            `;
        }).join('');
    }

    function renderMissions(dash) {
        const isCheckedIn = dash.checkInTimer !== 'READY';
        updateMissionItem('mFillCheckIn', 'mTextCheckIn', 'mBadgeCheckIn', isCheckedIn ? 1 : 0, 1, isCheckedIn ? 'Done' : 'Ready', isCheckedIn);

        const battles = dash.totalBattles || 0;
        updateMissionItem('mFillBattle', 'mTextBattle', 'mBadgeBattle', Math.min(battles, 1), 1, battles >= 1 ? 'Done' : 'Pending', battles >= 1);

        const solved = dash.problemsSolved || 0;
        updateMissionItem('mFillProblem', 'mTextProblem', 'mBadgeProblem', Math.min(solved, 1), 1, solved >= 1 ? 'Done' : 'Pending', solved >= 1);

        const friends = dash.friendsCount || 0;
        updateMissionItem('mFillSquad', 'mTextSquad', 'mBadgeSquad', Math.min(friends, 1), 1, friends >= 1 ? 'Done' : 'Pending', friends >= 1);
    }

    function updateMissionItem(fillId, textId, badgeId, current, target, label, isComplete) {
        const fill = document.getElementById(fillId);
        const text = document.getElementById(textId);
        const badge = document.getElementById(badgeId);

        const pct = Math.min(100, Math.round((current / target) * 100));
        if (fill) fill.style.width = `${pct}%`;
        if (text) text.textContent = `${current}/${target}`;
        if (badge) {
            badge.textContent = label;
            badge.classList.toggle('mission-badge-complete', isComplete);
        }
    }

    async function fetchAndEnhanceEvents() {
        const titleEl = document.getElementById('weeklyEventsTitle');
        const descEl = document.getElementById('weeklyEventsDesc');
        const extraEl = document.getElementById('weeklyEventsExtra');

        try {
            const events = await api.request('/events');
            if (!events || events.length === 0) {
                if (descEl) descEl.textContent = 'No upcoming events scheduled.';
                return;
            }

            const activeEvent = events.find(e => e.phase && e.phase.includes('LIVE')) || events[0];
            if (!activeEvent) return;

            if (titleEl && activeEvent.title) {
                titleEl.textContent = `🔥 ${activeEvent.title}`;
            }

            let statusText = 'Upcoming';
            if (activeEvent.phase === 'BIDDING_LIVE') statusText = 'Live Bidding';
            else if (activeEvent.phase === 'CONTEST_LIVE') statusText = 'Contest Live';

            if (descEl) {
                descEl.textContent = `${statusText} • Entry: ${activeEvent.entryFee || 20} 🪙 • Slots: ${activeEvent.maxParticipants || 10}`;
            }

            if (extraEl) {
                extraEl.innerHTML = activeEvent.userRegistered
                    ? '<span class="cc-arena-tag cc-tag-orange">Registered</span>'
                    : '<span class="cc-arena-tag cc-tag-neutral">Open</span>';
            }
        } catch (e) {
            console.warn('Could not load events:', e);
            if (descEl) descEl.textContent = 'View weekly championships & bidding.';
        }
    }

    function initCheckIn(timerStr) {
        const claimBtn = document.getElementById('claimBtn');
        const timerContainer = document.getElementById('checkInTimer');
        const timerSpan = timerContainer ? timerContainer.querySelector('span') : null;
        const statusText = document.getElementById('checkInStatus');
        if (!claimBtn || !timerContainer || !statusText) return;

        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }

        if (timerStr === 'READY') {
            claimBtn.classList.remove('btn-disabled');
            claimBtn.disabled = false;
            timerContainer.classList.add('hidden');
            statusText.textContent = 'Claim your 30 coins daily reward.';
        } else {
            claimBtn.classList.add('btn-disabled');
            claimBtn.disabled = true;
            timerContainer.classList.remove('hidden');
            statusText.textContent = 'Reward claimed. Come back later!';
            if (timerSpan) {
                startCountdown(timerStr, timerSpan, () => initCheckIn('READY'));
            }
        }

        if (!checkInBound) {
            checkInBound = true;
            claimBtn.addEventListener('click', async () => {
                try {
                    claimBtn.classList.add('btn-disabled');
                    claimBtn.disabled = true;

                    await api.checkIn();

                    const coinsEl = document.getElementById('totalCoins');
                    const currentCoins = parseInt((coinsEl?.textContent || '0').replace(/,/g, ''), 10) || 0;
                    if (coinsEl) coinsEl.textContent = (currentCoins + 30).toLocaleString();

                    updateMissionItem('mFillCheckIn', 'mTextCheckIn', 'mBadgeCheckIn', 1, 1, 'Done', true);
                    initCheckIn('12:00:00');
                } catch (err) {
                    alert(err.message);
                    claimBtn.classList.remove('btn-disabled');
                    claimBtn.disabled = false;
                }
            });
        }
    }

    function startCountdown(durationStr, display, onComplete) {
        const parts = durationStr.split(':');
        let seconds = (parseInt(parts[0], 10) || 0) * 3600 +
                      (parseInt(parts[1], 10) || 0) * 60 +
                      (parseInt(parts[2], 10) || 0);

        display.textContent = durationStr;
        countdownInterval = setInterval(() => {
            seconds--;
            if (seconds <= 0) {
                clearInterval(countdownInterval);
                countdownInterval = null;
                if (onComplete) onComplete();
                return;
            }
            const h = Math.floor(seconds / 3600);
            const m = Math.floor((seconds % 3600) / 60);
            const s = seconds % 60;
            display.textContent = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        }, 1000);
    }

    if (retryBtn) {
        retryBtn.addEventListener('click', loadDashboard);
    }

    loadDashboard();
})();
