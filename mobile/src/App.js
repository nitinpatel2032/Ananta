import React, { useEffect } from 'react';
import { Text, View, ActivityIndicator, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HeaderBackButton } from '@react-navigation/elements';
import { Ionicons } from '@expo/vector-icons';
import { ToastProvider } from 'react-native-toast-notifications';
import { useAuthStore } from './services/storeService';
import { useConfigStore } from './services/storeService';
import { socketManager } from './services/socketService';
import { useNotificationStore } from './stores/notificationStore';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import OrdersScreen from './screens/OrdersScreen';
import ProductsScreen from './screens/ProductsScreen';
import ShopsScreen from './screens/ShopsScreen';
import VisitFormScreen from './screens/VisitFormScreen';
import CreateOrderScreen from './screens/CreateOrderScreen';
import OrderDetailScreen from './screens/OrderDetailScreen';
import OrderEditScreen from './screens/OrderEditScreen';
import VisitHistoryScreen from './screens/VisitHistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import PermissionDeniedScreen from './screens/PermissionDeniedScreen';
import { hasAnyPermission, MOBILE_PERMISSIONS } from './utils/permissions';
import { syncPendingVisits, syncPendingOrders } from './services/offlineService';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function withPermission(Component, requiredPermissions) {
    return function PermissionWrappedComponent(props) {
        const { user } = useAuthStore();
        const userPermissions = user?.role?.permissions || [];
        const allowed = hasAnyPermission(userPermissions, requiredPermissions);

        if (!allowed) {
            return <PermissionDeniedScreen {...props} />;
        }

        return <Component {...props} />;
    };
}

const VisitFormProtected = withPermission(VisitFormScreen, [
    MOBILE_PERMISSIONS.VIEW_VISITS,
    MOBILE_PERMISSIONS.MANAGE_VISITS,
]);

const VisitHistoryProtected = withPermission(VisitHistoryScreen, [
    MOBILE_PERMISSIONS.VIEW_VISITS,
    MOBILE_PERMISSIONS.MANAGE_VISITS,
]);

const ShopsProtected = withPermission(ShopsScreen, [
    MOBILE_PERMISSIONS.MANAGE_PRODUCTS,
]);

const OrdersListProtected = withPermission(OrdersScreen, [
    MOBILE_PERMISSIONS.VIEW_ORDERS,
    MOBILE_PERMISSIONS.CREATE_ORDER,
]);

const OrderDetailProtected = withPermission(OrderDetailScreen, [
    MOBILE_PERMISSIONS.VIEW_ORDERS,
    MOBILE_PERMISSIONS.CREATE_ORDER,
]);

const CreateOrderProtected = withPermission(CreateOrderScreen, [
    MOBILE_PERMISSIONS.CREATE_ORDER,
]);

const OrderEditProtected = withPermission(OrderEditScreen, [
    MOBILE_PERMISSIONS.CREATE_ORDER,
]);

const ProductsProtected = withPermission(ProductsScreen, [
    MOBILE_PERMISSIONS.MANAGE_PRODUCTS,
]);

function EmployeeStack() {
    const { user } = useAuthStore();

    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: true,
                headerStyle: {
                    backgroundColor: '#007AFF',
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                    fontWeight: 'bold',
                },
            }}
        >
            <Stack.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={({ navigation }) => ({
                    title: 'Field Sales Tracker',
                    headerRight: () => (
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Profile')}
                            style={{
                                width: 32,
                                height: 32,
                                borderRadius: 16,
                                backgroundColor: '#fff',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Text style={{ color: '#007AFF', fontWeight: '700' }}>
                                {(user?.firstName?.[0] || 'U').toUpperCase()}
                            </Text>
                        </TouchableOpacity>
                    ),
                })}
            />
            <Stack.Screen
                name="VisitForm"
                component={VisitFormProtected}
                options={{ title: 'New Visit' }}
            />
            <Stack.Screen
                name="VisitHistory"
                component={VisitHistoryProtected}
                options={{ title: 'Visit History' }}
            />
            <Stack.Screen
                name="Profile"
                component={ProfileScreen}
                options={{ title: 'User Profile' }}
            />
            <Stack.Screen
                name="Shops"
                component={ShopsProtected}
                options={{ title: 'Shops' }}
            />
        </Stack.Navigator>
    );
}

function OrdersStack() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: true,
                headerStyle: {
                    backgroundColor: '#007AFF',
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                    fontWeight: 'bold',
                },
            }}
        >
            <Stack.Screen
                name="OrdersList"
                component={OrdersListProtected}
                options={({ navigation }) => ({
                    title: 'My Orders',
                    headerLeft: () => (
                        <HeaderBackButton
                            tintColor="#fff"
                            onPress={() => navigation.getParent()?.navigate('Home')}
                        />
                    ),
                })}
            />
            <Stack.Screen
                name="CreateOrder"
                component={CreateOrderProtected}
                options={{ title: 'Create Order' }}
            />
            <Stack.Screen
                name="OrderDetail"
                component={OrderDetailProtected}
                options={{ title: 'Order Details' }}
            />
            <Stack.Screen
                name="OrderEdit"
                component={OrderEditProtected}
                options={{ title: 'Edit Order' }}
            />
        </Stack.Navigator>
    );
}

