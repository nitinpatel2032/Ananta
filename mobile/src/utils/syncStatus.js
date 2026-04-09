import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOfflineData } from '../services/offlineService';

const QUEUE_KEYS = ['pending_visits', 'pending_orders'];

export async function getSyncStatus() {
    try {
        const visitItems = await getOfflineData('pending_visits');
        const orderItems = await getOfflineData('pending_orders');
        const queuedVisits = visitItems.filter((item) => !item.synced).length;
        const queuedOrders = orderItems.filter((item) => !item.synced).length;

        let totalPending = 0;
        let totalSynced = 0;

        for (const key of QUEUE_KEYS) {
            const items = await getOfflineData(key);
            const pending = items.filter(item => !item.synced).length;
            const synced = items.filter(item => item.synced).length;
            totalPending += pending;
            totalSynced += synced;
        }

        return {
            pending: totalPending,
            synced: totalSynced,
            total: totalPending + totalSynced,
            hasPending: totalPending > 0,
            queuedVisits,
            queuedOrders,
        };
    } catch (error) {
        console.error('Error getting sync status:', error);
        return {
            pending: 0,
            synced: 0,
            total: 0,
            hasPending: false,
            queuedVisits: 0,
            queuedOrders: 0,
        };
    }
}

export default {
    getSyncStatus,
    QUEUE_KEYS,
};
