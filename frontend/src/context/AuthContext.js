import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [role, setRole] = useState(localStorage.getItem('cricket_role') || null);

  const login = (selectedRole) => {
    localStorage.setItem('cricket_role', selectedRole);
    setRole(selectedRole);
  };

  const logout = () => {
    localStorage.removeItem('cricket_role');
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ role, login, logout, isAdmin: role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
