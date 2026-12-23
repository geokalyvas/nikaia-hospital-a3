import { createContext, useContext, useEffect, useState } from 'react';
import { apiGet, apiPatch, apiPost } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedId = localStorage.getItem('nikaia_user_id');
    if (!savedId) {
      setLoading(false);
      return;
    }
    apiGet(`/users/${savedId}`)
      .then((u) => setUser(u))
      .catch(() => localStorage.removeItem('nikaia_user_id'))
      .finally(() => setLoading(false));
  }, []);

  const login = async (username, password) => {
    const matches = await apiGet(
      `/users?username=${encodeURIComponent(username.trim())}&password=${encodeURIComponent(password)}`
    );
    if (matches.length === 0) {
      throw new Error('Λάθος όνομα χρήστη/email ή κωδικός πρόσβασης.');
    }
    const found = matches[0];
    setUser(found);
    localStorage.setItem('nikaia_user_id', String(found.id));
    return found;
  };

  const registerPatient = async (formData) => {
    const existing = await apiGet(`/users?username=${encodeURIComponent(formData.username.trim())}`);
    if (existing.length > 0) {
      throw new Error('Υπάρχει ήδη εγγεγραμμένος χρήστης με αυτό το email.');
    }
    const created = await apiPost('/users', {
      ...formData,
      username: formData.username.trim(),
      role: 'patient',
      isSurgeon: false,
    });
    setUser(created);
    localStorage.setItem('nikaia_user_id', String(created.id));
    return created;
  };

  const updateCurrentUser = async (updates) => {
    if (!user) return null;
    const updated = await apiPatch(`/users/${user.id}`, updates);
    setUser(updated);
    return updated;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('nikaia_user_id');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, registerPatient, updateCurrentUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}