import { supabase, APP_ID, T } from './supabaseClient.js';

export let currentUser = null;
export let userProfile = null;

export async function signUp(email, password, name) {
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { emailRedirectTo: 'https://sling-gogiapp.web.app/email-confirmed.html' }
  });
  if (error) throw error;
  await supabase.from(T.USERS).insert({
    app_id: APP_ID, email,
    display_name: name || email.split('@')[0],
    avatar_emoji: '🤖'
  });
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
  currentUser = null;
  userProfile = null;
}

export async function getSession() {
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    currentUser = user;
    const { data } = await supabase.from(T.USERS)
      .select('*').eq('user_id', user.id).eq('app_id', APP_ID).limit(1);
    userProfile = data?.[0] || null;
  }
  return currentUser;
}

export function onAuthChange(cb) {
  supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      currentUser = session.user;
      const { data } = await supabase.from(T.USERS)
        .select('*').eq('user_id', session.user.id).eq('app_id', APP_ID).limit(1);
      userProfile = data?.[0] || null;
    } else { currentUser = null; userProfile = null; }
    cb(event, session);
  });
}

export async function updateScrap(amount) {
  if (!userProfile) return;
  const newScrap = (userProfile.scrap_metal || 0) + amount;
  await supabase.from(T.USERS).update({ scrap_metal: newScrap }).eq('id', userProfile.id);
  userProfile.scrap_metal = newScrap;
}

export async function updateRecord(won) {
  if (!userProfile) return;
  const field = won ? 'wins' : 'losses';
  const val = (userProfile[field] || 0) + 1;
  await supabase.from(T.USERS).update({ [field]: val }).eq('id', userProfile.id);
  userProfile[field] = val;
}
