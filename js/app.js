import { supabase, APP_ID, T } from './supabaseClient.js';
import { signUp, signIn, signOut, getSession, onAuthChange, currentUser, userProfile, updateScrap, updateRecord } from './auth.js';
import { PARTS, PART_TYPES, getPartById, calcRobotStats, STARTER_BUILD, AI_BOTS } from './parts.js';
import { getActiveRobot, saveRobot, createStarterRobot, getInventory, addToInventory, ownsPartCheck, saveBattle, fetchOpponents, fetchUserProfile, fetchTournaments, fetchHallOfFame, fetchBattleHistory } from './db.js';
import { simulateBattle } from './battleEngine.js';
import { RobotRenderer } from './robotRenderer.js';

const app = document.getElementById('app');
let view = 'auth';
let robotData = null;
let inventory = [];
let renderer = null;
let activePartTab = 'head';
let battleResult = null;
let battleLogIndex = 0;
let battleInterval = null;
let currentBattleLog = null;
let opponentForBattle = null;

// ─── Navigation ───
function nav(v) {
  if (renderer) { renderer.dispose(); renderer = null; }
  if (battleInterval) { clearInterval(battleInterval); battleInterval = null; }
  view = v;
  render();
}

function toast(msg, err = false) {
  const t = document.getElementById('toast');
  t.className = `toast ${err ? 'toast-error' : 'toast-success'} show`;
  t.textContent = msg;
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ─── Auth ───
function renderAuth() {
  app.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">🤖</div>
        <h1 class="auth-title">Robot Arena</h1>
        <p class="auth-sub">Build. Battle. Dominate.</p>
        <div class="auth-tabs">
          <button class="tab-btn active" data-tab="login">Login</button>
          <button class="tab-btn" data-tab="signup">Sign Up</button>
        </div>
        <form id="auth-form">
          <div id="name-field" class="form-group" style="display:none">
            <input type="text" id="auth-name" placeholder="Pilot Name" class="input" />
          </div>
          <div class="form-group"><input type="email" id="auth-email" placeholder="Email" class="input" required /></div>
          <div class="form-group"><input type="password" id="auth-pass" placeholder="Password" class="input" required /></div>
          <button type="submit" class="btn btn-primary btn-full" id="auth-submit">Login</button>
        </form>
        <p id="auth-error" class="error-msg"></p>
        <p id="auth-success" class="success-msg"></p>
      </div>
    </div>`;
  let isLogin = true;
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => {
    isLogin = b.dataset.tab === 'login';
    document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('name-field').style.display = isLogin ? 'none' : 'block';
    document.getElementById('auth-submit').textContent = isLogin ? 'Login' : 'Sign Up';
    document.getElementById('auth-error').textContent = '';
    document.getElementById('auth-success').textContent = '';
  }));
  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-pass').value;
    const name = document.getElementById('auth-name').value;
    try {
      if (isLogin) {
        await signIn(email, pass);
        await getSession();
        await loadPlayerData();
        nav('garage');
      } else {
        await signUp(email, pass, name);
        document.getElementById('auth-success').textContent = 'Check your email to confirm, then log in!';
      }
    } catch (err) { document.getElementById('auth-error').textContent = err.message; }
  });
}

async function loadPlayerData() {
  robotData = await getActiveRobot();
  if (!robotData) robotData = await createStarterRobot();
  inventory = await getInventory();
}

// ─── Bottom Nav ───
function bottomNav() {
  return `<nav class="bottom-nav">
    <button class="nav-btn ${view === 'garage' ? 'active' : ''}" data-nav="garage"><span class="nav-icon">🔧</span>Garage</button>
    <button class="nav-btn ${view === 'arena' ? 'active' : ''}" data-nav="arena"><span class="nav-icon">⚔️</span>Arena</button>
    <button class="nav-btn ${view === 'shop' ? 'active' : ''}" data-nav="shop"><span class="nav-icon">🛒</span>Shop</button>
    <button class="nav-btn ${view === 'tournaments' ? 'active' : ''}" data-nav="tournaments"><span class="nav-icon">🏆</span>Tourneys</button>
    <button class="nav-btn ${view === 'hof' ? 'active' : ''}" data-nav="hof"><span class="nav-icon">🏅</span>Fame</button>
  </nav>`;
}

function bindNav() {
  document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => nav(b.dataset.nav)));
}

// ─── Garage ───
function renderGarage() {
  const stats = calcRobotStats(robotData);
  const maxStat = 200;
  app.innerHTML = `
    <div class="page">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div class="page-title"><span>🔧</span> <span class="glow">Garage</span></div>
        <button class="btn btn-ghost btn-sm" id="logout-btn">Logout</button>
      </div>
      <div class="viewer-container" id="robot-viewer">
        <div class="viewer-hint">↔ Drag to rotate</div>
      </div>
      <div class="robot-name-bar">
        <input id="robot-name" value="${robotData.name || 'My Robot'}" maxlength="24" />
        <button class="btn btn-primary btn-sm" id="save-btn">💾 Save</button>
      </div>
      <div class="robot-stats">
        <div class="rstat">
          <span class="rstat-label">Power</span>
          <span class="rstat-val power">${stats.power}</span>
          <div class="rstat-bar"><div class="rstat-fill" style="width:${Math.min(100, stats.power / maxStat * 100)}%;background:var(--accent)"></div></div>
        </div>
        <div class="rstat">
          <span class="rstat-label">Weight</span>
          <span class="rstat-val weight">${stats.weight}</span>
          <div class="rstat-bar"><div class="rstat-fill" style="width:${Math.min(100, stats.weight / maxStat * 100)}%;background:var(--electric)"></div></div>
        </div>
        <div class="rstat">
          <span class="rstat-label">Durability</span>
          <span class="rstat-val durability">${stats.durability}</span>
          <div class="rstat-bar"><div class="rstat-fill" style="width:${Math.min(100, stats.durability / maxStat * 100)}%;background:var(--accent3)"></div></div>
        </div>
      </div>
      <div class="color-row">
        <label>Primary</label>
        <input type="color" id="color-primary" value="${robotData.color_primary || '#FF4444'}" />
        <label>Secondary</label>
        <input type="color" id="color-secondary" value="${robotData.color_secondary || '#444444'}" />
      </div>
      <div class="part-selector">
        <div class="part-tabs">
          ${PART_TYPES.map(t => `<button class="part-tab ${activePartTab === t ? 'active' : ''}" data-pt="${t}">${t.replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}</button>`).join('')}
        </div>
        <div class="parts-grid" id="parts-grid"></div>
      </div>
    </div>
    ${bottomNav()}`;

  bindNav();
  document.getElementById('logout-btn').addEventListener('click', async () => { await signOut(); nav('auth'); });

  // 3D viewer
  setTimeout(() => {
    const container = document.getElementById('robot-viewer');
    if (container) {
      renderer = new RobotRenderer(container);
      renderer.buildRobot(robotData, robotData.color_primary, robotData.color_secondary);
    }
  }, 50);

  // Color pickers
  document.getElementById('color-primary').addEventListener('input', (e) => {
    robotData.color_primary = e.target.value;
    if (renderer) renderer.buildRobot(robotData, robotData.color_primary, robotData.color_secondary);
  });
  document.getElementById('color-secondary').addEventListener('input', (e) => {
    robotData.color_secondary = e.target.value;
    if (renderer) renderer.buildRobot(robotData, robotData.color_primary, robotData.color_secondary);
  });

  // Save
  document.getElementById('save-btn').addEventListener('click', async () => {
    robotData.name = document.getElementById('robot-name').value;
    robotData = await saveRobot(robotData);
    toast('Robot saved! 💾');
  });

  // Part tabs
  document.querySelectorAll('.part-tab').forEach(b => b.addEventListener('click', () => {
    activePartTab = b.dataset.pt;
    renderPartsGrid();
    document.querySelectorAll('.part-tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
  }));

  renderPartsGrid();
}

async function renderPartsGrid() {
  const grid = document.getElementById('parts-grid');
  if (!grid) return;
  const parts = PARTS[activePartTab] || [];
  const equipped = robotData[activePartTab + '_id'];
  let html = '';
  for (const p of parts) {
    const owned = await ownsPartCheck(p.id);
    const isEquipped = equipped === p.id;
    html += `<div class="part-card ${isEquipped ? 'equipped' : ''} ${!owned && p.cost > 0 ? 'locked' : ''}" data-pid="${p.id}">
      <span class="part-emoji">${p.emoji}</span>
      <span class="part-name">${p.name}</span>
      <span class="part-stats">⚡${p.power} ⚖️${p.weight} 🛡️${p.durability}</span>
      ${isEquipped ? '<span style="color:var(--accent3);font-size:10px">EQUIPPED</span>' : ''}
      ${!owned && p.cost > 0 ? `<span class="part-cost">🔩 ${p.cost}</span>` : ''}
    </div>`;
  }
  grid.innerHTML = html;
  grid.querySelectorAll('.part-card:not(.locked)').forEach(card => {
    card.addEventListener('click', async () => {
      const pid = card.dataset.pid;
      robotData[activePartTab + '_id'] = pid;
      if (renderer) renderer.buildRobot(robotData, robotData.color_primary, robotData.color_secondary);
      renderGarage();
    });
  });
}

// ─── Arena ───
async function renderArena() {
  app.innerHTML = `
    <div class="page">
      <div class="page-title"><span>⚔️</span> <span class="glow">Arena</span></div>
      <div style="text-align:center;margin-bottom:16px;">
        <div style="font-size:48px;">🤖</div>
        <div style="font-family:'Orbitron';font-weight:700;">${robotData?.name || 'My Robot'}</div>
        <div style="font-size:12px;color:var(--text2);">⚡${calcRobotStats(robotData).power} ⚖️${calcRobotStats(robotData).weight} 🛡️${calcRobotStats(robotData).durability}</div>
      </div>
      <h3 style="font-size:16px;margin-bottom:10px;color:var(--electric);">🌐 Online Opponents</h3>
      <div class="opponent-list" id="opp-list"><div class="loading">Searching for opponents...</div></div>
      <div class="ai-section">
        <h3>🤖 Fight the Computer</h3>
        <div class="ai-difficulties">
          <div class="ai-card" data-ai="easy">
            <span class="ai-icon">🟢</span>
            <span class="ai-label">Easy</span>
            <span class="ai-reward">🔩 +30-50</span>
          </div>
          <div class="ai-card" data-ai="medium">
            <span class="ai-icon">🟡</span>
            <span class="ai-label">Medium</span>
            <span class="ai-reward">🔩 +60-100</span>
          </div>
          <div class="ai-card" data-ai="hard">
            <span class="ai-icon">🔴</span>
            <span class="ai-label">Hard</span>
            <span class="ai-reward">🔩 +120-200</span>
          </div>
        </div>
      </div>
    </div>
    ${bottomNav()}`;
  bindNav();

  // Fetch online opponents
  const opps = await fetchOpponents();
  const oppList = document.getElementById('opp-list');
  if (opps.length === 0) {
    oppList.innerHTML = '<p style="color:var(--text2);font-size:13px;text-align:center;padding:12px;">No online opponents found. Fight the computer below!</p>';
  } else {
    const enriched = await Promise.all(opps.map(async o => {
      const profile = await fetchUserProfile(o.user_id);
      return { ...o, profile };
    }));
    oppList.innerHTML = enriched.map(o => `
      <div class="opponent-card" data-oid="${o.id}">
        <span class="opp-icon">${o.profile.avatar_emoji}</span>
        <div class="opp-info">
          <div class="opp-name">${o.profile.display_name}</div>
          <div class="opp-stats">⚡${o.total_power} ⚖️${o.total_weight} 🛡️${o.total_durability} | W:${o.profile.wins} L:${o.profile.losses}</div>
        </div>
        <span class="opp-elo">${o.profile.elo_rating}</span>
      </div>
    `).join('');
    oppList.querySelectorAll('.opponent-card').forEach(card => {
      card.addEventListener('click', () => {
        const opp = opps.find(o => o.id === card.dataset.oid);
        if (opp) startBattle(opp, false);
      });
    });
  }

  // AI battles
  document.querySelectorAll('.ai-card').forEach(card => {
    card.addEventListener('click', () => {
      const diff = card.dataset.ai;
      const aiBot = { ...AI_BOTS[diff], id: 'ai_' + diff };
      const stats = calcRobotStats(aiBot);
      aiBot.total_power = stats.power;
      aiBot.total_weight = stats.weight;
      aiBot.total_durability = stats.durability;
      startBattle(aiBot, true);
    });
  });
}

// ─── Battle ───
function startBattle(opponent, isAI) {
  opponentForBattle = opponent;
  const result = simulateBattle(robotData, opponent);
  currentBattleLog = result;
  battleLogIndex = 0;

  const myStats = calcRobotStats(robotData);
  const oppStats = isAI ? calcRobotStats(opponent) : { power: opponent.total_power, weight: opponent.total_weight, durability: opponent.total_durability };

  app.innerHTML = `
    <div class="battle-screen">
      <div class="battle-hud">
        <div class="hud-bot" style="flex-direction:column;align-items:flex-start;">
          <div class="hud-name" style="color:var(--accent3)">${robotData.name}</div>
          <div class="hud-hp-bar"><div class="hud-hp-fill high" id="hp1-fill" style="width:100%"></div></div>
          <div class="hud-hp-text" id="hp1-text">HP: ${result.maxHp1}/${result.maxHp1}</div>
        </div>
        <div style="font-family:'Orbitron';color:var(--accent);font-size:14px;">VS</div>
        <div class="hud-bot" style="flex-direction:column;align-items:flex-end;">
          <div class="hud-name" style="color:var(--accent)">${opponent.name}</div>
          <div class="hud-hp-bar"><div class="hud-hp-fill high" id="hp2-fill" style="width:100%"></div></div>
          <div class="hud-hp-text" id="hp2-text">HP: ${result.maxHp2}/${result.maxHp2}</div>
        </div>
      </div>
      <div class="battle-canvas" id="battle-canvas"></div>
      <div class="battle-log" id="battle-log"></div>
      <div class="battle-actions">
        <button class="btn btn-primary" id="battle-play">▶ Play Battle</button>
        <button class="btn btn-ghost" id="battle-skip">⏩ Skip</button>
      </div>
    </div>`;

  // Create 3D battle scene
  setTimeout(() => {
    const container = document.getElementById('battle-canvas');
    if (!container) return;
    renderer = new RobotRenderer(container, { noControls: false, noGround: false });
    // Build both robots
    renderer.buildRobot(robotData, robotData.color_primary || '#FF4444', robotData.color_secondary || '#444444');
    // Move player robot to left
    renderer.robotGroup.position.x = -1.5;
    // Create opponent robot group
    const oppGroup = new THREE.Group();
    renderer.scene.add(oppGroup);
    const tempRenderer = { robotGroup: oppGroup };
    buildRobotInGroup(oppGroup, opponent, opponent.color_primary || '#FF4444', opponent.color_secondary || '#444444');
    oppGroup.position.x = 1.5;
    oppGroup.rotation.y = Math.PI;
    renderer.camera.position.set(0, 3, 7);
    if (renderer.controls) renderer.controls.target.set(0, 1.2, 0);

    // Store refs for animation
    renderer._oppGroup = oppGroup;
    renderer._playerGroup = renderer.robotGroup;
  }, 50);

  document.getElementById('battle-play').addEventListener('click', () => playBattleLog());
  document.getElementById('battle-skip').addEventListener('click', () => skipBattle());
}

function buildRobotInGroup(group, build, pc, sc) {
  // Simplified robot build for opponent in same scene
  const THREE = window.__THREE || {};
  try {
    const matP = new window.THREE.MeshStandardMaterial({ color: new window.THREE.Color(pc || '#FF4444'), metalness: 0.7, roughness: 0.3 });
    const matS = new window.THREE.MeshStandardMaterial({ color: new window.THREE.Color(sc || '#444444'), metalness: 0.6, roughness: 0.4 });
    // Simple robot shape
    const torso = new window.THREE.Mesh(new window.THREE.BoxGeometry(0.7, 0.5, 0.4), matP);
    torso.position.y = 1.0;
    group.add(torso);
    const head = new window.THREE.Mesh(new window.THREE.BoxGeometry(0.35, 0.3, 0.3), matP);
    head.position.y = 1.5;
    group.add(head);
    for (let x of [-0.08, 0.08]) {
      const eye = new window.THREE.Mesh(new window.THREE.SphereGeometry(0.04, 8, 8),
        new window.THREE.MeshStandardMaterial({ color: 0xFF4444, emissive: 0xFF2222, emissiveIntensity: 1 }));
      eye.position.set(x, 1.52, 0.16);
      group.add(eye);
    }
    for (let x of [-0.55, 0.55]) {
      const arm = new window.THREE.Mesh(new window.THREE.BoxGeometry(0.12, 0.4, 0.12), matS);
      arm.position.set(x, 0.9, 0);
      group.add(arm);
    }
    for (let x of [-0.25, 0.25]) {
      const leg = new window.THREE.Mesh(new window.THREE.BoxGeometry(0.15, 0.5, 0.15), matS);
      leg.position.set(x, 0.35, 0);
      group.add(leg);
    }
  } catch(e) { console.error('Opponent build error:', e); }
}

function playBattleLog() {
  if (!currentBattleLog || battleInterval) return;
  const btn = document.getElementById('battle-play');
  if (btn) btn.disabled = true;
  const log = currentBattleLog.log;
  battleInterval = setInterval(() => {
    if (battleLogIndex >= log.length) {
      clearInterval(battleInterval);
      battleInterval = null;
      showBattleResult();
      return;
    }
    const entry = log[battleLogIndex];
    battleLogIndex++;
    // Update log
    const logEl = document.getElementById('battle-log');
    if (logEl) {
      const cls = entry.type === 'crit' ? 'log-crit' : entry.type === 'hit' ? 'log-hit' : entry.type === 'miss' ? 'log-miss' : '';
      logEl.innerHTML += `<div class="log-line ${cls}">${entry.text}</div>`;
      logEl.scrollTop = logEl.scrollHeight;
    }
    // Update HP bars
    if (entry.hp1Pct !== undefined) {
      const fill1 = document.getElementById('hp1-fill');
      const fill2 = document.getElementById('hp2-fill');
      const text1 = document.getElementById('hp1-text');
      const text2 = document.getElementById('hp2-text');
      if (fill1) {
        fill1.style.width = (entry.hp1Pct * 100) + '%';
        fill1.className = `hud-hp-fill ${entry.hp1Pct > 0.5 ? 'high' : entry.hp1Pct > 0.2 ? 'mid' : 'low'}`;
      }
      if (fill2) {
        fill2.style.width = (entry.hp2Pct * 100) + '%';
        fill2.className = `hud-hp-fill ${entry.hp2Pct > 0.5 ? 'high' : entry.hp2Pct > 0.2 ? 'mid' : 'low'}`;
      }
      if (text1) text1.textContent = `HP: ${entry.hp1}/${currentBattleLog.maxHp1}`;
      if (text2) text2.textContent = `HP: ${entry.hp2}/${currentBattleLog.maxHp2}`;
    }
    // 3D effects
    if (renderer && (entry.type === 'hit' || entry.type === 'crit')) {
      const target = entry.attacker === 1 ? renderer._oppGroup : renderer._playerGroup;
      if (target) {
        // Shake
        const origX = target.position.x;
        target.position.x += (Math.random() - 0.5) * 0.3;
        setTimeout(() => { if (target) target.position.x = origX; }, 150);
        // Sparks
        renderer.createSparks(target.position.clone().add({ x: 0, y: 1.2, z: 0 }));
        // Damage visual
        if (entry.attacker === 1) renderer.setDamage(1 - (entry.hp2Pct || 0));
      }
    }
  }, 800);
}

function skipBattle() {
  if (battleInterval) { clearInterval(battleInterval); battleInterval = null; }
  showBattleResult();
}

async function showBattleResult() {
  if (!currentBattleLog) return;
  const won = currentBattleLog.winner === 1;
  const scrap = won ? currentBattleLog.scrap : Math.round(currentBattleLog.scrap * 0.2);
  const isAI = opponentForBattle?.id?.startsWith?.('ai_');

  // Update DB
  await updateScrap(scrap);
  await updateRecord(won);
  if (!isAI) {
    await saveBattle({
      player1_id: currentUser?.id,
      player2_id: opponentForBattle?.user_id || 'ai',
      player1_robot_id: robotData?.id,
      player2_robot_id: opponentForBattle?.id,
      winner_id: won ? currentUser?.id : (opponentForBattle?.user_id || 'ai'),
      is_ai_battle: isAI,
      battle_log: currentBattleLog.log.map(l => l.text),
      scrap_reward: scrap
    });
  }

  // Show result overlay
  const overlay = document.createElement('div');
  overlay.className = 'result-overlay';
  overlay.innerHTML = `
    <div class="result-card">
      <span class="result-icon">${won ? '🏆' : '💥'}</span>
      <h2 class="result-title ${won ? 'win' : 'lose'}">${won ? 'VICTORY!' : 'DEFEATED'}</h2>
      <p class="result-scrap">+🔩 ${scrap} Scrap Metal</p>
      <p style="color:var(--text2);font-size:13px;margin-bottom:16px;">Total: 🔩 ${userProfile?.scrap_metal || 0}</p>
      <button class="btn btn-primary btn-full" id="result-ok">Continue</button>
    </div>`;
  document.body.appendChild(overlay);
  document.getElementById('result-ok').addEventListener('click', () => {
    overlay.remove();
    currentBattleLog = null;
    opponentForBattle = null;
    nav('arena');
  });
}

// ─── Shop ───
async function renderShop() {
  inventory = await getInventory();
  const ownedIds = new Set(inventory.map(i => i.part_id));
  // Also mark tier-0 as owned
  for (const type in PARTS) PARTS[type].filter(p => p.cost === 0).forEach(p => ownedIds.add(p.id));

  const allParts = [];
  for (const type in PARTS) {
    PARTS[type].filter(p => p.cost > 0).forEach(p => allParts.push({ ...p, type }));
  }
  allParts.sort((a, b) => a.cost - b.cost);

  app.innerHTML = `
    <div class="page">
      <div class="shop-header">
        <div class="page-title"><span>🛒</span> <span class="glow">Shop</span></div>
        <div class="scrap-display">🔩 ${userProfile?.scrap_metal || 0}</div>
      </div>
      <div class="shop-grid">
        ${allParts.map(p => {
          const owned = ownedIds.has(p.id);
          const canAfford = (userProfile?.scrap_metal || 0) >= p.cost;
          return `<div class="shop-card ${owned ? 'owned' : ''}" data-buy="${p.id}" data-type="${p.type}" data-cost="${p.cost}" ${owned || !canAfford ? '' : 'style="cursor:pointer"'}>
            <span class="shop-emoji">${p.emoji}</span>
            <span class="shop-name">${p.name}</span>
            <span class="shop-stats-row">⚡${p.power} ⚖️${p.weight} 🛡️${p.durability}</span>
            ${owned ? '<span style="color:var(--accent3);font-size:11px">OWNED</span>' : `<span class="shop-price">${canAfford ? '' : '🔒 '}🔩 ${p.cost}</span>`}
          </div>`;
        }).join('')}
      </div>
    </div>
    ${bottomNav()}`;
  bindNav();
  document.querySelectorAll('.shop-card:not(.owned)').forEach(card => {
    card.addEventListener('click', async () => {
      const cost = parseInt(card.dataset.cost);
      if ((userProfile?.scrap_metal || 0) < cost) { toast('Not enough scrap!', true); return; }
      await updateScrap(-cost);
      await addToInventory(card.dataset.buy, card.dataset.type);
      toast(`Purchased! 🔩 -${cost}`);
      renderShop();
    });
  });
}

// ─── Tournaments ───
async function renderTournaments() {
  app.innerHTML = `
    <div class="page">
      <div class="page-title"><span>🏆</span> <span class="glow">Tournaments</span></div>
      <div class="loading">Loading tournaments...</div>
    </div>
    ${bottomNav()}`;
  bindNav();
  const tourneys = await fetchTournaments();
  const content = app.querySelector('.loading');
  if (tourneys.length === 0) {
    content.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🏆</span>
        <p style="color:var(--text2);margin-bottom:12px;">No tournaments yet.</p>
        <p style="color:var(--text2);font-size:12px;">Seasonal tournaments will appear here. Keep battling to be ready!</p>
      </div>`;
  } else {
    content.className = '';
    content.innerHTML = tourneys.map(t => `
      <div class="tourney-card">
        <div class="tourney-title">${t.name}</div>
        <div class="tourney-desc">Season ${t.season} • ${t.status}</div>
        <div class="tourney-meta">
          <span>👥 Max: ${t.max_participants}</span>
          <span>🏅 ${t.champion_robot_name ? 'Champion: ' + t.champion_robot_name : 'In Progress'}</span>
        </div>
        ${t.status === 'upcoming' ? `<button class="btn btn-gold btn-full" data-join="${t.id}">Enter Tournament</button>` : ''}
      </div>
    `).join('');
    content.querySelectorAll('[data-join]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!robotData) { toast('Build a robot first!', true); return; }
        await joinTournament(btn.dataset.join, robotData.id);
        toast('Entered tournament! 🏆');
        renderTournaments();
      });
    });
  }
}

