import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { locationService } from './api';

const LOCATION_TRACKING = 'LOCATION_TRACKING';

export let isRunnig = false;
let foregroundSubscription = null;

// Initialize location tracking
export async function startLocationTracking() {
    try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== 'granted') {
            console.warn('Foreground location permission not granted');
            return false;
        }

        const isExpoGo = Constants.appOwnership === 'expo';
        if (isExpoGo && Platform.OS === 'android') {
            console.log('Using foreground location tracking on Expo Go Android.');
            foregroundSubscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 60000,
                    distanceInterval: 0,
                },
                async (location) => {
                    try {
                        await locationService.updateLocation({
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                            accuracy: location.coords.accuracy,
                            altitude: location.coords.altitude,
                            speed: location.coords.speed,
                            heading: location.coords.heading,
                            date: new Date(),
                        });

                        const storedLocations = await AsyncStorage.getItem('offlineLocations');
                        const locations = storedLocations ? JSON.parse(storedLocations) : [];
                        locations.push({
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                            accuracy: location.coords.accuracy,
                            timestamp: location.timestamp,
                        });
                        await AsyncStorage.setItem('offlineLocations', JSON.stringify(locations));
                    } catch (error) {
                        console.error('Error uploading location:', error);
                    }
                }
            );

            isRunnig = true;
            await AsyncStorage.setItem('isLocationTracking', 'true');
            return true;
        }

        const bgPermission = await Location.requestBackgroundPermissionsAsync();
        if (bgPermission.status !== 'granted') {
            console.warn('Background location permission not granted');
            await AsyncStorage.setItem('isLocationTracking', 'false');
            return false;
        }

        const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING);
        if (hasStarted) {
            isRunnig = true;
            await AsyncStorage.setItem('isLocationTracking', 'true');
            return true;
        }

        // Start background task
        await Location.startLocationUpdatesAsync(LOCATION_TRACKING, {
            accuracy: Location.Accuracy.High,
            timeInterval: 60000, // 1 minute
            distanceInterval: 0,
        });

        isRunnig = true;
        await AsyncStorage.setItem('isLocationTracking', 'true');
        return true;
    } catch (error) {
        console.error('Error starting location tracking:', error);
        return false;
    }
}

// Stop location tracking
export async function stopLocationTracking() {
    try {
        if (foregroundSubscription) {
            foregroundSubscription.remove();
            foregroundSubscription = null;
        }

        const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING);
        if (hasStarted) {
            await Location.stopLocationUpdatesAsync(LOCATION_TRACKING);
        }
        isRunnig = false;
        await AsyncStorage.setItem('isLocationTracking', 'false');
        return true;
    } catch (error) {
        console.error('Error stopping location tracking:', error);
        return false;
    }
}

// Get current location
export async function getCurrentLocation() {
    try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
            console.warn('Location services are disabled on device');
            return null;
        }

        let permission = await Location.getForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
            permission = await Location.requestForegroundPermissionsAsync();
        }

        if (permission.status !== 'granted') {
            console.warn('Foreground location permission not granted');
            return null;
        }

        let location = null;

        try {
            location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });
        } catch (currentError) {
            location = await Location.getLastKnownPositionAsync({
                maxAge: 120000,
                requiredAccuracy: 250,
            });
        }

        if (!location?.coords) {
            return null;
        }

        return {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            altitude: location.coords.altitude,
            speed: location.coords.speed,
            heading: location.coords.heading,
            timestamp: location.timestamp,
        };
    } catch (error) {
        console.error('Error getting current location:', error);
        return null;
    }
}

// Get geocode
export async function getGeocodeAddress(latitude, longitude) {
    try {
        const results = await Location.reverseGeocodeAsync({
            latitude,
            longitude,
        });

        if (results.length > 0) {
            const result = results[0];
            return `${result.street}, ${result.city}, ${result.region}`;
        }
        return 'Unknown location';
    } catch (error) {
        console.error('Error geocoding:', error);
        return null;
    }
}

// Define background task
TaskManager.defineTask(LOCATION_TRACKING, async ({ data, error }) => {
    if (error) {
        console.error('Background location task error:', error);
        return;
    }

    if (data) {
        const { locations } = data;
        const lastLocation = locations[locations.length - 1];

        // Send location to server
        try {
            await locationService.updateLocation({
                latitude: lastLocation.coords.latitude,
                longitude: lastLocation.coords.longitude,
                accuracy: lastLocation.coords.accuracy,
                altitude: lastLocation.coords.altitude,
                speed: lastLocation.coords.speed,
                heading: lastLocation.coords.heading,
                date: new Date(),
            });

            // Also store locally for offline support
            const storedLocations = await AsyncStorage.getItem('offlineLocations');
            const locations = storedLocations ? JSON.parse(storedLocations) : [];
            locations.push({
                latitude: lastLocation.coords.latitude,
                longitude: lastLocation.coords.longitude,
                accuracy: lastLocation.coords.accuracy,
                timestamp: lastLocation.timestamp,
            });

            await AsyncStorage.setItem(
                'offlineLocations',
                JSON.stringify(locations)
            );
        } catch (error) {
            console.error('Error uploading location:', error);
        }
    }
});

export default {
    startLocationTracking,
    stopLocationTracking,
    getCurrentLocation,
    getGeocodeAddress,
};
