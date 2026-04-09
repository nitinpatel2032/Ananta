import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../services/storeService';
import { startLocationTracking, stopLocationTracking } from '../services/locationService';
import { hasAnyPermission, MOBILE_PERMISSIONS } from '../utils/permissions';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function DashboardScreen({ navigation }) {
    const { user } = useAuthStore();
    const userPermissions = user?.role?.permissions || [];

    const canAccessVisits = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.VIEW_VISITS,
        MOBILE_PERMISSIONS.MANAGE_VISITS,
    ]);

    const canAccessOrders = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.VIEW_ORDERS,
        MOBILE_PERMISSIONS.CREATE_ORDER,
    ]);

    const canAccessProducts = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.MANAGE_PRODUCTS,
    ]);
    const [trackingActive, setTrackingActive] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        checkTrackingStatus();
    }, []);

    const checkTrackingStatus = async () => {
        // Check if tracking is already active
        try {
            // Check AsyncStorage for tracking status
            const status = await AsyncStorage.getItem('isLocationTracking');
            setTrackingActive(status === 'true');
        } catch (error) {
            console.error('Error checking tracking status:', error);
        }
    };

    const toggleTracking = async () => {
        setLoading(true);
        try {
            if (trackingActive) {
                await stopLocationTracking();
                setTrackingActive(false);
            } else {
                const started = await startLocationTracking();
                setTrackingActive(started);
            }
        } catch (error) {
            console.error('Error toggling tracking:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.greeting}>Welcome, {user?.firstName}</Text>
                <Text style={styles.subtitle}>{user?.role?.displayName}</Text>
            </View>

            <AppCard style={styles.card}>
                <Text style={styles.cardTitle}>Location Tracking</Text>
                <Text style={styles.cardSubtitle}>
                    {trackingActive ? 'Tracking Active' : 'Tracking Inactive'}
                </Text>
                <AppButton
                    title={trackingActive ? 'Stop Tracking' : 'Start Tracking'}
                    onPress={toggleTracking}
                    loading={loading}
                    variant={trackingActive ? 'danger' : 'primary'}
                    style={styles.button}
                    textStyle={styles.buttonText}
                />
            </AppCard>

            <View style={styles.gridContainer}>
                {canAccessVisits && (
                    <TouchableOpacity
                        style={styles.gridItem}
                        onPress={() => navigation.navigate('VisitForm')}
                    >
                        <Ionicons name="location" size={22} color={COLORS.primary} style={styles.gridItemIcon} />
                        <Text style={styles.gridItemText}>Visits</Text>
                    </TouchableOpacity>
                )}
                {canAccessVisits && (
                    <TouchableOpacity
                        style={styles.gridItem}
                        onPress={() => navigation.navigate('VisitHistory')}
                    >
                        <Ionicons name="time" size={22} color={COLORS.primary} style={styles.gridItemIcon} />
                        <Text style={styles.gridItemText}>Visit History</Text>
                    </TouchableOpacity>
                )}
                {canAccessOrders && (
                    <TouchableOpacity
                        style={styles.gridItem}
                        onPress={() =>
                            navigation.getParent()?.navigate('Orders', {
                                screen: 'OrdersList',
                            })
                        }
                    >
                        <Ionicons name="cart" size={22} color={COLORS.primary} style={styles.gridItemIcon} />
                        <Text style={styles.gridItemText}>Orders</Text>
                    </TouchableOpacity>
                )}
                {canAccessProducts && (
                    <TouchableOpacity
                        style={styles.gridItem}
                        onPress={() =>
                            navigation.getParent()?.navigate('Products', {
                                screen: 'ProductsList',
                            })
                        }
                    >
                        <Ionicons name="cube" size={22} color={COLORS.primary} style={styles.gridItemIcon} />
                        <Text style={styles.gridItemText}>Products</Text>
                    </TouchableOpacity>
                )}
                {canAccessProducts && (
                    <TouchableOpacity
                        style={styles.gridItem}
                        onPress={() => navigation.navigate('Shops')}
                    >
                        <Ionicons name="storefront" size={22} color={COLORS.primary} style={styles.gridItemIcon} />
                        <Text style={styles.gridItemText}>Shops</Text>
                    </TouchableOpacity>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: SPACING.lg,
        backgroundColor: COLORS.background,
    },
    header: {
        marginBottom: SPACING.xl,
    },
    greeting: {
        ...TYPOGRAPHY.title,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    subtitle: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    card: {
        backgroundColor: COLORS.card,
        padding: SPACING.xl,
        borderRadius: RADIUS.lg,
        marginBottom: SPACING.xl,
        ...SHADOW,
    },
    cardTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    cardSubtitle: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
        marginBottom: SPACING.md,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: SPACING.xl,
    },
    gridItem: {
        width: '48%',
        backgroundColor: COLORS.card,
        padding: SPACING.xl,
        borderRadius: RADIUS.lg,
        marginBottom: SPACING.sm,
        alignItems: 'center',
        ...SHADOW,
    },
    gridItemText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        textAlign: 'center',
    },
    gridItemIcon: {
        marginBottom: 8,
    },
    button: {
        backgroundColor: COLORS.primary,
        padding: SPACING.md,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        marginBottom: SPACING.sm,
    },
    buttonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
});

export default DashboardScreen;
