import React, { createContext, useContext, useState, useEffect } from 'react';
import { getMe, login as apiLogin, register as apiRegister } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('nse_fno_token'));
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const res = await getMe();
          setUser(res.data.data.user);
        } catch (err) {
          console.warn('Token validation failed, defaulting to guest', err.message);
          localStorage.removeItem('nse_fno_token');
          setToken(null);
          setUser({ name: 'Guest Trader', role: 'TRADER', isGuest: true });
        }
      } else {
        setUser({ name: 'Guest Trader', role: 'TRADER', isGuest: true });
      }
      setLoading(false);
    };

    fetchUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await apiLogin({ email, password });
    const { token: newToken, ...userData } = res.data.data;
    localStorage.setItem('nse_fno_token', newToken);
    setToken(newToken);
    setUser(userData);
    setAuthModalOpen(false);
    return userData;
  };

  const register = async (name, email, password) => {
    const res = await apiRegister({ name, email, password });
    const { token: newToken, ...userData } = res.data.data;
    localStorage.setItem('nse_fno_token', newToken);
    setToken(newToken);
    setUser(userData);
    setAuthModalOpen(false);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('nse_fno_token');
    setToken(null);
    setUser({ name: 'Guest Trader', role: 'TRADER', isGuest: true });
  };

  const openAuthModal = (mode = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        authModalOpen,
        authMode,
        openAuthModal,
        closeAuthModal,
        setAuthMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
