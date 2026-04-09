import AsyncStorage from '@react-native-async-storage/async-storage';
import { visitService, orderService } from './api';

export const PENDING_VISITS_KEY = 'pending_visits';
export const PENDING_ORDERS_KEY = 'pending_orders';

// Store offline data
export async function storeOfflineData(key, data) {
    try {
        const existing = await AsyncStorage.getItem(key);
        const items = existing ? JSON.parse(existing) : [];
        items.push({
            ...data,
            timestamp: new Date().toISOString(),
            synced: false,
        });
        await AsyncStorage.setItem(key, JSON.stringify(items));
        return items;
    } catch (error) {
        console.error(`Error storing offline data for ${key}:`, error);
        throw error;
    }
}

// Get offline data
export async function getOfflineData(key) {
    try {
        const data = await AsyncStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error(`Error retrieving offline data for ${key}:`, error);
        return [];
    }
}

// Sync offline data
export async function syncOfflineData(key, syncFunction) {
    try {
        const items = await getOfflineData(key);
        const unsyncedItems = items.filter((item) => !item.synced && !item.failed);

        if (unsyncedItems.length === 0) return true;

        for (const item of unsyncedItems) {
            try {
                await syncFunction(item);
                // Mark as synced
                const allItems = await getOfflineData(key);
                const updatedItems = allItems.map((i) =>
                    i.timestamp === item.timestamp ? { ...i, synced: true } : i
                );
                await AsyncStorage.setItem(key, JSON.stringify(updatedItems));
            } catch (error) {
                const statusCode = error?.response?.status;
                const serverMessage = error?.response?.data?.message || error?.message;
                console.error(`Error syncing item for ${key}:`, {
                    statusCode,
                    message: serverMessage,
                    timestamp: item.timestamp,
                });

                if (statusCode >= 400 && statusCode < 500) {
                    const allItems = await getOfflineData(key);
                    const updatedItems = allItems.map((i) =>
                        i.timestamp === item.timestamp
                            ? { ...i, failed: true, failedReason: serverMessage }
                            : i
                    );
                    await AsyncStorage.setItem(key, JSON.stringify(updatedItems));
                }
            }
        }

        return true;
    } catch (error) {
        console.error(`Error syncing offline data:`, error);
        return false;
    }
}

// Clear unsynced data
export async function clearSyncedData(key) {
    try {
        const items = await getOfflineData(key);
        const unsyncedItems = items.filter((item) => !item.synced);
        await AsyncStorage.setItem(key, JSON.stringify(unsyncedItems));
    } catch (error) {
        console.error(`Error clearing synced data:`, error);
    }
}

export async function queueVisitForSync(visitData) {
    return storeOfflineData(PENDING_VISITS_KEY, visitData);
}

export async function syncPendingVisits() {
    return syncOfflineData(PENDING_VISITS_KEY, async (item) => {
        const payload = {
            shop: item.shop,
            geoLocation: item.geoLocation,
            notes: item.notes,
            customFields: item.customFields,
        };

        if (item.selfie) {
            payload.selfie = item.selfie;
        }

        await visitService.createVisit(payload);
    });
}

export async function queueOrderForSync(orderData) {
    return storeOfflineData(PENDING_ORDERS_KEY, orderData);
}

export async function syncPendingOrders() {
    const allItems = await getOfflineData(PENDING_ORDERS_KEY);
    const needsRetryCleanup = allItems.some(
        (item) =>
            item.failed &&
            typeof item.failedReason === 'string' &&
            item.failedReason.includes('orderNumber')
    );

    if (needsRetryCleanup) {
        const retriableItems = allItems.map((item) => {
            if (
                item.failed &&
                typeof item.failedReason === 'string' &&
                item.failedReason.includes('orderNumber')
            ) {
                const { failed, failedReason, ...rest } = item;
                return rest;
            }
            return item;
        });

        await AsyncStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(retriableItems));
    }

    return syncOfflineData(PENDING_ORDERS_KEY, async (item) => {
        const payload = {
            shop: item.shop,
            products: item.products,
            paymentStatus: item.paymentStatus,
            paymentMethod: item.paymentMethod,
            discountPercentage: item.discountPercentage,
            notes: item.notes,
        };

        await orderService.createOrder(payload);
    });
}

export default {
    storeOfflineData,
    getOfflineData,
    syncOfflineData,
    clearSyncedData,
    queueVisitForSync,
    syncPendingVisits,
    queueOrderForSync,
    syncPendingOrders,
    PENDING_VISITS_KEY,
    PENDING_ORDERS_KEY,
};
