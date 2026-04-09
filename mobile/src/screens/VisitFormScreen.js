import React, { useState, useRef, useMemo } from 'react';
import { useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { visitService, shopService, formService } from '../services/api';
import { useFormStore } from '../stores/formStore';
import { ValidationSchemas, validateForm } from '../utils/validation';
import { useConfigStore } from '../services/storeService';
import { getCurrentLocation } from '../services/locationService';
import { queueVisitForSync } from '../services/offlineService';
import KeyboardScreen from '../components/KeyboardScreen';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY, SHADOWS } from '../theme/tokens';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';

export function VisitFormScreen({ route, navigation }) {
    const { shopId } = route.params || {};
    const { configs } = useConfigStore();
    const [shops, setShops] = useState([]);
    const [selectedShopId, setSelectedShopId] = useState(shopId || '');
    const [formFields, setFormFields] = useState({});
    const [visitSchema, setVisitSchema] = useState(null);
    const [selfie, setSelfie] = useState(null);
    const [geoLocation, setGeoLocation] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingSchema, setLoadingSchema] = useState(false);
    const [error, setError] = useState('');
    const [shopSearchQuery, setShopSearchQuery] = useState('');
    const [shopFilterMode, setShopFilterMode] = useState('all');
    const [filterLocation, setFilterLocation] = useState(null);
    const [loadingFilterLocation, setLoadingFilterLocation] = useState(false);
    const [nearbyRadiusMeters, setNearbyRadiusMeters] = useState(100);
    const { removeForm } = useFormStore();

    React.useEffect(() => {
        return () => {
            removeForm('visitForm');
        };
    }, []);
    const scrollViewRef = useRef(null);
    const fieldPositionsRef = useRef({});

    useEffect(() => {
        loadShops();
        loadVisitSchema();
    }, []);

    const loadShops = async () => {
        try {
            const response = await shopService.getShops({ limit: 100 });
            const fetchedShops = response.data?.data || [];
            setShops(fetchedShops);

            if (!selectedShopId && fetchedShops.length > 0) {
                setSelectedShopId(fetchedShops[0]._id);
            }
        } catch (err) {
            setError('Failed to load shops');
        }
    };

    const loadVisitSchema = async () => {
        setLoadingSchema(true);
        try {
            const response = await formService.getForm('visit');
            setVisitSchema(response.data?.data || null);
        } catch (schemaError) {
            setVisitSchema(null);
        } finally {
            setLoadingSchema(false);
        }
    };

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled) {
                setSelfie(result.assets[0].uri);
            }
        } catch (err) {
            setError('Failed to pick image');
        }
    };

    const captureLocation = async () => {
        try {
            const location = await getCurrentLocation();
            if (location) {
                setGeoLocation({
                    type: 'Point',
                    coordinates: [location.longitude, location.latitude],
                });
            }
        } catch (err) {
            setError('Failed to get location');
        }
    };

    const handleSubmit = async () => {
        setError('');
        setLoading(true);
        let resolvedGeoLocation = geoLocation;

        // Validate shop and location before submission
        const visitValidationData = {
            shop: selectedShopId,
            geoLocation: geoLocation,
        };
        const { isValid: isValidLocal } = validateForm(visitValidationData, {
            shop: { type: 'string', required: true },
            'geoLocation.coordinates': { type: 'array', required: true }
        });
        if (!isValidLocal && !geoLocation) {
            setError('Please select a shop and location');
            setLoading(false);
            return;
        }

        try {
            if (!selectedShopId) throw new Error('Please select a shop');

            if (!resolvedGeoLocation) {
                const location = await getCurrentLocation();
                if (location) {
                    resolvedGeoLocation = {
                        type: 'Point',
                        coordinates: [location.longitude, location.latitude],
                    };
                    setGeoLocation(resolvedGeoLocation);
                }
            }

            const schemaFields = visitSchema?.fields || [];
            const requiresSelfieFromSchema = schemaFields.some(
                (field) => field.name === 'selfie' && field.required
            );
            const requiresLocationFromSchema = schemaFields.some(
                (field) => field.type === 'location' && field.required
            );

            if ((configs.requireSelfie || requiresSelfieFromSchema) && !selfie) {
                throw new Error('Selfie required');
            }

            if (!resolvedGeoLocation) {
                throw new Error('Location required. Please enable GPS and try again.');
            }

            if ((configs.requireLocation || requiresLocationFromSchema) && !resolvedGeoLocation) {
                throw new Error('Location required');
            }

            for (const field of schemaFields) {
                if (!field.required) continue;
                if (field.name === 'selfie') continue;
                if (field.type === 'location') continue;

                const value = formFields[field.name];
                const isEmpty = value === undefined || value === null || String(value).trim() === '';
                if (isEmpty) {
                    throw new Error(`${field.displayName || field.label || field.name} is required`);
                }
            }

            const visitData = {
                shop: selectedShopId,
                geoLocation: resolvedGeoLocation,
                notes: formFields.notes || '',
                customFields: formFields,
            };

            if (selfie) {
                visitData.selfie = { url: selfie };
            }

            await visitService.createVisit(visitData);
            navigation.goBack();
        } catch (err) {
            const statusCode = err.response?.status;
            const shouldQueueOffline = Boolean(err.request) || statusCode >= 500;

            if (shouldQueueOffline) {
                try {
                    const fallbackPayload = {
                        shop: selectedShopId,
                        geoLocation: resolvedGeoLocation,
                        notes: formFields.notes || '',
                        customFields: formFields,
                    };

                    if (selfie) {
                        fallbackPayload.selfie = { url: selfie };
                    }

                    await queueVisitForSync(fallbackPayload);
                    setError('Server unavailable. Visit queued for auto-sync.');
                    setTimeout(() => {
                        navigation.goBack();
                    }, 700);
                    return;
                } catch (queueError) {
                    const queueMessage = queueError.message || 'Failed to queue visit offline';
                    setError(queueMessage);
                    return;
                }
            }

            const message =
                err.response?.data?.message ||
                err.message ||
                'Failed to submit visit';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const schemaFields = visitSchema?.fields || [];
    const requiresSelfie =
        configs.requireSelfie ||
        schemaFields.some((field) => field.name === 'selfie' && field.required);

    const requiresLocation =
        configs.requireLocation ||
        schemaFields.some((field) => field.type === 'location' && field.required);

    const editableFields = schemaFields.filter(
        (field) => field.name !== 'selfie' && field.type !== 'location'
    );

    const getDistanceInKm = (from, to) => {
        if (!from || !to) return Number.POSITIVE_INFINITY;

        const [fromLng, fromLat] = from;
        const [toLng, toLat] = to;

        if (
            [fromLng, fromLat, toLng, toLat].some(
                (value) => typeof value !== 'number' || Number.isNaN(value)
            )
        ) {
            return Number.POSITIVE_INFINITY;
        }

        const toRad = (value) => (value * Math.PI) / 180;
        const earthRadiusKm = 6371;
        const deltaLat = toRad(toLat - fromLat);
        const deltaLng = toRad(toLng - fromLng);

        const a =
            Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
            Math.cos(toRad(fromLat)) *
            Math.cos(toRad(toLat)) *
            Math.sin(deltaLng / 2) *
            Math.sin(deltaLng / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadiusKm * c;
    };

    const resolveFilterLocation = async () => {
        setLoadingFilterLocation(true);
        try {
            const location = await getCurrentLocation();
            if (!location) {
                setError('Unable to get current location for nearby shop filter');
                return null;
            }

            const coordinates = [location.longitude, location.latitude];
            setFilterLocation(coordinates);
            return coordinates;
        } catch (resolveError) {
            setError('Unable to get current location for nearby shop filter');
            return null;
        } finally {
            setLoadingFilterLocation(false);
        }
    };

    const nearbyDistanceOptions = [100, 200];

    const visibleShops = useMemo(() => {
        const query = shopSearchQuery.trim().toLowerCase();

        const matchedShops = shops.filter((shop) => {
            const shopName = (shop.shopName || '').toLowerCase();
            const ownerName = (shop.owner || '').toLowerCase();
            const areaName = (shop.area || '').toLowerCase();

            const matchesSearch =
                !query ||
                shopName.includes(query) ||
                ownerName.includes(query) ||
                areaName.includes(query);

            return matchesSearch;
        });

        if (shopFilterMode !== 'nearby') {
            return matchedShops;
        }

        if (!filterLocation) {
            return [];
        }

        return matchedShops
            .map((shop) => ({
                shop,
                distanceKm: getDistanceInKm(filterLocation, shop.geoLocation?.coordinates),
            }))
            .filter((item) => item.distanceKm <= nearbyRadiusMeters / 1000)
            .sort((first, second) => first.distanceKm - second.distanceKm)
            .map((item) => item.shop);
    }, [shops, shopSearchQuery, shopFilterMode, filterLocation, nearbyRadiusMeters]);

    const setFieldPosition = (fieldName, y) => {
        fieldPositionsRef.current[fieldName] = y;
    };

    const scrollToField = (fieldName) => {
        const y = fieldPositionsRef.current[fieldName];
        if (typeof y === 'number' && scrollViewRef.current) {
            scrollViewRef.current.scrollTo({
                y: Math.max(0, y - 20),
                animated: true,
            });
        }
    };

    const renderDynamicField = (field) => {
        const formatFieldLabel = (value) =>
            String(value || '')
                .replace(/([a-z])([A-Z])/g, '$1 $2')
                .replace(/[_-]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .replace(/\b\w/g, (char) => char.toUpperCase());

        const fieldLabel = formatFieldLabel(field.displayName || field.label || field.name);
        const isRequired = field.required;
        const value = formFields[field.name] ?? '';

        if (field.type === 'textarea') {
            return (
                <View
                    key={field._id || field.name}
                    style={styles.inputGroup}
                    onLayout={(event) => setFieldPosition(field.name, event.nativeEvent.layout.y)}
                >
                    <Text style={styles.label}>{fieldLabel}{isRequired ? ' *' : ''}</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder={field.placeholder || `Enter ${fieldLabel}`}
                        value={String(value)}
                        onChangeText={(text) =>
                            setFormFields((prev) => ({ ...prev, [field.name]: text }))
                        }
                        onFocus={() => scrollToField(field.name)}
                        multiline
                        autoCorrect={false}
                        autoComplete="off"
                        textContentType="none"
                        importantForAutofill="no"
                    />
                </View>
            );
        }

        return (
            <View
                key={field._id || field.name}
                style={styles.inputGroup}
                onLayout={(event) => setFieldPosition(field.name, event.nativeEvent.layout.y)}
            >
                <Text style={styles.label}>{fieldLabel}{isRequired ? ' *' : ''}</Text>
                <TextInput
                    style={styles.input}
                    placeholder={field.placeholder || `Enter ${fieldLabel}`}
                    value={String(value)}
                    keyboardType={field.type === 'number' ? 'numeric' : 'default'}
                    onChangeText={(text) =>
                        setFormFields((prev) => ({ ...prev, [field.name]: text }))
                    }
                    onFocus={() => scrollToField(field.name)}
                    autoCorrect={false}
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                />
            </View>
        );
    };

    return (
        <KeyboardScreen
            ref={scrollViewRef}
            style={styles.container}
            contentContainerStyle={styles.contentContainer}
            keyboardVerticalOffset={90}
        >
            <AppCard style={styles.section}>
                <Text style={styles.sectionTitle}>Shop Visit</Text>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Select Shop *</Text>
                    <View style={styles.shopSearchContainer}>
                        <Ionicons name="search" size={18} color={COLORS.textMuted} style={styles.searchIcon} />
                        <TextInput
                            style={styles.shopSearchInput}
                            placeholder="Search shop by name, owner, area"
                            placeholderTextColor={COLORS.textMuted}
                            value={shopSearchQuery}
                            onChangeText={setShopSearchQuery}
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />
                        {shopSearchQuery ? (
                            <TouchableOpacity onPress={() => setShopSearchQuery('')}>
                                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    <View style={styles.shopFilterRow}>
                        <TouchableOpacity
                            style={[
                                styles.filterChip,
                                shopFilterMode === 'all' && styles.filterChipActive,
                            ]}
                            onPress={() => setShopFilterMode('all')}
                        >
                            <Text
                                style={[
                                    styles.filterChipText,
                                    shopFilterMode === 'all' && styles.filterChipTextActive,
                                ]}
                            >
                                All Shops
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.filterChip,
                                shopFilterMode === 'nearby' && styles.filterChipActive,
                            ]}
                            onPress={async () => {
                                setShopFilterMode('nearby');
                                if (!filterLocation) {
                                    await resolveFilterLocation();
                                }
                            }}
                            disabled={loadingFilterLocation}
                        >
                            <Text
                                style={[
                                    styles.filterChipText,
                                    shopFilterMode === 'nearby' && styles.filterChipTextActive,
                                ]}
                            >
                                {loadingFilterLocation ? 'Locating...' : 'Nearby'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {shopFilterMode === 'nearby' && (
                        <View style={styles.shopFilterRow}>
                            {nearbyDistanceOptions.map((distance) => (
                                <TouchableOpacity
                                    key={distance}
                                    style={[
                                        styles.filterChip,
                                        nearbyRadiusMeters === distance && styles.filterChipActive,
                                    ]}
                                    onPress={() => setNearbyRadiusMeters(distance)}
                                >
                                    <Text
                                        style={[
                                            styles.filterChipText,
                                            nearbyRadiusMeters === distance && styles.filterChipTextActive,
                                        ]}
                                    >
                                        {`${distance}m`}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    {shopFilterMode === 'nearby' && !filterLocation ? (
                        <Text style={styles.helperText}>Enable location to see nearby shops</Text>
                    ) : null}

                    <View style={styles.shopsContainer}>
                        {visibleShops.map((shop) => {
                            const isSelected = selectedShopId === shop._id;
                            return (
                                <TouchableOpacity
                                    key={shop._id}
                                    style={[styles.shopChip, isSelected && styles.shopChipSelected]}
                                    onPress={() => setSelectedShopId(shop._id)}
                                >
                                    <Text style={[styles.shopChipText, isSelected && styles.shopChipTextSelected]}>
                                        {shop.shopName}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    {visibleShops.length === 0 ? (
                        <Text style={styles.helperText}>No shops found for selected filters</Text>
                    ) : null}
                </View>

                {requiresSelfie && (
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Selfie *</Text>
                        {selfie ? (
                            <Image source={{ uri: selfie }} style={styles.image} />
                        ) : (
                            <TouchableOpacity
                                style={styles.imageButton}
                                onPress={pickImage}
                            >
                                <View style={styles.imageButtonContent}>
                                    <Ionicons name="camera" size={18} color={COLORS.card} />
                                    <Text style={styles.imageButtonText}>Take Selfie</Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {loadingSchema ? (
                    <ActivityIndicator color={COLORS.primary} style={{ marginBottom: SPACING.md }} />
                ) : editableFields.length > 0 ? (
                    editableFields.map((field) => renderDynamicField(field))
                ) : (
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Notes</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Add notes about the visit..."
                            placeholderTextColor={COLORS.textMuted}
                            value={formFields.notes || ''}
                            onChangeText={(text) =>
                                setFormFields((prev) => ({ ...prev, notes: text }))
                            }
                            multiline
                            numberOfLines={4}
                            autoCorrect={false}
                            autoComplete="off"
                            textContentType="none"
                            importantForAutofill="no"
                        />
                    </View>
                )}

                {requiresLocation && (
                    <AppButton
                        title={geoLocation ? 'Location Captured' : 'Capture Location'}
                        icon={
                            <Ionicons
                                name={geoLocation ? 'checkmark-circle' : 'location'}
                                size={18}
                                color={COLORS.card}
                            />
                        }
                        variant="success"
                        onPress={captureLocation}
                        disabled={loading}
                        style={styles.button}
                        textStyle={styles.buttonText}
                    />
                )}

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <AppButton
                    title="Submit Visit"
                    onPress={handleSubmit}
                    loading={loading}
                    style={[styles.button, styles.submitButton]}
                    textStyle={styles.buttonText}
                />
            </AppCard>
        </KeyboardScreen>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    contentContainer: {
        paddingHorizontal: SPACING.sm,
        paddingTop: SPACING.xs,
        paddingBottom: SPACING.lg,
    },
    section: {
        backgroundColor: COLORS.card,
        paddingHorizontal: SPACING.sm,
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.md,
        marginBottom: SPACING.sm,
    },
    sectionTitle: {
        ...TYPOGRAPHY.screenTitle,
        marginBottom: SPACING.sm,
        color: COLORS.textPrimary,
    },
    label: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginBottom: SPACING.xs,
    },
    input: {
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: 10,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
    },
    textArea: {
        minHeight: 88,
        textAlignVertical: 'top',
    },
    inputGroup: {
        marginBottom: SPACING.sm,
    },
    shopsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    shopSearchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.sm,
        marginBottom: SPACING.sm,
    },
    searchIcon: {
        marginRight: SPACING.xs,
    },
    shopSearchInput: {
        flex: 1,
        color: COLORS.textPrimary,
        paddingVertical: 10,
        ...TYPOGRAPHY.body,
    },
    shopFilterRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: SPACING.sm,
    },
    filterChip: {
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.pill,
        paddingHorizontal: 12,
        paddingVertical: 6,
        minHeight: 32,
        justifyContent: 'center',
    },
    filterChipActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    filterChipText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    filterChipTextActive: {
        color: COLORS.card,
    },
    helperText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textMuted,
        marginBottom: SPACING.xs,
    },
    shopChip: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.card,
    },
    shopChipSelected: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    shopChipText: {
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.caption,
    },
    shopChipTextSelected: {
        color: COLORS.card,
        ...TYPOGRAPHY.bodyStrong,
    },
    image: {
        width: '100%',
        height: 250,
        borderRadius: RADIUS.sm,
    },
    imageButton: {
        backgroundColor: COLORS.primary,
        padding: 15,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
    },
    imageButtonContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    imageButtonText: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.card,
        marginLeft: 6,
    },
    button: {
        backgroundColor: COLORS.success,
        paddingVertical: 10,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
        marginBottom: SPACING.xs,
    },
    submitButton: {
        backgroundColor: COLORS.primary,
        marginTop: SPACING.xs,
    },
    buttonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    error: {
        color: COLORS.errorText,
        marginBottom: SPACING.sm,
        textAlign: 'center',
    },
});

export default VisitFormScreen;
