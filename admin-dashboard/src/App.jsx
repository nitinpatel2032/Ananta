import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext, AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import ConfigPage from './pages/ConfigPage';
import TrackingPage from './pages/TrackingPage';
import ProductsPage from './pages/ProductsPage';
import ShopsPage from './pages/ShopsPage';
import OrdersSalesPage from './pages/OrdersSalesPage';
import FormsPage from './pages/FormsPage';
import RolesPage from './pages/RolesPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import { APP_PERMISSIONS, getDefaultRouteByPermissions } from './utils/permissions';

function AppLayout({ children }) {
    const { isAuthenticated } = useContext(AuthContext);

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <Sidebar />
            <div className="md:ml-64 min-h-screen">
                <Navbar />
                <main className="p-4 md:p-8 min-h-[calc(100vh-73px)]">
                    {children}
                </main>
            </div>
        </div>
    );
}

function AppRoutes() {
    const { isAuthenticated, loading, permissions, hasAnyPermission } = useContext(AuthContext);

    const ProtectedPermissionRoute = ({ requiredPermissions, children }) => {
        if (!hasAnyPermission(requiredPermissions)) {
            return <Navigate to="/unauthorized" replace />;
        }

        return children;
    };

    const defaultRoute = getDefaultRouteByPermissions(permissions);
    const hasAnyAppPermission = Array.isArray(permissions) && permissions.length > 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <Routes>
            <Route
                path="/login"
                element={
                    !isAuthenticated ? (
                        <LoginPage />
                    ) : (
                        <Navigate to={defaultRoute} replace />
                    )
                }
            />
            <Route
                path="/"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_ANALYTICS]}>
                            <DashboardPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/users"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.MANAGE_USERS]}>
                            <UsersPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/config"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_CONFIG]}>
                            <ConfigPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/tracking"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_VISITS, APP_PERMISSIONS.VIEW_LIVE_TRACKING]}>
                            <TrackingPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/products"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.MANAGE_PRODUCTS]}>
                            <ProductsPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/shops"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.MANAGE_PRODUCTS]}>
                            <ShopsPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/visits"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_VISITS, APP_PERMISSIONS.VIEW_LIVE_TRACKING]}>
                            <TrackingPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/orders"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_ORDERS]}>
                            <OrdersSalesPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/sales"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.VIEW_ORDERS]}>
                            <OrdersSalesPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/forms"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.MANAGE_FORMS]}>
                            <FormsPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/roles"
                element={
                    <AppLayout>
                        <ProtectedPermissionRoute requiredPermissions={[APP_PERMISSIONS.MANAGE_USERS]}>
                            <RolesPage />
                        </ProtectedPermissionRoute>
                    </AppLayout>
                }
            />
            <Route
                path="/unauthorized"
                element={
                    <AppLayout>
                        {hasAnyAppPermission && defaultRoute !== '/unauthorized' ? (
                            <Navigate to={defaultRoute} replace />
                        ) : (
                            <UnauthorizedPage />
                        )}
                    </AppLayout>
                }
            />
            <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Routes>
    );
}

export default function App() {
    return (
        <Router>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </Router>
    );
}
