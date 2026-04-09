import React, { createContext, useState, useEffect } from 'react';
import { authService } from '../services/api';
import { hasAnyPermission as hasAnyPermissionUtil } from '../utils/permissions';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [loading, setLoading] = useState(!!token);

    useEffect(() => {
        if (token) {
            setLoading(true);
            bootstrapAsync();
        } else {
            setLoading(false);
        }
    }, [token]);

    const bootstrapAsync = async () => {
        try {
            const response = await authService.getMe();
            setUser(response.data.data);
        } catch (error) {
            console.error('Bootstrap error:', error);
            localStorage.removeItem('token');
            setToken(null);
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        try {
            const response = await authService.login(email, password);
            const { token: newToken, user: userData } = response.data;
            localStorage.setItem('token', newToken);
            setToken(newToken);
            setUser(userData);
            return true;
        } catch (error) {
            throw error;
        }
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('token');
            setToken(null);
            setUser(null);
        }
    };

    const userPermissions = user?.role?.permissions || [];

    const hasPermission = (permission) => userPermissions.includes(permission);
    const hasAnyPermission = (permissions = []) =>
        hasAnyPermissionUtil(userPermissions, permissions);

    const value = {
        user,
        token,
        loading,
        permissions: userPermissions,
        hasPermission,
        hasAnyPermission,
        login,
        logout,
        isAuthenticated: !!token,
    };

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
};
