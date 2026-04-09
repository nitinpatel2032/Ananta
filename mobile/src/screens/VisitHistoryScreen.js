import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { visitService } from '../services/api';
import { useAuthStore } from '../services/storeService';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';

export function VisitHistoryScreen() {
    const { user } = useAuthStore();
    const [visits, setVisits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    useFocusEffect(
        useCallback(() => {
            loadVisits();
        }, [user?._id])
    );

    const loadVisits = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await visitService.getVisits({
                employee: user?._id,
                limit: 100,
            });
            setVisits(response.data?.data || []);
        } catch (loadError) {
            setError('Failed to load visit history');
            setVisits([]);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadVisits();
        setRefreshing(false);
    };

    const renderVisit = ({ item }) => (
        <AppCard style={styles.card}>
            {(() => {
                const checkoutTime =
                    item.checkOutTime ||
                    (item.visitStatus === 'completed' ? item.checkInTime : null);

                return (
                    <>
                        <Text style={styles.shopName}>{item.shop?.shopName || 'Shop Visit'}</Text>
                        <Text style={styles.meta}>
                            Check-in: {item.checkInTime ? new Date(item.checkInTime).toLocaleString() : '-'}
                        </Text>
                        <Text style={styles.meta}>
                            Check-out: {checkoutTime ? new Date(checkoutTime).toLocaleString() : '-'}
                        </Text>
                        <Text style={styles.meta}>Status: {item.visitStatus || '-'}</Text>
                        {item.notes ? <Text style={styles.notes}>Notes: {item.notes}</Text> : null}
                    </>
                );
            })()}
        </AppCard>
    );

    if (loading && !refreshing) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <FlatList
                data={visits}
                renderItem={renderVisit}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContainer}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                ListEmptyComponent={
                    <Text style={styles.emptyText}>No visit history found</Text>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    listContainer: {
        padding: SPACING.md,
    },
    card: {
        padding: SPACING.md,
        marginBottom: SPACING.sm,
    },
    shopName: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    meta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: 4,
    },
    notes: {
        marginTop: 6,
        ...TYPOGRAPHY.caption,
        color: COLORS.textPrimary,
    },
    error: {
        backgroundColor: COLORS.errorBg,
        color: COLORS.errorText,
        padding: SPACING.sm,
        margin: SPACING.sm,
        borderRadius: RADIUS.sm,
    },
    emptyText: {
        textAlign: 'center',
        color: COLORS.textMuted,
        marginTop: 50,
    },
});

export default VisitHistoryScreen;
