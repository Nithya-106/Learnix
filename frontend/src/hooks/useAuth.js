import { useState, useCallback } from 'react';
import { API } from '../utils/constants';
import { saveUser, clearUser, authHeaders } from '../utils/auth';

export function useAuth() {
  const [currentUser, setCurrentUser] = useState(null);

  const init = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/auth/me`, { headers: authHeaders() });
      const data = await res.json();
      if (data.logged_in) {
        const user = { user_id: data.user_id, username: data.username };
        setCurrentUser(user); saveUser(user); return user;
      }
      setCurrentUser(null); return null;
    } catch { setCurrentUser(null); return null; }
  }, []);

  const login = useCallback(async (identity, password) => {
    const res  = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: identity, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    const user = { user_id: data.user_id, username: data.username };
    setCurrentUser(user); saveUser(user); return user;
  }, []);

  const register = useCallback(async (username, email, password) => {
    const res  = await fetch(`${API}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, email, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    const user = { user_id: data.user_id, username: data.username };
    setCurrentUser(user); saveUser(user); return user;
  }, []);

  const logout = useCallback(async () => {
    await fetch(`${API}/auth/logout`, { method: 'POST', headers: authHeaders() });
    setCurrentUser(null); clearUser();
  }, []);

  return { currentUser, init, login, register, logout };
}
