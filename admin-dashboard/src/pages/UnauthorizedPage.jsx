import React from 'react';

export default function UnauthorizedPage() {
    return (
        <div className="min-h-[60vh] flex items-center justify-center">
            <div className="bg-white shadow rounded-lg p-8 text-center max-w-md">
                <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
                <p className="text-gray-600">
                    You do not have permission to view this page.
                </p>
            </div>
        </div>
    );
}
