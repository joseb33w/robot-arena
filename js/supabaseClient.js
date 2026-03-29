import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://xhhmxabftbyxrirvvihn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_NZHoIxqqpSvVBP8MrLHCYA_gmg1AbN-';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const APP_ID = 'robot-arena';

export const T = {
  USERS: 'uNMexs7BYTXQ2_robot_arena_app_users',
  ROBOTS: 'uNMexs7BYTXQ2_robot_arena_robots',
  INVENTORY: 'uNMexs7BYTXQ2_robot_arena_inventory',
  BATTLES: 'uNMexs7BYTXQ2_robot_arena_battles',
  TOURNAMENTS: 'uNMexs7BYTXQ2_robot_arena_tournaments',
  ENTRIES: 'uNMexs7BYTXQ2_robot_arena_tournament_entries',
  HOF: 'uNMexs7BYTXQ2_robot_arena_hall_of_fame'
};
