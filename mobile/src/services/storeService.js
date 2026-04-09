import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService, configService } from './api';

// Auth store (shared/global)
export const useAuthStore = create((set, get) => ({
    user: null,
    token: null,
    loading: true,
    initialized: false,

    bootstrapAsync: async () => {
        if (get().initialized) {
            return;
        }

        set({ loading: true });
        try {
            const storedToken = await AsyncStorage.getItem('token');
            if (storedToken) {
                set({ token: storedToken });
                const response = await authService.getMe();
                set({ user: response.data.data });
            }
        } catch (error) {
            console.error('Bootstrap error:', error);
            await AsyncStorage.removeItem('token');
            set({ token: null, user: null });
        } finally {
            set({ loading: false, initialized: true });
        }
    },

    login: async (email, password) => {
        try {
            const response = await authService.login(email, password);
            const { token: newToken, user: userData } = response.data;
            await AsyncStorage.setItem('token', newToken);
            set({ token: newToken, user: userData, initialized: true });
            return true;
        } catch (error) {
            throw error;
        }
    },

    logout: async () => {
        try {
            await authService.logout();
        } catch (error) {
            if (error?.response?.status !== 401) {
                console.error('Logout error:', error);
            }
        } finally {
            await AsyncStorage.removeItem('token');
            set({ token: null, user: null, initialized: true });
        }
    },

    setUser: (userData) => {
        set({ user: userData });
    },
}));

// Config store
export const useConfigStore = create((set) => ({
    configs: {},
    loading: true,

    loadConfigs: async () => {
        try {
            const response = await configService.getConfigs();
            const configMap = {};
            response.data.data.forEach((config) => {
                configMap[config.key] = config.value;
            });
            set({ configs: configMap });
        } catch (error) {
            console.error('Error loading configs:', error);
        } finally {
            set({ loading: false });
        }
    },
}));

export default {
    useAuthStore,
    useConfigStore,
};
