import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '../services/api';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function OrderDetailScreen({ route, navigation }) {
    const { orderId } = route.params || {};
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [updatingStatus, setUpdatingStatus] = useState(false);

    useEffect(() => {
        if (orderId) {
            loadOrder();
        }
    }, [orderId]);

    const loadOrder = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await orderService.getOrder(orderId);
            setOrder(response.data?.data || null);
        } catch (loadError) {
            setError('Failed to load order details');
        } finally {
            setLoading(false);
        }
    };

    const isEditable = order?.orderStatus !== 'cancelled';

    const handleCancelOrder = () => {
        if (!orderId) return;

        Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
            { text: 'No', style: 'cancel' },
            {
                text: 'Yes',
                onPress: async () => {
                    setUpdatingStatus(true);
                    try {
                        await orderService.updateOrder(orderId, { orderStatus: 'cancelled' });
                        await loadOrder();
                        Alert.alert('Success', 'Order cancelled successfully');
                    } catch (statusError) {
                        Alert.alert('Error', statusError.response?.data?.message || 'Failed to cancel order');
                    } finally {
                        setUpdatingStatus(false);
                    }
                },
            },
        ]);
    };

    const handleEditOrder = () => {
        navigation.navigate('OrderEdit', { orderId });
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.error}>{error}</Text>
            </View>
        );
    }

    if (!order) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.emptyText}>Order not found</Text>
            </View>
        );
    }

    const subtotalValue = Number(order.subtotal || 0);
    const discountValue = Number(order.discount || 0);

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <AppCard style={styles.card}>
                <Text style={styles.heading}>Order #{order.orderNumber}</Text>
                <Text style={styles.meta}>Status: {order.orderStatus || '-'}</Text>
                <Text style={styles.meta}>Payment: {order.paymentStatus || '-'}</Text>
                <Text style={styles.meta}>Payment Method: {(order.paymentMethod || '-').toUpperCase()}</Text>
                <Text style={styles.meta}>Shop: {order.shop?.shopName || '-'}</Text>
                <Text style={styles.meta}>
                    Date: {order.createdAt ? new Date(order.createdAt).toLocaleString() : '-'}
                </Text>
            </AppCard>

            <AppCard style={styles.card}>
                <Text style={styles.sectionTitle}>Products</Text>
                {(order.products || []).map((item, index) => (
                    <View key={`${item.product?._id || index}-${index}`} style={styles.productRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.productName}>{item.product?.productName || 'Product'}</Text>
                            <Text style={styles.productMeta}>
                                Qty: {item.quantity} × ₹ {item.unitPrice}
                            </Text>
                            <Text style={styles.productMeta}>
                                Discount: {Number(item.discountPercentage || 0).toFixed(2)}% (₹ {Number(item.discountAmount || 0).toFixed(2)})
                            </Text>
                        </View>
                        <Text style={styles.productTotal}>₹ {Number(item.total || 0).toFixed(2)}</Text>
                    </View>
                ))}
            </AppCard>

            <AppCard style={styles.card}>
                <Text style={styles.sectionTitle}>Summary</Text>
                <Text style={styles.meta}>Subtotal: ₹ {subtotalValue.toFixed(2)}</Text>
                <Text style={styles.meta}>Tax: ₹ {Number(order.tax || 0).toFixed(2)}</Text>
                <Text style={styles.meta}>Discount: ₹ {discountValue.toFixed(2)}</Text>
                <Text style={styles.total}>Total: ₹ {Number(order.total || 0).toFixed(2)}</Text>
            </AppCard>

            {isEditable && (
                <View style={styles.actionButtons}>
                    <AppButton
                        title="Edit Order"
                        icon={<Ionicons name="pencil" size={16} color={COLORS.card} />}
                        onPress={handleEditOrder}
                        disabled={updatingStatus}
                        variant="primary"
                        style={styles.editButton}
                        textStyle={styles.editButtonText}
                    />
                    <AppButton
                        title="Cancel Order"
                        icon={<Ionicons name="trash" size={16} color={COLORS.card} />}
                        onPress={handleCancelOrder}
                        loading={updatingStatus}
                        disabled={updatingStatus}
                        variant="danger"
                        style={styles.deleteButton}
                        textStyle={styles.deleteButtonText}
                    />
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        padding: SPACING.md,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    card: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 14,
        marginBottom: 12,
        ...SHADOW,
    },
    heading: {
        ...TYPOGRAPHY.screenTitle,
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    sectionTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: 10,
    },
    meta: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    productRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
        paddingVertical: 8,
    },
    productName: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
    },
    productMeta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    productTotal: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
    },
    total: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginTop: 8,
    },
    actionButtons: {
        paddingHorizontal: 12,
        paddingBottom: 20,
        gap: 8,
    },
    editButton: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.sm,
        paddingVertical: 12,
        alignItems: 'center',
    },
    editButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    deleteButton: {
        backgroundColor: COLORS.danger,
        borderRadius: RADIUS.sm,
        paddingVertical: 12,
        alignItems: 'center',
    },
    deleteButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    error: {
        color: COLORS.errorText,
    },
    emptyText: {
        color: COLORS.textSecondary,
    },
});

export default OrderDetailScreen;
