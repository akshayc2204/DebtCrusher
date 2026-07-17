import { useEffect, useMemo, useState } from 'react';
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerAndLoginUser,
  updateCurrentUser,
  updateMonthlyIncome,
  updateProfileImage,
} from '../lib/authApi';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      const currentUser = await getCurrentUser();
      if (!isMounted) return;
      setUser(currentUser);
      setLoading(false);
    }

    loadUser();
    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async login(credentials) {
      const loggedInUser = await loginUser(credentials);
      setUser(loggedInUser);
      return loggedInUser;
    },
    async register(payload) {
      const registeredUser = await registerAndLoginUser(payload);
      setUser(registeredUser);
      return registeredUser;
    },
    async logout() {
      await logoutUser();
      setUser(null);
    },
    async updateProfile(payload) {
      const updatedUser = await updateCurrentUser(payload);
      setUser(updatedUser);
      return updatedUser;
    },
    async updateIncome(monthlyIncome) {
      const updatedUser = await updateMonthlyIncome(monthlyIncome);
      setUser(updatedUser);
      return updatedUser;
    },
    async uploadAvatar(file) {
      const updatedUser = await updateProfileImage(file);
      setUser(updatedUser);
      return updatedUser;
    },
  }), [loading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
