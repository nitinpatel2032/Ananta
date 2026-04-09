import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    TextInput,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { orderService } from '../services/api';
import { useAuthStore } from '../services/storeService';
import { hasAnyPermission, MOBILE_PERMISSIONS } from '../utils/permissions';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY, SHADOWS } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';

const ORDER_STATUSES = ['All', 'confirmed', 'cancelled'];

export function OrdersScreen({ navigation }) {
    const { user } = useAuthStore();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const userPermissions = user?.role?.permissions || [];
    const canCreateOrder = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.CREATE_ORDER,
    ]);

    useFocusEffect(
        useCallback(() => {
            loadOrders(1, true);
        }, [])
    );

    const loadOrders = async (pageNum = 1, reset = false) => {
        if (pageNum === 1) setLoading(true);
        setError('');
        try {
            const params = {
                limit: 50,
                page: pageNum,
            };
            if (selectedStatus !== 'All') {
                params.status = selectedStatus;
            }

            const response = await orderService.getOrders(params);
            const newOrders = response.data?.data || [];

            if (reset) {
                setOrders(newOrders);
            } else {
                setOrders(prev => [...prev, ...newOrders]);
            }

            setHasMore(newOrders.length === 50);
            setPage(pageNum);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load orders');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadOrders(1, true);
        setRefreshing(false);
    };

    const handleLoadMore = () => {
        if (hasMore && !loading && !refreshing) {
            loadOrders(page + 1, false);
        }
    };

    // Memoized filtered orders for performance
    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            const matchesSearch =
                (order.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (order.shop?.shopName?.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesStatus =
                selectedStatus === 'All' || order.orderStatus === selectedStatus;

            return matchesSearch && matchesStatus;
        });
    }, [orders, searchQuery, selectedStatus]);

    const renderOrderItem = ({ item }) => {
        return (
            <AppCard style={styles.orderCard}>
                <TouchableOpacity onPress={() => navigation.navigate('OrderDetail', { orderId: item._id })}>
                    <View style={styles.orderHeader}>
                        <Text style={styles.orderNumber}>{item.orderNumber || 'Order'}</Text>
                        <Text style={[styles.status, { backgroundColor: getStatusBgColor(item.orderStatus) }]}>
                            {item.orderStatus || 'unknown'}
                        </Text>
                    </View>
                    <Text style={styles.shopName}>{item.shop?.shopName || 'Unknown shop'}</Text>
                    <View style={styles.orderFooter}>
                        <Text style={styles.amount}>₹ {Number(item.total || 0).toFixed(2)}</Text>
                        <Text style={styles.items}>{(item.products || []).length} items</Text>
                    </View>
                </TouchableOpacity>
            </AppCard>
        );
    };

    const getStatusBgColor = (status) => {
        const colors = {
            confirmed: COLORS.success,
            cancelled: COLORS.danger,
        };
        return colors[status] || COLORS.primary;
    };

    const renderFooter = () => {
        if (!loading || page === 1) return null;
        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator color={COLORS.primary} />
            </View>
        );
    };

    const renderListHeader = () => (
        <View style={styles.listHeader}>
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={18} color={COLORS.textMuted} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search orders..."
                    placeholderTextColor={COLORS.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.statusContainer}
                contentContainerStyle={styles.statusContent}
            >
                {ORDER_STATUSES.map(status => (
                    <TouchableOpacity
                        key={status}
                        style={[
                            styles.statusChip,
                            selectedStatus === status && styles.statusChipActive
                        ]}
                        onPress={() => {
                            setSelectedStatus(status);
                            setPage(1);
                            loadOrders(1, true);
                        }}
                    >
                        <Text style={[
                            styles.statusChipText,
                            selectedStatus === status && styles.statusChipTextActive
                        ]}>
                            {status}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );

    if (loading && page === 1 && !refreshing) {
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
                data={filteredOrders}
                renderItem={renderOrderItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContainer}
                ListHeaderComponent={renderListHeader}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                initialNumToRender={15}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={50}
                removeClippedSubviews={true}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>
                        {searchQuery || selectedStatus !== 'All'
                            ? 'No orders match your search'
                            : 'No orders yet'
                        }
                    </Text>
                }
                ListFooterComponent={renderFooter}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
            />

            {canCreateOrder && (
                <TouchableOpacity
                    style={styles.fab}
                    onPress={() => navigation.navigate('CreateOrder')}
                >
                    <Text style={styles.fabText}>+</Text>
                </TouchableOpacity>
            )}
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
        justifyContent: 'center',
        alignItems: 'center',
    },
    error: {
        color: COLORS.errorText,
        padding: SPACING.md,
        textAlign: 'center',
        fontSize: TYPOGRAPHY.caption.fontSize,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: SPACING.md,
        marginTop: SPACING.sm,
        marginBottom: SPACING.xs,
        paddingHorizontal: SPACING.md,
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        height: 44,
        ...SHADOWS.subtle,
    },
    searchIcon: {
        marginRight: SPACING.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: TYPOGRAPHY.body.fontSize,
        color: COLORS.textPrimary,
    },
    statusContainer: {
        height: 44,
        marginBottom: SPACING.xs,
    },
    statusContent: {
        paddingHorizontal: SPACING.md,
        paddingVertical: 0,
        alignItems: 'center',
        gap: SPACING.sm,
    },
    statusChip: {
        paddingHorizontal: SPACING.md,
        paddingVertical: 4,
        minHeight: 32,
        justifyContent: 'center',
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    statusChipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    statusChipText: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
        fontWeight: '500',
    },
    statusChipTextActive: {
        color: COLORS.card,
    },
    listContainer: {
        paddingBottom: SPACING.md,
    },
    listHeader: {
        paddingBottom: SPACING.xs,
    },
    orderCard: {
        marginHorizontal: SPACING.md,
        marginBottom: SPACING.xs,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.sm,
    },
    orderNumber: {
        fontSize: TYPOGRAPHY.body.fontSize,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    status: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.card,
        paddingHorizontal: SPACING.sm,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.sm,
        overflow: 'hidden',
        fontWeight: '500',
    },
    shopName: {
        fontSize: TYPOGRAPHY.body.fontSize,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    orderFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        paddingTop: SPACING.sm,
    },
    amount: {
        fontSize: TYPOGRAPHY.body.fontSize,
        fontWeight: '700',
        color: COLORS.primary,
    },
    items: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: SPACING.xl * 2,
        fontSize: TYPOGRAPHY.body.fontSize,
        color: COLORS.textMuted,
    },
    fab: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        backgroundColor: COLORS.primary,
        width: 60,
        height: 60,
        borderRadius: RADIUS.pill,
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOWS.medium,
    },
    fabText: {
        fontSize: 32,
        fontWeight: '300',
        color: COLORS.card,
    },
    footerLoader: {
        paddingVertical: SPACING.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default OrdersScreen;