// ─── Hall of Fame ───
async function renderHoF() {
  app.innerHTML = `
    <div class="page">
      <div class="page-title"><span>🏅</span> <span class="glow">Hall of Fame</span></div>
      <div class="loading">Loading champions...</div>
    </div>
    ${bottomNav()}`;
  bindNav();
  const entries = await fetchHallOfFame();
  const content = app.querySelector('.loading');
  if (entries.length === 0) {
    content.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🏅</span>
        <p style="color:var(--text2);margin-bottom:12px;">No champions yet.</p>
        <p style="color:var(--text2);font-size:12px;">Win a seasonal tournament to earn your place here!</p>
      </div>`;
  } else {
    content.className = 'hof-list';
    content.innerHTML = entries.map((e, i) => `
      <div class="hof-card">
        <span class="hof-rank">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1)}</span>
        <div class="hof-info">
          <div class="hof-player">${e.player_name}</div>
          <div class="hof-robot">🤖 ${e.robot_name} • ⚡${e.total_power}</div>
          <div class="hof-season">🏆 ${e.tournament_name} • Season ${e.season}</div>
        </div>
      </div>
    `).join('');
  }
}

// ─── Main Render ───
function render() {
  switch (view) {
    case 'auth': renderAuth(); break;
    case 'garage': renderGarage(); break;
    case 'arena': renderArena(); break;
    case 'shop': renderShop(); break;
    case 'tournaments': renderTournaments(); break;
    case 'hof': renderHoF(); break;
  }
}

// ─── Init ───
async function init() {
  try {
    // Make THREE available globally for opponent builder
    const THREE = await import('three');
    window.THREE = THREE;
    const user = await getSession();
    if (user) {
      await loadPlayerData();
      nav('garage');
    } else {
      nav('auth');
    }
    onAuthChange(async (event) => {
      if (event === 'SIGNED_OUT') nav('auth');
    });
  } catch (e) {
    console.error('Init error:', e.message, e.stack);
    nav('auth');
  }
}

init();
