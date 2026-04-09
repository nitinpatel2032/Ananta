import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    TextInput,
} from 'react-native';
import { orderService, productService, shopService } from '../services/api';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function OrderEditScreen({ route, navigation }) {
    const PAYMENT_METHODS = ['cash', 'upi', 'card'];
    const { orderId } = route.params || {};
    const [order, setOrder] = useState(null);
    const [shops, setShops] = useState([]);
    const [products, setProducts] = useState([]);
    const [productSearch, setProductSearch] = useState('');
    const [selectedShopId, setSelectedShopId] = useState('');
    const [selectedProducts, setSelectedProducts] = useState({});
    const [paymentStatus, setPaymentStatus] = useState('pending');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (orderId) {
            loadOrderData();
        }
    }, [orderId]);

    const loadOrderData = async () => {
        setLoading(true);
        setError('');
        try {
            const [orderResponse, shopsResponse, productsResponse] = await Promise.all([
                orderService.getOrder(orderId),
                shopService.getShops({ limit: 100 }),
                productService.getProducts({ limit: 200 }),
            ]);

            const fetchedOrder = orderResponse.data?.data;
            const fetchedShops = shopsResponse.data?.data || [];
            const fetchedProducts = productsResponse.data?.data || [];

            setOrder(fetchedOrder);
            setShops(fetchedShops);
            setProducts(fetchedProducts);

            if (fetchedOrder) {
                setSelectedShopId(fetchedOrder.shop?._id || '');
                setPaymentStatus(fetchedOrder.paymentStatus || 'pending');
                setPaymentMethod(fetchedOrder.paymentMethod || 'cash');

                // Populate selected products from order
                const productsMap = {};
                fetchedOrder.products?.forEach((item) => {
                    productsMap[item.product?._id] = {
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        discountPercentage: item.discountPercentage || 0,
                    };
                });
                setSelectedProducts(productsMap);
            }
        } catch (loadError) {
            setError('Failed to load order data');
        } finally {
            setLoading(false);
        }
    };

    const isEditable = order?.orderStatus !== 'cancelled';

    if (!isEditable && order) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.error}>Cannot edit cancelled orders</Text>
                <AppButton title="Go Back" onPress={() => navigation.goBack()} style={styles.button} textStyle={styles.buttonText} />
            </View>
        );
    }

    const incrementProduct = (productId) => {
        const currentQuantity = selectedProducts[productId]?.quantity || 0;
        const product = products.find((item) => item._id === productId);
        const unitPrice = product?.sellingPrice || 0;

        setSelectedProducts((prev) => ({
            ...prev,
            [productId]: {
                quantity: currentQuantity + 1,
                unitPrice,
                discountPercentage: prev[productId]?.discountPercentage || 0,
            },
        }));
    };

    const decrementProduct = (productId) => {
        const currentQuantity = selectedProducts[productId]?.quantity || 0;
        if (currentQuantity <= 1) {
            const nextProducts = { ...selectedProducts };
            delete nextProducts[productId];
            setSelectedProducts(nextProducts);
            return;
        }

        setSelectedProducts((prev) => ({
            ...prev,
            [productId]: {
                ...prev[productId],
                quantity: currentQuantity - 1,
            },
        }));
    };

    const setProductQuantity = (productId, quantityText) => {
        const parsed = parseInt(quantityText, 10);
        const nextQuantity = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);

        if (nextQuantity === 0) {
            setSelectedProducts((prev) => {
                const nextProducts = { ...prev };
                delete nextProducts[productId];
                return nextProducts;
            });
            return;
        }

        const product = products.find((item) => item._id === productId);
        const unitPrice = product?.sellingPrice || 0;

        setSelectedProducts((prev) => ({
            ...prev,
            [productId]: {
                quantity: nextQuantity,
                unitPrice,
                discountPercentage: prev[productId]?.discountPercentage || 0,
            },
        }));
    };

    const setProductDiscount = (productId, discountText) => {
        const parsed = Number(discountText);
        const safeDiscount = Number.isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed));

        setSelectedProducts((prev) => {
            if (!prev[productId]) return prev;
            return {
                ...prev,
                [productId]: {
                    ...prev[productId],
                    discountPercentage: safeDiscount,
                },
            };
        });
    };

    const removeProduct = (productId) => {
        setSelectedProducts((prev) => {
            const nextProducts = { ...prev };
            delete nextProducts[productId];
            return nextProducts;
        });
    };

    const addProductToOrder = (product) => {
        if (!product?._id) return;

        setSelectedProducts((prev) => ({
            ...prev,
            [product._id]: {
                quantity: prev[product._id]?.quantity || 1,
                unitPrice: product.sellingPrice || 0,
                discountPercentage: prev[product._id]?.discountPercentage || 0,
            },
        }));

        setProductSearch('');
    };

    const filteredProducts = useMemo(() => {
        const query = productSearch.trim().toLowerCase();
        if (!query) {
            return [];
        }

        return products
            .filter((product) => !selectedProducts[product._id])
            .filter((product) => product.productName?.toLowerCase().includes(query))
            .slice(0, 12);
    }, [productSearch, products, selectedProducts]);

    const selectedItems = useMemo(
        () =>
            Object.entries(selectedProducts)
                .filter(([, value]) => value.quantity > 0)
                .map(([productId, value]) => ({
                    lineAmount: Number(value.unitPrice || 0) * Number(value.quantity || 0),
                    lineDiscountPercentage: Number(value.discountPercentage || 0),
                    product: productId,
                    quantity: value.quantity,
                    unitPrice: value.unitPrice,
                    discountPercentage: Number(value.discountPercentage || 0),
                }))
                .map((item) => {
                    const discountAmount = Number(
                        ((item.lineAmount * Math.min(100, Math.max(0, item.lineDiscountPercentage))) / 100).toFixed(2)
                    );
                    const total = Number((item.lineAmount - discountAmount).toFixed(2));
                    return {
                        product: item.product,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        discountPercentage: item.discountPercentage,
                        discountAmount,
                        total,
                    };
                }),
        [selectedProducts]
    );

    const totalAmount = useMemo(() => {
        return selectedItems.reduce((sum, item) => {
            const lineAmount = Number(item.unitPrice || 0) * Number(item.quantity || 0);
            return sum + lineAmount;
        }, 0);
    }, [selectedItems]);

    const discountAmount = useMemo(() => {
        return Number(
            selectedItems
                .reduce((sum, item) => {
                    const lineAmount = Number(item.unitPrice || 0) * Number(item.quantity || 0);
                    const lineDiscount = Math.min(100, Math.max(0, Number(item.discountPercentage || 0)));
                    return sum + (lineAmount * lineDiscount) / 100;
                }, 0)
                .toFixed(2)
        );
    }, [selectedItems]);

    const finalTotal = useMemo(
        () => Number((totalAmount - discountAmount).toFixed(2)),
        [totalAmount, discountAmount]
    );

    const updateOrder = async () => {
        if (!selectedShopId) {
            Alert.alert('Validation', 'Please select a shop');
            return;
        }

        if (selectedItems.length === 0) {
            Alert.alert('Validation', 'Please add at least one product');
            return;
        }

        if (paymentStatus === 'paid' && !paymentMethod) {
            Alert.alert('Validation', 'Please select payment method');
            return;
        }

        setSubmitting(true);
        try {
            await orderService.updateOrder(orderId, {
                shop: selectedShopId,
                products: selectedItems,
                paymentStatus,
                paymentMethod: paymentStatus === 'paid' ? paymentMethod : undefined,
            });

            Alert.alert('Success', 'Order updated successfully', [
                {
                    text: 'OK',
                    onPress: () => navigation.goBack(),
                },
            ]);
        } catch (updateError) {
            Alert.alert(
                'Error',
                updateError.response?.data?.message || 'Failed to update order'
            );
        } finally {
            setSubmitting(false);
        }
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
                <AppButton title="Retry" onPress={loadOrderData} style={styles.button} textStyle={styles.buttonText} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.header}>
                <Text style={styles.headerText}>Edit Order #{order?.orderNumber}</Text>
                <Text style={styles.statusBadge}>{order?.orderStatus?.toUpperCase()}</Text>
            </View>

            <AppCard style={styles.card}>
                <Text style={styles.cardTitle}>Select Shop</Text>
                <View style={styles.chipsContainer}>
                    {shops.map((shop) => {
                        const selected = shop._id === selectedShopId;
                        return (
                            <TouchableOpacity
                                key={shop._id}
                                style={[styles.chip, selected && styles.chipSelected]}
                                onPress={() => setSelectedShopId(shop._id)}
                            >
                                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                                    {shop.shopName}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </AppCard>

            <AppCard style={styles.card}>
                <Text style={styles.cardTitle}>Add Products</Text>
                <TextInput
                    style={styles.searchInput}
                    value={productSearch}
                    onChangeText={setProductSearch}
                    placeholder="Search product to add"
                    placeholderTextColor={COLORS.textMuted}
                    autoCorrect={false}
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                />

                {productSearch.trim().length > 0 && filteredProducts.length === 0 ? (
                    <Text style={styles.searchEmptyText}>No matching products</Text>
                ) : null}

                {filteredProducts.map((product) => (
                    <View key={product._id} style={styles.searchResultRow}>
                        <View style={styles.productInfo}>
                            <Text style={styles.productName}>{product.productName}</Text>
                            <Text style={styles.productPrice}>₹ {product.sellingPrice || 0}</Text>
                        </View>
                        <TouchableOpacity style={styles.addProductButton} onPress={() => addProductToOrder(product)}>
                            <Text style={styles.addProductButtonText}>Add</Text>
                        </TouchableOpacity>
                    </View>
                ))}

                <Text style={styles.selectedTitle}>Selected Products</Text>
                {selectedItems.length === 0 ? (
                    <Text style={styles.searchEmptyText}>Search and add products to build this order</Text>
                ) : null}

                {selectedItems.map((item) => {
                    const product = products.find((entry) => entry._id === item.product);
                    const quantity = selectedProducts[item.product]?.quantity || 0;
                    const lineAmount = Number(item.unitPrice || 0) * Number(item.quantity || 0);
                    const lineDiscountPercentage = Number(selectedProducts[item.product]?.discountPercentage || 0);
                    const lineDiscountAmount = (lineAmount * lineDiscountPercentage) / 100;
                    const lineTotal = lineAmount - lineDiscountAmount;

                    return (
                        <View key={item.product} style={styles.productRow}>
                            <View style={styles.productInfo}>
                                <Text style={styles.productName}>{product?.productName || 'Product'}</Text>
                                <Text style={styles.productPrice}>₹ {item.unitPrice || 0}</Text>
                                <Text style={styles.lineSummaryText}>Line Total: ₹ {lineTotal.toFixed(2)}</Text>
                            </View>

                            <View style={styles.productControlsBlock}>
                                <View style={styles.qtyControls}>
                                    <TouchableOpacity style={styles.qtyButton} onPress={() => decrementProduct(item.product)}>
                                        <Text style={styles.qtyButtonText}>-</Text>
                                    </TouchableOpacity>
                                    <TextInput
                                        style={styles.qtyInput}
                                        value={String(quantity)}
                                        onChangeText={(text) => setProductQuantity(item.product, text.replace(/[^0-9]/g, ''))}
                                        keyboardType="number-pad"
                                        textAlign="center"
                                        autoCorrect={false}
                                        autoComplete="off"
                                        textContentType="none"
                                        importantForAutofill="no"
                                    />
                                    <TouchableOpacity style={styles.qtyButton} onPress={() => incrementProduct(item.product)}>
                                        <Text style={styles.qtyButtonText}>+</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.discountInputRow}>
                                    <Text style={styles.discountLabel}>Disc %</Text>
                                    <TextInput
                                        style={styles.lineDiscountInput}
                                        value={String(lineDiscountPercentage)}
                                        onChangeText={(text) => setProductDiscount(item.product, text.replace(/[^0-9.]/g, ''))}
                                        keyboardType="decimal-pad"
                                        textAlign="center"
                                        autoCorrect={false}
                                        autoComplete="off"
                                        textContentType="none"
                                        importantForAutofill="no"
                                    />
                                    {quantity > 1 ? (
                                        <TouchableOpacity
                                            style={styles.removeProductButton}
                                            onPress={() => removeProduct(item.product)}
                                        >
                                            <Text style={styles.removeProductButtonText}>Remove</Text>
                                        </TouchableOpacity>
                                    ) : null}
                                </View>
                            </View>
                        </View>
                    );
                })}
            </AppCard>

            <AppCard style={styles.card}>
                <Text style={styles.cardTitle}>Payment</Text>
                <View style={styles.paymentToggleRow}>
                    <TouchableOpacity
                        style={[styles.chip, paymentStatus === 'pending' && styles.chipSelected]}
                        onPress={() => setPaymentStatus('pending')}
                    >
                        <Text style={[styles.chipText, paymentStatus === 'pending' && styles.chipTextSelected]}>
                            Not Done
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.chip, paymentStatus === 'paid' && styles.chipSelected]}
                        onPress={() => setPaymentStatus('paid')}
                    >
                        <Text style={[styles.chipText, paymentStatus === 'paid' && styles.chipTextSelected]}>
                            Done
                        </Text>
                    </TouchableOpacity>
                </View>

                {paymentStatus === 'paid' && (
                    <View style={styles.paymentMethodsRow}>
                        {PAYMENT_METHODS.map((method) => {
                            const selected = paymentMethod === method;
                            return (
                                <TouchableOpacity
                                    key={method}
                                    style={[styles.chip, selected && styles.chipSelected]}
                                    onPress={() => setPaymentMethod(method)}
                                >
                                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                                        {method.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </AppCard>

            <AppCard style={styles.summaryCard}>
                <Text style={styles.summaryText}>Items: {selectedItems.length}</Text>
                <Text style={styles.summaryText}>Subtotal: ₹ {totalAmount.toFixed(2)}</Text>
                <Text style={styles.summaryText}>Discount: ₹ {discountAmount.toFixed(2)}</Text>
                <Text style={styles.summaryText}>Total: ₹ {finalTotal.toFixed(2)}</Text>
            </AppCard>

            <AppButton
                title="Update Order"
                onPress={updateOrder}
                loading={submitting}
                style={styles.submitButton}
                textStyle={styles.submitButtonText}
            />

            <AppButton
                title="Cancel Edit"
                variant="secondary"
                style={styles.cancelButton}
                textStyle={styles.cancelButtonText}
                onPress={() => navigation.goBack()}
                disabled={submitting}
            />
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
        paddingBottom: 20,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    headerText: {
        ...TYPOGRAPHY.screenTitle,
        color: COLORS.textPrimary,
    },
    statusBadge: {
        backgroundColor: COLORS.warning,
        color: COLORS.card,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        ...TYPOGRAPHY.captionStrong,
    },
    card: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 14,
        marginBottom: 12,
        ...SHADOW,
    },
    cardTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: 12,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.divider,
        marginBottom: 8,
    },
    chipSelected: {
        backgroundColor: COLORS.primary,
    },
    chipText: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
    },
    chipTextSelected: {
        color: COLORS.card,
    },
    productRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
        paddingVertical: 12,
    },
    productInfo: {
        flex: 1,
    },
    productName: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    productPrice: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    lineSummaryText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    productControlsBlock: {
        alignItems: 'flex-end',
    },
    qtyControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    qtyButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: COLORS.divider,
        justifyContent: 'center',
        alignItems: 'center',
    },
    qtyButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.primary,
    },
    qtyValue: {
        ...TYPOGRAPHY.bodyStrong,
        minWidth: 24,
        textAlign: 'center',
    },
    qtyInput: {
        width: 44,
        height: 34,
        marginHorizontal: 6,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.bodyStrong,
        paddingVertical: 0,
        paddingHorizontal: 4,
    },
    discountInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 6,
    },
    discountLabel: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    lineDiscountInput: {
        width: 58,
        height: 34,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
        paddingVertical: 0,
        paddingHorizontal: 4,
    },
    removeProductButton: {
        borderWidth: 1,
        borderColor: COLORS.danger,
        borderRadius: RADIUS.sm,
        paddingHorizontal: 8,
        paddingVertical: 7,
        marginLeft: 6,
    },
    removeProductButtonText: {
        ...TYPOGRAPHY.captionStrong,
        color: COLORS.danger,
    },
    searchInput: {
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: 10,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
        marginBottom: 10,
    },
    searchResultRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
    },
    addProductButton: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.sm,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    addProductButtonText: {
        ...TYPOGRAPHY.captionStrong,
        color: COLORS.card,
    },
    searchEmptyText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textMuted,
        marginBottom: 8,
    },
    selectedTitle: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginTop: 12,
        marginBottom: 6,
    },
    paymentToggleRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 8,
    },
    paymentMethodsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    summaryCard: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 14,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.primary,
        ...SHADOW,
    },
    summaryText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.primary,
        marginBottom: 4,
    },
    submitButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: 14,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        marginBottom: 8,
    },
    submitButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    cancelButton: {
        borderWidth: 2,
        borderColor: COLORS.primary,
        paddingVertical: 12,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
    },
    cancelButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.primary,
    },
    error: {
        color: COLORS.errorText,
        ...TYPOGRAPHY.body,
        marginBottom: 12,
    },
    button: {
        backgroundColor: COLORS.primary,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        marginTop: 12,
    },
    buttonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
});

export default OrderEditScreen;
