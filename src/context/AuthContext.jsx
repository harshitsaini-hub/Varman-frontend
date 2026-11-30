import React, { createContext, useState, useEffect } from 'react';
import api, { getStoredToken, storeAuthToken, clearStoredToken } from '../api';
import { deriveVaultKey, persistVaultKey, restoreVaultKey, clearVaultKey } from '../utils/cryptoVault';
import { clearVaultCache } from '../utils/vaultDB';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vaultKey, setVaultKey] = useState(null);

  const fetchUser = async (signal) => {
    try {
      const res = await api.get('/auth/me', signal ? { signal } : undefined);
      setUser(res.data);
      return res.data;
    } catch (err) {
      setUser(null);
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        console.warn('[Auth] Session check timed out while backend was starting up.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const AUTH_TIMEOUT_MS = 15000;
    let timeoutId;

    const init = async () => {
      if (!getStoredToken()) {
        if (active) setLoading(false);
        return;
      }

      // Restore vault key from sessionStorage (survives page refresh)
      try {
        const restoredKey = await restoreVaultKey();
        if (active && restoredKey) {
          setVaultKey(restoredKey);
        }
      } catch (e) {
        console.warn('[Vault] Could not restore vault key:', e);
      }

      timeoutId = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
      try {
        await fetchUser(controller.signal);
      } finally {
        clearTimeout(timeoutId);
      }
    };

    init();
    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const applyVaultAndSession = async (data, password, rememberDevice = true) => {
    clearVaultCache();
    storeAuthToken(data.access_token, rememberDevice);

    // ── Vault Key Derivation ──────────────────────────────────────────
    // Derive AES-256-GCM key from password + user's vault salt.
    // The key lives in React state + sessionStorage ONLY — never sent to backend.
    const vaultSalt = data.vault_salt;
    if (vaultSalt) {
      const key = await deriveVaultKey(password, vaultSalt);
      setVaultKey(key);
      await persistVaultKey(key);
    }

    if (data.user) {
      setUser(data.user);
      setLoading(false);
    } else {
      await fetchUser();
    }
  };

  const login = async (email, password, rememberDevice = true) => {
    const formData = new URLSearchParams();
    formData.append('username', email.trim().toLowerCase()); // FastAPI OAuth2 uses 'username'
    formData.append('password', password);

    const res = await api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    await applyVaultAndSession(res.data, password, rememberDevice);
  };

  const register = async (email, password, displayName, rememberDevice = true) => {
    const res = await api.post('/auth/register', {
      email: email.trim().toLowerCase(),
      password,
      display_name: displayName,
    });

    await applyVaultAndSession(res.data, password, rememberDevice);
  };


  const logout = () => {
    clearStoredToken();
    sessionStorage.removeItem('varman_upload_logs');
    sessionStorage.removeItem('varman_guide_dashboard');
    sessionStorage.removeItem('varman_guide_upload');
    sessionStorage.removeItem('varman_guide_gallery');
    sessionStorage.removeItem('varman_guide_forensic');
    // ── Vault Cleanup ─────────────────────────────────────────────────
    clearVaultKey();        // Remove vault key from sessionStorage
    clearVaultCache();      // Wipe decrypted images from IndexedDB
    setVaultKey(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, vaultKey }}>
      {children}
    </AuthContext.Provider>
  );
};
