const API_BASE = '/api';
let stagedAchievements = [];

async function apiCall(endpoint, options = {}) {
    try {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            headers: { 'Content-Type': 'application/json' },
            ...options,
            body: options.body ? JSON.stringify(options.body) : undefined
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    } catch (err) {
        console.error(`API ${endpoint} error:`, err);
        throw err;
    }
}

function updateStagedUI() {
    const container = document.getElementById('pendingAchievements');
    if (!container) return;
    if (stagedAchievements.length === 0) {
        container.innerHTML = '📭 No achievements staged — add some nested achievements';
        return;
    }
    container.innerHTML = `🏅 Staged (${stagedAchievements.length}): ` +
        stagedAchievements.map(a => `${a.name} (${a.points} XP)`).join(' • ');
}

async function loadUsersAndPopulateSelects() {
    try {
        const data = await apiCall('/users');
        const users = data.users || [];

        const userListDiv = document.getElementById('userList');
        if (userListDiv) {
            if (users.length === 0) {
                userListDiv.innerHTML = '<div style="color:#94a3b8;">👾 No users yet. Create one!</div>';
            } else {
                userListDiv.innerHTML = users.map(u => `
                    <div class="list-item flex-between">
                        <span><strong>${escapeHtml(u.username)}</strong> (${escapeHtml(u.email)})</span>
                        <span style="font-size:11px;">ID:${u.id}</span>
                    </div>
                `).join('');
            }
        }

        const sessionSelect = document.getElementById('sessionUserSelect');
        const statsSelect = document.getElementById('statsUserSelect');

        if (sessionSelect) {
            sessionSelect.innerHTML = '<option value="">-- Select user --</option>' +
                users.map(u => `<option value="${u.id}">${escapeHtml(u.username)} (ID:${u.id})</option>`).join('');
        }

        if (statsSelect) {
            statsSelect.innerHTML = '<option value="">-- Choose user from MySQL --</option>' +
                users.map(u => `<option value="${u.id}">${escapeHtml(u.username)} (ID:${u.id})</option>`).join('');
        }

        return users;
    } catch (err) {
        console.error('Load users error:', err);
        const userListDiv = document.getElementById('userList');
        if (userListDiv) {
            userListDiv.innerHTML = `<div class="error-msg">Failed to load users: ${err.message}</div>`;
        }
        return [];
    }
}

async function refreshGlobalStats() {
    try {
        const [totalUsersRes, sessionsCountRes, mongoSummary] = await Promise.all([
            apiCall('/users/count').catch(() => ({ count: 0 })),
            apiCall('/sessions/active-count').catch(() => ({ count: 0 })),
            apiCall('/stats/summary').catch(() => ({ totalAchievements: 0, avgKdRatio: 0 }))
        ]);

        const totalUsersElem = document.getElementById('totalUsers');
        const activeSessionsElem = document.getElementById('activeSessions');
        const totalAchievementsElem = document.getElementById('totalAchievements');
        const avgKdElem = document.getElementById('avgKd');

        if (totalUsersElem) totalUsersElem.innerText = totalUsersRes.count ?? 0;
        if (activeSessionsElem) activeSessionsElem.innerText = sessionsCountRes.count ?? 0;
        if (totalAchievementsElem) totalAchievementsElem.innerText = mongoSummary.totalAchievements ?? 0;
        if (avgKdElem) avgKdElem.innerText = mongoSummary.avgKdRatio ? mongoSummary.avgKdRatio.toFixed(2) : '0';
    } catch (e) {
        console.warn('Global stats error:', e);
    }
}

async function createUser() {
    const username = document.getElementById('regUsername')?.value.trim();
    const email = document.getElementById('regEmail')?.value.trim();

    if (!username || !email) {
        showTemporaryMessage('userStatus', 'Username and email required', true);
        return;
    }

    try {
        await apiCall('/users', { method: 'POST', body: { username, email } });
        showTemporaryMessage('userStatus', `✅ User "${username}" created successfully!`, false);
        if (document.getElementById('regUsername')) document.getElementById('regUsername').value = '';
        if (document.getElementById('regEmail')) document.getElementById('regEmail').value = '';
        await loadUsersAndPopulateSelects();
        await refreshGlobalStats();
    } catch (err) {
        showTemporaryMessage('userStatus', err.message, true);
    }
}

async function startSession() {
    const userId = document.getElementById('sessionUserSelect')?.value;
    const title = document.getElementById('sessionTitle')?.value.trim();

    if (!userId || !title) {
        showTemporaryMessage('sessionStatus', 'Select user and provide session title', true);
        return;
    }

    try {
        const res = await apiCall('/sessions', { method: 'POST', body: { userId: parseInt(userId), title } });
        showTemporaryMessage('sessionStatus', `🎮 Session started: ${title} (ID:${res.sessionId})`, false);
        if (document.getElementById('sessionTitle')) document.getElementById('sessionTitle').value = '';
        await refreshGlobalStats();
    } catch (err) {
        showTemporaryMessage('sessionStatus', err.message, true);
    }
}