function ProductsStack() {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: true,
                headerStyle: {
                    backgroundColor: '#007AFF',
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                    fontWeight: 'bold',
                },
            }}
        >
            <Stack.Screen
                name="ProductsList"
                component={ProductsProtected}
                options={({ navigation }) => ({
                    title: 'Products',
                    headerLeft: () => (
                        <HeaderBackButton
                            tintColor="#fff"
                            onPress={() => navigation.getParent()?.navigate('Home')}
                        />
                    ),
                })}
            />
        </Stack.Navigator>
    );
}

function EmployeeNavigator() {
    const { user } = useAuthStore();
    const userPermissions = user?.role?.permissions || [];

    const canAccessOrders = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.VIEW_ORDERS,
        MOBILE_PERMISSIONS.CREATE_ORDER,
    ]);

    const canAccessProducts = hasAnyPermission(userPermissions, [
        MOBILE_PERMISSIONS.MANAGE_PRODUCTS,
    ]);

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarLabel: route.name,
                headerShown: false,
                tabBarActiveTintColor: '#007AFF',
                tabBarInactiveTintColor: '#999',
                tabBarStyle: {
                    height: 60,
                    paddingBottom: 10,
                },
            })}
        >
            <Tab.Screen
                name="Home"
                component={EmployeeStack}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color }) => <Ionicons name="home" size={20} color={color} />,
                }}
            />
            {canAccessOrders && (
                <Tab.Screen
                    name="Orders"
                    component={OrdersStack}
                    options={{
                        tabBarLabel: 'Orders',
                        tabBarIcon: ({ color }) => <Ionicons name="cart" size={20} color={color} />,
                    }}
                />
            )}
            {canAccessProducts && (
                <Tab.Screen
                    name="Products"
                    component={ProductsStack}
                    options={{
                        tabBarLabel: 'Products',
                        tabBarIcon: ({ color }) => <Ionicons name="cube" size={20} color={color} />,
                    }}
                />
            )}
        </Tab.Navigator>
    );
}

export default function App() {
    const { token, loading, bootstrapAsync } = useAuthStore();
    const { loadConfigs } = useConfigStore();
    const notifyOrderStatus = useNotificationStore((state) => state.notifyOrderStatus);
    const notifyNewOrder = useNotificationStore((state) => state.notifyNewOrder);
    const notifyVisitCompleted = useNotificationStore((state) => state.notifyVisitCompleted);

    useEffect(() => {
        bootstrapAsync();
    }, [bootstrapAsync]);

    useEffect(() => {
        if (token) {
            loadConfigs();
        }
    }, [token, loadConfigs]);

    // Socket.io connection and event setup
    useEffect(() => {
        if (!token) {
            socketManager.disconnect();
            return;
        }

        // Connect to socket server
        socketManager.connect();

        // Set up event listeners
        const unsubscribeConnected = socketManager.addEventListener('socket:connected', () => {
            console.log('[App] Socket connected');
        });

        const unsubscribeDisconnected = socketManager.addEventListener('socket:disconnected', () => {
            console.log('[App] Socket disconnected');
        });

        const unsubscribeOrderStatus = socketManager.addEventListener('notification:order-status', (data) => {
            console.log('[App] Order status update:', data);
            notifyOrderStatus(data);
        });

        const unsubscribeNewOrder = socketManager.addEventListener('notification:new-order', (data) => {
            console.log('[App] New order assigned:', data);
            notifyNewOrder(data);
        });

        const unsubscribeVisitCompleted = socketManager.addEventListener('notification:visit-completed', (data) => {
            console.log('[App] Visit completed:', data);
            notifyVisitCompleted(data);
        });

        const unsubscribeError = socketManager.addEventListener('socket:error', (data) => {
            console.error('[App] Socket error:', data);
        });

        return () => {
            unsubscribeConnected();
            unsubscribeDisconnected();
            unsubscribeOrderStatus();
            unsubscribeNewOrder();
            unsubscribeVisitCompleted();
            unsubscribeError();
        };
    }, [token, notifyOrderStatus, notifyNewOrder, notifyVisitCompleted]);

    useEffect(() => {
        if (!token) {
            return undefined;
        }

        syncPendingVisits();
        syncPendingOrders();
        const syncTimer = setInterval(() => {
            syncPendingVisits();
            syncPendingOrders();
        }, 30000);

        return () => {
            clearInterval(syncTimer);
        };
    }, [token]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#007AFF" />
            </View>
        );
    }

    return (
        <ToastProvider>
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    {!token ? (
                        <Stack.Screen
                            name="Login"
                            component={LoginScreen}
                            options={{
                                animationEnabled: false,
                            }}
                        />
                    ) : (
                        <Stack.Screen
                            name="App"
                            component={EmployeeNavigator}
                            options={{
                                animationEnabled: false,
                            }}
                        />
                    )}
                </Stack.Navigator>
            </NavigationContainer>
        </ToastProvider>
    );
}
