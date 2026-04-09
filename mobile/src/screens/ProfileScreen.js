import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Linking,
    TextInput,
    ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../services/storeService';
import { authService } from '../services/api';
import { getSyncStatus } from '../utils/syncStatus';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY, SHADOW } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function ProfileScreen() {
    const { user, logout, setUser } = useAuthStore();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [permissionStatus, setPermissionStatus] = useState('unknown');
    const [editMode, setEditMode] = useState(false);
    const [syncStatus, setSyncStatus] = useState({
        pending: 0,
        synced: 0,
        total: 0,
        hasPending: false,
        queuedVisits: 0,
        queuedOrders: 0,
    });
    const [syncing, setSyncing] = useState(false);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        phone: '',
    });

    useEffect(() => {
        if (editMode) return;
        setFormData({
            firstName: user?.firstName || '',
            lastName: user?.lastName || '',
            phone: user?.phone || '',
        });
    }, [user, editMode]);

    useEffect(() => {
        refreshLocationPermission();
    }, []);

    useFocusEffect(
        useCallback(() => {
            if (editMode) return;
            loadSyncStatus();
        }, [editMode])
    );

    const loadSyncStatus = async () => {
        setSyncing(true);
        try {
            const status = await getSyncStatus();
            setSyncStatus(status);
        } catch (error) {
            console.error('Error loading sync status:', error);
        } finally {
            setSyncing(false);
        }
    };

    const refreshLocationPermission = async () => {
        const result = await Location.getForegroundPermissionsAsync();
        setPermissionStatus(result.status || 'unknown');
    };

    const requestLocationAccess = async () => {
        const result = await Location.requestForegroundPermissionsAsync();
        setPermissionStatus(result.status || 'unknown');

        if (result.status !== 'granted') {
            Alert.alert(
                'Location Permission',
                'Location access is denied. You can enable it in app settings.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Open Settings',
                        onPress: () => Linking.openSettings(),
                    },
                ]
            );
        }
    };

    const handleSaveProfile = async () => {
        if (!formData.firstName.trim() || !formData.lastName.trim()) {
            Alert.alert('Validation', 'First name and last name are required');
            return;
        }

        setSaving(true);
        try {
            const response = await authService.updateMe({
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                phone: formData.phone.trim(),
            });

            const updatedUser = response.data?.data;
            if (updatedUser) {
                setUser(updatedUser);
            }

            Alert.alert('Success', 'Profile updated successfully');
            setEditMode(false);
        } catch (error) {
            Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Logout',
                style: 'destructive',
                onPress: async () => {
                    setLoading(true);
                    try {
                        await logout();
                    } catch (error) {
                        Alert.alert('Error', 'Failed to logout');
                    } finally {
                        setLoading(false);
                    }
                },
            },
        ]);
    };

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.contentContainer}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {(user?.firstName?.[0] || '').toUpperCase()}
                            {(user?.lastName?.[0] || '').toUpperCase()}
                        </Text>
                    </View>
                    <Text style={styles.userName}>{user?.firstName} {user?.lastName}</Text>
                    <Text style={styles.role}>{user?.role?.displayName || 'User'}</Text>
                </View>

                <AppCard style={styles.infoCard}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.sectionTitle}>Profile</Text>
                        <TouchableOpacity
                            style={styles.editIconButton}
                            onPress={() => {
                                setFormData({
                                    firstName: user?.firstName || '',
                                    lastName: user?.lastName || '',
                                    phone: user?.phone || '',
                                });
                                setEditMode((prev) => !prev);
                            }}
                        >
                            <Ionicons
                                name={editMode ? 'close' : 'pencil'}
                                size={18}
                                color={COLORS.textPrimary}
                            />
                        </TouchableOpacity>
                    </View>

                    {editMode ? (
                        <>
                            <Text style={styles.inputLabel}>First Name</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Enter first name"
                                placeholderTextColor={COLORS.textMuted}
                                value={formData.firstName}
                                onChangeText={(text) => setFormData((prev) => ({ ...prev, firstName: text }))}
                                autoCorrect={false}
                                autoComplete="off"
                                textContentType="none"
                                importantForAutofill="no"
                            />
                            <Text style={styles.inputLabel}>Last Name</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Enter last name"
                                placeholderTextColor={COLORS.textMuted}
                                value={formData.lastName}
                                onChangeText={(text) => setFormData((prev) => ({ ...prev, lastName: text }))}
                                autoCorrect={false}
                                autoComplete="off"
                                textContentType="none"
                                importantForAutofill="no"
                            />
                            <Text style={styles.inputLabel}>Phone</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Enter phone number"
                                placeholderTextColor={COLORS.textMuted}
                                value={formData.phone}
                                onChangeText={(text) => setFormData((prev) => ({ ...prev, phone: text }))}
                                keyboardType="phone-pad"
                                autoCorrect={false}
                                autoComplete="off"
                                textContentType="none"
                                importantForAutofill="no"
                            />
                            <AppButton
                                title="Save Profile"
                                onPress={handleSaveProfile}
                                loading={saving}
                                style={styles.primaryButton}
                                textStyle={styles.primaryButtonText}
                            />
                        </>
                    ) : (
                        <>
                            <Text style={styles.infoLabel}>Email</Text>
                            <Text style={styles.infoValue}>{user?.email || '-'}</Text>
                            <Text style={styles.infoLabel}>Phone</Text>
                            <Text style={styles.infoValue}>{user?.phone || '-'}</Text>
                            <Text style={styles.infoLabel}>Area</Text>
                            <Text style={styles.infoValue}>{user?.area || '-'}</Text>
                        </>
                    )}
                </AppCard>

                <AppCard style={styles.infoCard}>
                    <Text style={styles.sectionTitle}>Location Access</Text>
                    <Text style={styles.infoValue}>
                        Status: {permissionStatus === 'granted' ? 'Granted' : permissionStatus === 'denied' ? 'Denied' : 'Unknown'}
                    </Text>
                    <AppButton title="Manage Location Access" variant="secondary" onPress={requestLocationAccess} style={styles.secondaryButton} textStyle={styles.secondaryButtonText} />
                </AppCard>

                <AppCard style={[styles.infoCard, syncStatus.hasPending && styles.cardWarning]}>
                    <View style={styles.syncHeader}>
                        <Text style={styles.sectionTitle}>Background Sync</Text>
                        {syncStatus.hasPending && <View style={styles.pendingBadge} />}
                    </View>
                    <View style={styles.syncContent}>
                        <View style={styles.syncItem}>
                            <Text style={styles.syncLabel}>Pending</Text>
                            <Text style={styles.syncCount}>{syncStatus.pending}</Text>
                        </View>
                        <View style={styles.syncDivider} />
                        <View style={styles.syncItem}>
                            <Text style={styles.syncLabel}>Synced</Text>
                            <Text style={[styles.syncCount, styles.syncedCount]}>{syncStatus.synced}</Text>
                        </View>
                    </View>
                    <Text style={styles.syncHint}>
                        {syncStatus.hasPending
                            ? 'Sync is running in background when network is available'
                            : 'All data is synced'}
                    </Text>
                    <View style={styles.syncSubHintRow}>
                        <Text style={[styles.syncSubHint, styles.syncVisitsHint]}>
                            Queued Visits: {syncStatus.queuedVisits}
                        </Text>
                        <Text style={styles.syncSubHintSeparator}>•</Text>
                        <Text style={[styles.syncSubHint, styles.syncOrdersHint]}>
                            Queued Orders: {syncStatus.queuedOrders}
                        </Text>
                    </View>
                    <AppButton
                        title="Refresh Sync Status"
                        variant="secondary"
                        onPress={loadSyncStatus}
                        loading={syncing}
                        style={styles.secondaryButton}
                        textStyle={styles.secondaryButtonText}
                    />
                </AppCard>

                <AppButton
                    title="Logout"
                    variant="danger"
                    onPress={handleLogout}
                    loading={loading}
                    style={styles.logoutButton}
                    textStyle={styles.logoutButtonText}
                />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    contentContainer: {
        flexGrow: 1,
        padding: SPACING.lg,
        paddingBottom: SPACING.xl,
    },
    inputLabel: {
        ...TYPOGRAPHY.captionStrong,
        color: COLORS.textSecondary,
        marginTop: 6,
        marginBottom: 6,
    },
    textInput: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: 10,
        color: COLORS.textPrimary,
        marginBottom: 10,
    },
    header: {
        alignItems: 'center',
        marginVertical: 10,
    },
    avatar: {
        width: 86,
        height: 86,
        borderRadius: 43,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    avatarText: {
        color: COLORS.card,
        ...TYPOGRAPHY.display,
    },
    userName: {
        ...TYPOGRAPHY.title,
        color: COLORS.textPrimary,
    },
    role: {
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    infoCard: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 14,
        marginBottom: 12,
        ...SHADOW,
    },
    cardWarning: {
        borderLeftWidth: 4,
        borderLeftColor: COLORS.warning,
    },
    sectionTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: 10,
    },
    infoLabel: {
        color: COLORS.textSecondary,
        ...TYPOGRAPHY.caption,
        marginTop: 6,
    },
    infoValue: {
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
    },
    secondaryButton: {
        marginTop: 12,
        borderWidth: 1,
        borderColor: COLORS.primary,
        borderRadius: RADIUS.sm,
        paddingVertical: 10,
        alignItems: 'center',
    },
    secondaryButtonText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.primary,
    },
    syncHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    pendingBadge: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.warning,
    },
    syncContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        paddingVertical: 8,
    },
    syncItem: {
        flex: 1,
        alignItems: 'center',
    },
    syncLabel: {
        ...TYPOGRAPHY.captionStrong,
        color: COLORS.textMuted,
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    syncCount: {
        ...TYPOGRAPHY.metric,
        color: COLORS.warning,
    },
    syncedCount: {
        color: COLORS.success,
    },
    syncDivider: {
        width: 1,
        height: 36,
        backgroundColor: COLORS.divider,
        marginHorizontal: 10,
    },
    syncHint: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: 6,
        textAlign: 'center',
    },
    syncSubHintRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        gap: 6,
    },
    syncSubHint: {
        ...TYPOGRAPHY.caption,
    },
    syncSubHintSeparator: {
        color: COLORS.textSecondary,
        ...TYPOGRAPHY.captionStrong,
    },
    syncVisitsHint: {
        color: COLORS.primary,
    },
    syncOrdersHint: {
        color: COLORS.warning,
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    editIconButton: {
        width: 30,
        height: 30,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.mutedBg,
    },
    primaryButton: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.sm,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 10,
    },
    primaryButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    logoutButton: {
        backgroundColor: COLORS.danger,
        borderRadius: RADIUS.sm,
        paddingVertical: 13,
        alignItems: 'center',
        marginTop: 8,
    },
    logoutButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
});

export default ProfileScreen;
