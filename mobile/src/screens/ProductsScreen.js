import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    RefreshControl,
    TextInput,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { productService } from '../services/api';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';

export function ProductsScreen() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [categories, setCategories] = useState(['All']);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    useEffect(() => {
        loadProducts(1, true);
    }, []);

    const loadProducts = async (pageNum = 1, reset = false) => {
        if (pageNum === 1) setLoading(true);
        setError('');
        try {
            const response = await productService.getProducts({
                limit: 50,
                page: pageNum,
                category: selectedCategory !== 'All' ? selectedCategory : undefined
            });

            const newProducts = response.data.data || [];

            if (reset) {
                setProducts(newProducts);
                // Extract unique categories
                const cats = ['All', ...new Set(newProducts.map(p => p.category).filter(Boolean))];
                setCategories(cats);
            } else {
                setProducts(prev => [...prev, ...newProducts]);
            }

            setHasMore(newProducts.length === 50);
            setPage(pageNum);
        } catch (err) {
            setError('Failed to load products');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadProducts(1, true);
        setRefreshing(false);
    };

    const handleLoadMore = () => {
        if (hasMore && !loading && !refreshing) {
            loadProducts(page + 1, false);
        }
    };

    // Memoized filtered products for performance
    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesSearch =
                product.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                product.productCode?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesCategory =
                selectedCategory === 'All' || product.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });
    }, [products, searchQuery, selectedCategory]);

    const renderProductItem = ({ item }) => (
        <AppCard style={styles.productCard}>
            <View style={styles.productHeader}>
                <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>
                        {item.productName}
                    </Text>
                    <Text style={styles.productCode}>{item.productCode}</Text>
                </View>
                <View style={styles.priceContainer}>
                    <Text style={styles.price}>₹ {item.sellingPrice}</Text>
                    <Text style={[styles.quantity, item.quantity < 10 && styles.lowStock]}>
                        {item.quantity} in stock
                    </Text>
                </View>
            </View>
            {item.description && (
                <Text style={styles.description} numberOfLines={1}>
                    {item.description}
                </Text>
            )}
            <View style={styles.footer}>
                <Text style={styles.category}>{item.category}</Text>
                <Text style={styles.discount}>Mark: {item.sellingPrice - item.basePrice}</Text>
            </View>
        </AppCard>
    );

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
                    placeholder="Search products..."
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
                style={styles.categoryContainer}
                contentContainerStyle={styles.categoryContent}
            >
                {categories.map(cat => (
                    <TouchableOpacity
                        key={cat}
                        style={[
                            styles.categoryChip,
                            selectedCategory === cat && styles.categoryChipActive
                        ]}
                        onPress={() => {
                            setSelectedCategory(cat);
                            setPage(1);
                            loadProducts(1, true);
                        }}
                    >
                        <Text style={[
                            styles.categoryChipText,
                            selectedCategory === cat && styles.categoryChipTextActive
                        ]}>
                            {cat}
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
                data={filteredProducts}
                renderItem={renderProductItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContainer}
                ListHeaderComponent={renderListHeader}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                numColumns={1}
                initialNumToRender={20}
                maxToRenderPerBatch={10}
                updateCellsBatchingPeriod={50}
                removeClippedSubviews={true}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>
                        {searchQuery || selectedCategory !== 'All'
                            ? 'No products match your search'
                            : 'No products available'
                        }
                    </Text>
                }
                ListFooterComponent={renderFooter}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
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
    categoryContainer: {
        height: 44,
        marginBottom: SPACING.xs,
    },
    categoryContent: {
        paddingHorizontal: SPACING.md,
        paddingVertical: 0,
        alignItems: 'center',
        gap: SPACING.sm,
    },
    categoryChip: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        minHeight: 32,
        justifyContent: 'center',
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    categoryChipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    categoryChipText: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
        fontWeight: '500',
    },
    categoryChipTextActive: {
        color: COLORS.card,
    },
    listContainer: {
        paddingBottom: SPACING.md,
    },
    listHeader: {
        paddingBottom: SPACING.xs,
    },
    productCard: {
        marginHorizontal: SPACING.md,
        marginBottom: SPACING.md,
        padding: SPACING.md,
    },
    productHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.sm,
    },
    productInfo: {
        flex: 1,
        marginRight: SPACING.md,
    },
    productName: {
        fontSize: TYPOGRAPHY.body.fontSize,
        fontWeight: '600',
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    productCode: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
    },
    priceContainer: {
        alignItems: 'flex-end',
    },
    price: {
        fontSize: TYPOGRAPHY.body.fontSize,
        fontWeight: '700',
        color: COLORS.primary,
    },
    quantity: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.success,
        marginTop: SPACING.xs,
    },
    lowStock: {
        color: COLORS.warning,
    },
    description: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
        marginBottom: SPACING.sm,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: SPACING.sm,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    category: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.textMuted,
        fontWeight: '500',
    },
    discount: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.success,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: SPACING.xl * 2,
        fontSize: TYPOGRAPHY.body.fontSize,
        color: COLORS.textMuted,
    },
    footerLoader: {
        paddingVertical: SPACING.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default ProductsScreen;
