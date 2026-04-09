import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
    TextInput,
    Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import { shopService } from '../services/api';
import { getCurrentLocation, getGeocodeAddress } from '../services/locationService';
import { COLORS, SPACING, RADIUS, SHADOW, TYPOGRAPHY, SHADOWS } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function ShopsScreen() {
    const [shops, setShops] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [editingShopId, setEditingShopId] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState('');
    const [capturingLocation, setCapturingLocation] = useState(false);
    const [mapPickerVisible, setMapPickerVisible] = useState(false);
    const [mapRegion, setMapRegion] = useState({
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
    });
    const [selectedMapPoint, setSelectedMapPoint] = useState(null);
    const [shopGeoLocation, setShopGeoLocation] = useState(null);
    const [formData, setFormData] = useState({
        shopName: '',
        owner: '',
        phone: '',
        email: '',
        area: '',
        status: 'active',
        notes: '',
    });

    useEffect(() => {
        loadShops();
    }, []);

    const hasValidCoordinates = (geoLocation) => {
        const coordinates = geoLocation?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length !== 2) {
            return false;
        }

        const [longitude, latitude] = coordinates;
        if (
            typeof longitude !== 'number' ||
            typeof latitude !== 'number' ||
            Number.isNaN(longitude) ||
            Number.isNaN(latitude)
        ) {
            return false;
        }

        return !(longitude === 0 && latitude === 0);
    };

    const toGeoLocation = (latitude, longitude) => ({
        type: 'Point',
        coordinates: [longitude, latitude],
    });

    const applySelectedLocation = async (latitude, longitude) => {
        const resolvedGeoLocation = toGeoLocation(latitude, longitude);
        setShopGeoLocation(resolvedGeoLocation);

        if (!formData.area?.trim()) {
            const address = await getGeocodeAddress(latitude, longitude);
            if (address) {
                setFormData((prev) => ({ ...prev, area: address }));
            }
        }

        return resolvedGeoLocation;
    };

    const loadShops = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await shopService.getShops({ limit: 200, includeInactive: true });
            setShops(response.data?.data || []);
        } catch (err) {
            setError('Failed to load shops');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadShops();
        setRefreshing(false);
    };

    const resetForm = () => {
        setFormData({
            shopName: '',
            owner: '',
            phone: '',
            email: '',
            area: '',
            status: 'active',
            notes: '',
        });
        setEditingShopId('');
        setShopGeoLocation(null);
        setShowForm(false);
    };

    const resolveShopGeoLocation = async () => {
        const hasValidExistingLocation = hasValidCoordinates(shopGeoLocation);

        if (hasValidExistingLocation) {
            return shopGeoLocation;
        }

        setCapturingLocation(true);
        try {
            const location = await getCurrentLocation();
            if (!location) {
                return null;
            }

            return await applySelectedLocation(location.latitude, location.longitude);
        } catch (geoError) {
            return null;
        } finally {
            setCapturingLocation(false);
        }
    };

    const handleOpenMapPicker = async () => {
        setCapturingLocation(true);
        try {
            let latitude = mapRegion.latitude;
            let longitude = mapRegion.longitude;

            if (hasValidCoordinates(shopGeoLocation)) {
                longitude = shopGeoLocation.coordinates[0];
                latitude = shopGeoLocation.coordinates[1];
            } else {
                const current = await getCurrentLocation();
                if (current) {
                    latitude = current.latitude;
                    longitude = current.longitude;
                }
            }

            const nextRegion = {
                latitude,
                longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
            };

            setMapRegion(nextRegion);
            setSelectedMapPoint({ latitude, longitude });
            setMapPickerVisible(true);
        } finally {
            setCapturingLocation(false);
        }
    };

    const handleConfirmMapLocation = async () => {
        const latitude = selectedMapPoint?.latitude ?? mapRegion.latitude;
        const longitude = selectedMapPoint?.longitude ?? mapRegion.longitude;

        await applySelectedLocation(latitude, longitude);
        setMapPickerVisible(false);
        Alert.alert('Location Selected', 'Shop location updated from map selection.');
    };

    const handleCaptureLocation = async () => {
        const location = await resolveShopGeoLocation();
        if (!location) {
            Alert.alert('Location Required', 'Unable to capture current location. Please enable GPS and try again.');
            return;
        }

        Alert.alert('Location Captured', 'Shop location has been updated with current GPS coordinates.');
    };

    const handleSaveShop = async () => {
        if (!formData.shopName.trim()) {
            Alert.alert('Validation', 'Shop name is required');
            return;
        }

        if (!formData.owner.trim()) {
            Alert.alert('Validation', 'Owner is required');
            return;
        }

        if (!formData.area.trim()) {
            Alert.alert('Validation', 'Area is required. Capture location or enter area manually.');
            return;
        }

        setSubmitting(true);
        try {
            const resolvedGeoLocation = await resolveShopGeoLocation();
            if (!resolvedGeoLocation) {
                Alert.alert('Location Required', 'Please capture current location before saving shop.');
                setSubmitting(false);
                return;
            }

            const payload = {
                ...formData,
                geoLocation: resolvedGeoLocation,
            };

            if (editingShopId) {
                await shopService.updateShop(editingShopId, payload);
                Alert.alert('Success', 'Shop updated successfully');
            } else {
                await shopService.createShop(payload);
                Alert.alert('Success', 'Shop created successfully');
            }

            await loadShops();
            resetForm();
        } catch (saveError) {
            Alert.alert('Error', saveError.response?.data?.message || 'Failed to save shop');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditShop = (shop) => {
        setEditingShopId(shop._id);
        setFormData({
            shopName: shop.shopName || '',
            owner: shop.owner || '',
            phone: shop.phone || '',
            email: shop.email || '',
            area: shop.area || '',
            status: shop.status || 'active',
            notes: shop.notes || '',
        });
        setShopGeoLocation(hasValidCoordinates(shop.geoLocation) ? shop.geoLocation : null);
        setShowForm(true);
    };

    const handleDeleteShop = (shopId) => {
        Alert.alert('Delete Shop', 'Are you sure you want to delete this shop?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await shopService.deleteShop(shopId);
                        Alert.alert('Success', 'Shop deleted successfully');
                        await loadShops();
                    } catch (deleteError) {
                        Alert.alert('Error', deleteError.response?.data?.message || 'Failed to delete shop');
                    }
                },
            },
        ]);
    };

    const renderShopItem = ({ item }) => (
        <AppCard style={styles.shopCard}>
            <View style={styles.shopHeader}>
                <Text style={styles.shopName}>{item.shopName}</Text>
                <Text style={[styles.statusBadge, item.status === 'active' ? styles.statusActive : styles.statusInactive]}>
                    {item.status || 'inactive'}
                </Text>
            </View>
            <Text style={styles.meta}>Owner: {item.owner || '-'}</Text>
            <Text style={styles.meta}>Phone: {item.phone || '-'}</Text>
            <Text style={styles.meta}>Area: {item.area || '-'}</Text>

            <View style={styles.actionsRow}>
                <AppButton
                    title="Edit"
                    icon={<Ionicons name="pencil" size={15} color={COLORS.card} />}
                    onPress={() => handleEditShop(item)}
                    style={styles.editButton}
                    textStyle={styles.actionText}
                />
                <AppButton
                    title="Delete"
                    icon={<Ionicons name="trash" size={15} color={COLORS.card} />}
                    variant="danger"
                    onPress={() => handleDeleteShop(item._id)}
                    style={styles.deleteButton}
                    textStyle={styles.actionText}
                />
            </View>
        </AppCard>
    );

    return (
        <View style={styles.container}>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {showForm && (
                <ScrollView
                    style={styles.formScroll}
                    contentContainerStyle={styles.formScrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <AppCard style={styles.formCard}>
                        <Text style={styles.formTitle}>{editingShopId ? 'Edit Shop' : 'Create Shop'}</Text>
                        <Text style={styles.inputLabel}>Shop Name *</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter shop name"
                            placeholderTextColor={COLORS.textMuted}
                            value={formData.shopName}
                            onChangeText={(text) => setFormData((prev) => ({ ...prev, shopName: text }))}
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />
                        <Text style={styles.inputLabel}>Owner</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter owner name"
                            placeholderTextColor={COLORS.textMuted}
                            value={formData.owner}
                            onChangeText={(text) => setFormData((prev) => ({ ...prev, owner: text }))}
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
                        <Text style={styles.inputLabel}>Email</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter email address"
                            placeholderTextColor={COLORS.textMuted}
                            value={formData.email}
                            onChangeText={(text) => setFormData((prev) => ({ ...prev, email: text }))}
                            keyboardType="email-address"
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />
                        <Text style={styles.inputLabel}>Area</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter area"
                            placeholderTextColor={COLORS.textMuted}
                            value={formData.area}
                            onChangeText={(text) => setFormData((prev) => ({ ...prev, area: text }))}
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />
                        <Text style={styles.inputLabel}>Notes</Text>
                        <TextInput
                            style={[styles.textInput, styles.textAreaInput]}
                            placeholder="Add notes about the shop"
                            placeholderTextColor={COLORS.textMuted}
                            value={formData.notes}
                            onChangeText={(text) => setFormData((prev) => ({ ...prev, notes: text }))}
                            multiline
                            numberOfLines={4}
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />

                        <AppButton
                            title={capturingLocation ? 'Capturing Location...' : 'Use Current Location'}
                            icon={<Ionicons name="location" size={16} color={COLORS.card} />}
                            onPress={handleCaptureLocation}
                            disabled={capturingLocation}
                            style={styles.locationButton}
                            textStyle={styles.actionText}
                        />
                        <AppButton
                            title="Choose on Map"
                            icon={<Ionicons name="map" size={16} color={COLORS.primary} />}
                            variant="secondary"
                            onPress={handleOpenMapPicker}
                            disabled={capturingLocation}
                            style={styles.mapButton}
                            textStyle={styles.mapButtonText}
                        />
                        {hasValidCoordinates(shopGeoLocation) ? (
                            <Text style={styles.locationHint}>
                                Coordinates: {shopGeoLocation.coordinates[1].toFixed(5)}, {shopGeoLocation.coordinates[0].toFixed(5)}
                            </Text>
                        ) : (
                            <Text style={styles.locationHint}>Capture location before saving this shop</Text>
                        )}

                        <View style={styles.formActions}>
                            <AppButton
                                title={editingShopId ? 'Update' : 'Create'}
                                variant="success"
                                loading={submitting}
                                onPress={handleSaveShop}
                                style={styles.saveButton}
                                textStyle={styles.actionText}
                            />
                            <AppButton
                                title="Cancel"
                                variant="secondary"
                                onPress={resetForm}
                                style={styles.cancelButton}
                                textStyle={styles.cancelText}
                            />
                        </View>
                    </AppCard>
                </ScrollView>
            )}

            {!showForm && (loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <FlatList
                    data={shops}
                    renderItem={renderShopItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContainer}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={<Text style={styles.emptyText}>No shops available</Text>}
                />
            ))}

            {!showForm && (
                <TouchableOpacity
                    style={styles.fab}
                    onPress={() => {
                        setFormData({
                            shopName: '',
                            owner: '',
                            phone: '',
                            email: '',
                            area: '',
                            status: 'active',
                            notes: '',
                        });
                        setEditingShopId('');
                        setShopGeoLocation(null);
                        setShowForm(true);
                    }}
                >
                    <Text style={styles.fabText}>+</Text>
                </TouchableOpacity>
            )}

            <Modal
                visible={mapPickerVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setMapPickerVisible(false)}
            >
                <View style={styles.mapModalOverlay}>
                    <View style={styles.mapModalCard}>
                        <Text style={styles.mapModalTitle}>Choose Shop Location</Text>
                        <Text style={styles.mapModalSubtitle}>Tap/long-press map or drag pin to set exact coordinates</Text>

                        <MapView
                            style={styles.mapView}
                            initialRegion={mapRegion}
                            onRegionChangeComplete={setMapRegion}
                            onPress={(event) => setSelectedMapPoint(event.nativeEvent.coordinate)}
                            onLongPress={(event) => setSelectedMapPoint(event.nativeEvent.coordinate)}
                        >
                            <Marker
                                coordinate={selectedMapPoint || {
                                    latitude: mapRegion.latitude,
                                    longitude: mapRegion.longitude,
                                }}
                                draggable
                                onDragEnd={(event) => setSelectedMapPoint(event.nativeEvent.coordinate)}
                            />
                        </MapView>

                        <Text style={styles.mapCoordinateText}>
                            Lat: {(selectedMapPoint?.latitude ?? mapRegion.latitude).toFixed(5)} | Lng: {(selectedMapPoint?.longitude ?? mapRegion.longitude).toFixed(5)}
                        </Text>

                        <View style={styles.mapActionsRow}>
                            <AppButton
                                title="Cancel"
                                variant="secondary"
                                onPress={() => setMapPickerVisible(false)}
                                style={styles.mapActionButton}
                                textStyle={styles.cancelText}
                            />
                            <AppButton
                                title="Use This Location"
                                variant="primary"
                                onPress={handleConfirmMapLocation}
                                style={styles.mapActionButton}
                                textStyle={styles.actionText}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: SPACING.sm,
    },
    listContainer: {
        paddingBottom: 20,
    },
    formScroll: {
        flex: 1,
    },
    formScrollContent: {
        paddingBottom: 16,
    },
    error: {
        backgroundColor: COLORS.errorBg,
        color: COLORS.errorText,
        padding: SPACING.sm,
        borderRadius: 6,
        marginBottom: SPACING.sm,
    },
    formCard: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 12,
        marginBottom: 12,
        ...SHADOW,
    },
    formTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: SPACING.sm,
    },
    inputLabel: {
        ...TYPOGRAPHY.captionStrong,
        color: COLORS.textSecondary,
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
    textAreaInput: {
        minHeight: 90,
        textAlignVertical: 'top',
    },
    formActions: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 10,
    },
    locationButton: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        marginTop: 2,
    },
    mapButton: {
        marginTop: 8,
    },
    mapButtonText: {
        color: COLORS.primary,
    },
    locationHint: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textMuted,
        marginTop: 6,
        marginBottom: 4,
    },
    saveButton: {
        flex: 1,
        backgroundColor: COLORS.success,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
    },
    cancelButton: {
        flex: 1,
        borderWidth: 1,
        borderColor: COLORS.textMuted,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
    },
    cancelText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textSecondary,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    shopCard: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: 12,
        marginBottom: 10,
        ...SHADOW,
    },
    shopHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    shopName: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        flex: 1,
        marginRight: 8,
    },
    statusBadge: {
        ...TYPOGRAPHY.caption,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        textTransform: 'uppercase',
    },
    statusActive: {
        backgroundColor: COLORS.successBg,
        color: COLORS.success,
    },
    statusInactive: {
        backgroundColor: COLORS.mutedBg,
        color: COLORS.textSecondary,
    },
    meta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: 4,
    },
    actionsRow: {
        marginTop: 10,
        flexDirection: 'row',
        gap: 8,
    },
    editButton: {
        flex: 1,
        backgroundColor: COLORS.warning,
        borderRadius: 6,
        paddingVertical: 8,
        alignItems: 'center',
    },
    deleteButton: {
        flex: 1,
        backgroundColor: COLORS.danger,
        borderRadius: 6,
        paddingVertical: 8,
        alignItems: 'center',
    },
    actionText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    emptyText: {
        textAlign: 'center',
        color: COLORS.textMuted,
        marginTop: 40,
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
        ...TYPOGRAPHY.fab,
        color: COLORS.card,
    },
    mapModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        padding: SPACING.md,
    },
    mapModalCard: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        ...SHADOWS.medium,
    },
    mapModalTitle: {
        ...TYPOGRAPHY.sectionTitle,
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    mapModalSubtitle: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: SPACING.sm,
    },
    mapView: {
        height: 280,
        borderRadius: RADIUS.sm,
        marginBottom: SPACING.sm,
    },
    mapCoordinateText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
        marginBottom: SPACING.sm,
    },
    mapActionsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    mapActionButton: {
        flex: 1,
    },
});

export default ShopsScreen;
