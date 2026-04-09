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
import { useFormStore } from '../stores/formStore';
import { ValidationSchemas, validateForm } from '../utils/validation';
import { queueOrderForSync } from '../services/offlineService';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function CreateOrderScreen({ navigation }) {
    const PAYMENT_METHODS = ['cash', 'upi', 'card'];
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
    const { getFormErrors, setFieldValue, removeForm } = useFormStore();

    React.useEffect(() => {
        return () => {
            removeForm('createOrderForm');
        };
    }, []);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [shopsResponse, productsResponse] = await Promise.all([
                shopService.getShops({ limit: 100 }),
                productService.getProducts({ limit: 200 }),
            ]);

            const fetchedShops = shopsResponse.data?.data || [];
            const fetchedProducts = productsResponse.data?.data || [];

            setShops(fetchedShops);
            setProducts(fetchedProducts);

            if (fetchedShops.length > 0) {
                setSelectedShopId(fetchedShops[0]._id);
            }
        } catch (loadError) {
            setError('Failed to load order data');
        } finally {
            setLoading(false);
        }
    };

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

    const submitOrder = async () => {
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

        const orderPayload = {
            shop: selectedShopId,
            products: selectedItems,
            paymentStatus,
            paymentMethod: paymentStatus === 'paid' ? paymentMethod : undefined,
        };

        const { isValid, errors: validationErrors } = validateForm(orderPayload, ValidationSchemas.createOrder);
        if (!isValid) {
            if (validationErrors.shop) {
                Alert.alert('Validation Error', validationErrors.shop);
            } else if (validationErrors.products) {
                Alert.alert('Validation Error', validationErrors.products);
            } else if (validationErrors.paymentStatus) {
                Alert.alert('Validation Error', validationErrors.paymentStatus);
            } else if (validationErrors.paymentMethod) {
                Alert.alert('Validation Error', validationErrors.paymentMethod);
            }
            return;
        }

        setSubmitting(true);

        try {
            await orderService.createOrder(orderPayload);

            Alert.alert('Success', 'Order created successfully', [
                {
                    text: 'OK',
                    onPress: () => navigation.goBack(),
                },
            ]);
        } catch (submitError) {
            // Display API validation errors if backend validation fails
            if (submitError.response?.data?.errors) {
                const errors = submitError.response.data.errors;
                errors.forEach(err => {
                    setFieldValue('createOrderForm', err.field, selectedProducts[err.field], err.message);
                });
                Alert.alert('Validation Error', submitError.response.data.message || 'Please check the form');
                setSubmitting(false);
                return;
            }

            const statusCode = submitError.response?.status;
            const shouldQueueOffline = Boolean(submitError.request) || statusCode >= 500;

            if (shouldQueueOffline) {
                try {
                    await queueOrderForSync(orderPayload);
                    Alert.alert('Queued Offline', 'Server unavailable. Order queued for auto-sync.', [
                        {
                            text: 'OK',
                            onPress: () => navigation.goBack(),
                        },
                    ]);
                    return;
                } catch (queueError) {
                    Alert.alert('Error', queueError.message || 'Failed to queue order offline');
                    return;
                }
            }

            Alert.alert('Error', submitError.response?.data?.message || 'Failed to create order');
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

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {error ? <Text style={styles.error}>{error}</Text> : null}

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
                                <Text style={styles.lineSummaryText}>
                                    Line Total: ₹ {lineTotal.toFixed(2)}
                                </Text>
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
                title="Submit Order"
                onPress={submitOrder}
                loading={submitting}
                style={styles.submitButton}
                textStyle={styles.submitButtonText}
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
        paddingBottom: 24,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
        marginBottom: 10,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: COLORS.card,
    },
    chipSelected: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    chipText: {
        color: COLORS.textPrimary,
    },
    chipTextSelected: {
        color: COLORS.card,
        ...TYPOGRAPHY.bodyStrong,
    },
    productRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
    },
    productInfo: {
        flex: 1,
        paddingRight: 10,
    },
    productName: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
    },
    productPrice: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginTop: 2,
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
    },
    qtyButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    qtyButtonText: {
        color: COLORS.card,
        ...TYPOGRAPHY.screenTitle,
    },
    qtyValue: {
        width: 34,
        textAlign: 'center',
        ...TYPOGRAPHY.bodyStrong,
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
        ...SHADOW,
    },
    summaryText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    submitButton: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.md,
        padding: 14,
        alignItems: 'center',
    },
    submitButtonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    error: {
        backgroundColor: COLORS.errorBg,
        color: COLORS.errorText,
        padding: SPACING.sm,
        marginBottom: 10,
        borderRadius: RADIUS.sm,
    },
});

export default CreateOrderScreen;