async function pushStatsToMongo() {
    const userId = document.getElementById('statsUserSelect')?.value;

    if (!userId) {
        showTemporaryMessage('mongoStatus', 'Please select a user', true);
        return;
    }

    const kills = parseInt(document.getElementById('kills')?.value, 10) || 0;
    const deaths = parseInt(document.getElementById('deaths')?.value, 10) || 0;
    const achievementsToPush = [...stagedAchievements];

    if (achievementsToPush.length === 0 && kills === 0 && deaths === 0) {
        showTemporaryMessage('mongoStatus', 'Add kills/deaths or at least one achievement', true);
        return;
    }

    try {
        const res = await apiCall('/stats/update', {
            method: 'POST',
            body: { userId: parseInt(userId), kills, deaths, achievements: achievementsToPush }
        });

        showTemporaryMessage('mongoStatus', `✅ Stats updated! New K/D ratio: ${res.newKD} | added ${res.achievementsAdded} achievements`, false);

        stagedAchievements = [];
        updateStagedUI();
        if (document.getElementById('kills')) document.getElementById('kills').value = '0';
        if (document.getElementById('deaths')) document.getElementById('deaths').value = '0';
        await fetchStatsForSelectedUser();
        await refreshGlobalStats();
    } catch (err) {
        showTemporaryMessage('mongoStatus', err.message, true);
    }
}

async function fetchStatsForSelectedUser() {
    const userId = document.getElementById('statsUserSelect')?.value;

    if (!userId) {
        const statsDisplay = document.getElementById('statsDisplay');
        if (statsDisplay) statsDisplay.innerHTML = '<div style="color:#6c7a9a;">👈 Select a user to view MongoDB stats</div>';
        return;
    }

    try {
        const stats = await apiCall(`/stats/${userId}`);
        if (!stats || !stats.stats) {
            const statsDisplay = document.getElementById('statsDisplay');
            if (statsDisplay) statsDisplay.innerHTML = '<div>📭 No game stats yet. Push some stats!</div>';
            return;
        }

        const s = stats.stats;
        const achievementsArray = s.achievements || [];
        const kd = (s.deaths && s.deaths > 0) ? (s.kills / s.deaths).toFixed(2) : s.kills > 0 ? s.kills.toFixed(2) : '0';

        const html = `
            <div class="list-item">
                <div><strong>⚔️ Kills:</strong> ${s.kills || 0} &nbsp;| <strong>💀 Deaths:</strong> ${s.deaths || 0} &nbsp;| <strong>📊 K/D:</strong> ${kd}</div>
                <div style="margin-top: 10px;"><strong>🏅 Nested Achievements (${achievementsArray.length})</strong></div>
                <div>${achievementsArray.map(ach => `<span class="achievement-badge">🏆 ${ach.name} +${ach.points}XP</span>`).join('') || '✨ No achievements unlocked yet'}</div>
                <div class="sub" style="margin-top:6px;">🕒 Last updated: ${new Date(s.updatedAt).toLocaleString()}</div>
            </div>
        `;
        const statsDisplay = document.getElementById('statsDisplay');
        if (statsDisplay) statsDisplay.innerHTML = html;
    } catch (err) {
        const statsDisplay = document.getElementById('statsDisplay');
        if (statsDisplay) statsDisplay.innerHTML = `<div class="error-msg">Error: ${err.message}</div>`;
    }
}

function showTemporaryMessage(elementId, msg, isError) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerText = msg;
    el.className = `status-msg ${isError ? 'error-msg' : ''}`;
    setTimeout(() => {
        if (el.innerText === msg) el.innerText = '';
    }, 3000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    const createUserBtn = document.getElementById('createUserBtn');
    const startSessionBtn = document.getElementById('startSessionBtn');
    const updateStatsBtn = document.getElementById('updateStatsBtn');
    const refreshUsersBtn = document.getElementById('refreshUsersBtn');
    const refreshStatsBtn = document.getElementById('refreshStatsBtn');
    const statsUserSelect = document.getElementById('statsUserSelect');
    const addAchievementBtn = document.getElementById('addAchievementBtn');

    if (createUserBtn) createUserBtn.addEventListener('click', createUser);
    if (startSessionBtn) startSessionBtn.addEventListener('click', startSession);
    if (updateStatsBtn) updateStatsBtn.addEventListener('click', pushStatsToMongo);
    if (refreshUsersBtn) refreshUsersBtn.addEventListener('click', loadUsersAndPopulateSelects);
    if (refreshStatsBtn) refreshStatsBtn.addEventListener('click', fetchStatsForSelectedUser);
    if (statsUserSelect) statsUserSelect.addEventListener('change', fetchStatsForSelectedUser);
    if (addAchievementBtn) {
        addAchievementBtn.addEventListener('click', () => {
            const name = document.getElementById('achievementName')?.value.trim();
            const points = parseInt(document.getElementById('achievementPoints')?.value, 10);

            if (!name) {
                showTemporaryMessage('mongoStatus', 'Achievement name required', true);
                return;
            }

            stagedAchievements.push({ name, points: isNaN(points) ? 50 : points });
            if (document.getElementById('achievementName')) document.getElementById('achievementName').value = '';
            if (document.getElementById('achievementPoints')) document.getElementById('achievementPoints').value = '100';
            updateStagedUI();
            showTemporaryMessage('mongoStatus', `✔️ Achievement "${name}" staged`, false);
        });
    }

    // Initialize
    loadUsersAndPopulateSelects();
    refreshGlobalStats();
    updateStagedUI();
});