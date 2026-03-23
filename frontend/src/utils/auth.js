export function saveUser(data) {
  localStorage.setItem('lpg_user', JSON.stringify({ user_id: data.user_id, username: data.username }));
}

export function clearUser() {
  localStorage.removeItem('lpg_user');
}

export function getStoredUser() {
  try { return JSON.parse(localStorage.getItem('lpg_user') || 'null'); }
  catch { return null; }
}

export function authHeaders(extra = {}) {
  const user = getStoredUser();
  const h = { 'Content-Type': 'application/json', ...extra };
  if (user) { h['X-User-Id'] = String(user.user_id); h['X-Username'] = user.username; }
  return h;
}
