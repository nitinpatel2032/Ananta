import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { NAV_ITEMS } from '../utils/permissions';

export default function Sidebar() {
    const { hasAnyPermission } = useContext(AuthContext);
    const visibleNavItems = NAV_ITEMS.filter((item) =>
        hasAnyPermission(item.requiredPermissions)
    );

    return (
        <div className="w-64 bg-gray-900 text-white h-screen fixed top-0 left-0 p-4 overflow-y-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold">Field Sales</h1>
                <p className="text-sm text-gray-400">Admin Panel</p>
            </div>

            <nav className="space-y-2">
                {visibleNavItems.map((item) => (
                    <NavLink key={item.to} to={item.to} icon={item.icon} label={item.label} />
                ))}
            </nav>
        </div>
    );
}

function NavLink({ to, icon, label }) {
    return (
        <Link
            to={to}
            className="flex items-center space-x-3 px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
        >
            <span>{icon}</span>
            <span>{label}</span>
        </Link>
    );
}
