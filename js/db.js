import { supabase, APP_ID, T } from './supabaseClient.js';
import { currentUser, userProfile } from './auth.js';
import { STARTER_BUILD, calcRobotStats, PARTS } from './parts.js';

// ─── Robot CRUD ───
export async function getActiveRobot() {
  if (!currentUser) return null;
  const { data } = await supabase.from(T.ROBOTS)
    .select('*').eq('user_id', currentUser.id).eq('app_id', APP_ID)
    .eq('is_active', true).limit(1);
  return data?.[0] || null;
}

export async function saveRobot(robot) {
  if (!currentUser) return null;
  const stats = calcRobotStats(robot);
  const payload = {
    app_id: APP_ID,
    name: robot.name || 'My Robot',
    head_id: robot.head_id, torso_id: robot.torso_id,
    left_arm_id: robot.left_arm_id, right_arm_id: robot.right_arm_id,
    legs_id: robot.legs_id, weapon_id: robot.weapon_id,
    accessory_id: robot.accessory_id,
    color_primary: robot.color_primary || '#FF4444',
    color_secondary: robot.color_secondary || '#444444',
    total_power: stats.power, total_weight: stats.weight,
    total_durability: stats.durability, is_active: true
  };
  if (robot.id) {
    const { data } = await supabase.from(T.ROBOTS).update(payload).eq('id', robot.id).select();
    return data?.[0];
  } else {
    const { data } = await supabase.from(T.ROBOTS).insert(payload).select();
    return data?.[0];
  }
}

export async function createStarterRobot() {
  return saveRobot({ ...STARTER_BUILD, name: 'My Robot', color_primary: '#FF4444', color_secondary: '#444444' });
}

// ─── Inventory ───
export async function getInventory() {
  if (!currentUser) return [];
  const { data } = await supabase.from(T.INVENTORY)
    .select('*').eq('user_id', currentUser.id).eq('app_id', APP_ID);
  return data || [];
}

export async function addToInventory(partId, partType) {
  if (!currentUser) return;
  await supabase.from(T.INVENTORY).insert({ app_id: APP_ID, part_id: partId, part_type: partType });
}

export async function ownsPartCheck(partId) {
  if (!currentUser) return false;
  // All tier 0 parts are free/owned
  for (const type in PARTS) {
    const p = PARTS[type].find(x => x.id === partId);
    if (p && p.cost === 0) return true;
  }
  const { data } = await supabase.from(T.INVENTORY)
    .select('id').eq('user_id', currentUser.id).eq('app_id', APP_ID)
    .eq('part_id', partId).limit(1);
  return data && data.length > 0;
}

// ─── Battles ───
export async function saveBattle(battleData) {
  const { data } = await supabase.from(T.BATTLES).insert({ app_id: APP_ID, ...battleData }).select();
  return data?.[0];
}

// ─── Opponents ───
export async function fetchOpponents() {
  if (!currentUser) return [];
  const { data } = await supabase.from(T.ROBOTS)
    .select('*, user_id')
    .eq('app_id', APP_ID).eq('is_active', true)
    .neq('user_id', currentUser.id)
    .order('total_power', { ascending: false })
    .limit(20);
  return data || [];
}

export async function fetchUserProfile(userId) {
  const { data } = await supabase.from(T.USERS)
    .select('display_name, avatar_emoji, wins, losses, elo_rating')
    .eq('user_id', userId).eq('app_id', APP_ID).limit(1);
  return data?.[0] || { display_name: 'Unknown', avatar_emoji: '🤖', wins: 0, losses: 0, elo_rating: 1000 };
}

// ─── Tournaments ───
export async function fetchTournaments() {
  const { data } = await supabase.from(T.TOURNAMENTS)
    .select('*').eq('app_id', APP_ID).order('created_at', { ascending: false }).limit(10);
  return data || [];
}

export async function joinTournament(tournamentId, robotId) {
  const { data } = await supabase.from(T.ENTRIES)
    .insert({ app_id: APP_ID, tournament_id: tournamentId, robot_id: robotId }).select();
  return data?.[0];
}

// ─── Hall of Fame ───
export async function fetchHallOfFame() {
  const { data } = await supabase.from(T.HOF)
    .select('*').eq('app_id', APP_ID).order('season', { ascending: false }).limit(20);
  return data || [];
}

// ─── Battle History ───
export async function fetchBattleHistory() {
  if (!currentUser) return [];
  const { data } = await supabase.from(T.BATTLES)
    .select('*').eq('app_id', APP_ID)
    .or(`player1_id.eq.${currentUser.id},player2_id.eq.${currentUser.id}`)
    .order('created_at', { ascending: false }).limit(20);
  return data || [];
}
