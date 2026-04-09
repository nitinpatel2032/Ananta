import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { locationService, userService } from '../services/api';

// Fix default marker icons in bundlers
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEFAULT_CENTER = [20.5937, 78.9629]; // India center fallback

export default function TrackingPage() {
    const [users, setUsers] = useState([]);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [locations, setLocations] = useState([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [loadingLocations, setLoadingLocations] = useState(false);

    const loadUsers = useCallback(async () => {
        setLoadingUsers(true);
        try {
            const response = await userService.getUsers({ limit: 200 });
            const fetchedUsers = response.data?.data || [];
            setUsers(fetchedUsers);

            if (fetchedUsers.length > 0 && !selectedEmployeeId) {
                setSelectedEmployeeId(fetchedUsers[0]._id);
            }
        } catch (error) {
            console.error('Failed to load users for tracking', error);
        } finally {
            setLoadingUsers(false);
        }
    }, [selectedEmployeeId]);

    const loadLocations = useCallback(async (employeeId, dateRange = {}) => {
        setLoadingLocations(true);
        try {
            const response = await locationService.getLocationHistory({
                employeeId,
                limit: 500,
                ...dateRange,
            });

            const rows = response.data?.data || [];
            const ordered = [...rows].sort(
                (a, b) => new Date(a.timestamp || a.createdAt) - new Date(b.timestamp || b.createdAt)
            );
            setLocations(ordered);
        } catch (error) {
            console.error('Failed to load location history', error);
            setLocations([]);
        } finally {
            setLoadingLocations(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    useEffect(() => {
        if (!selectedEmployeeId) {
            return;
        }

        const dateRange = {};
        if (startDate) {
            dateRange.startDate = startDate;
        }
        if (endDate) {
            dateRange.endDate = endDate;
        }

        loadLocations(selectedEmployeeId, dateRange);
    }, [selectedEmployeeId, startDate, endDate, loadLocations]);

    const mapCenter = useMemo(() => {
        if (locations.length === 0) return DEFAULT_CENTER;
        const last = locations[locations.length - 1];
        return [last.latitude, last.longitude];
    }, [locations]);

    const selectedEmployee = useMemo(
        () => users.find((user) => user._id === selectedEmployeeId),
        [users, selectedEmployeeId]
    );

    const dailyTrackingRows = useMemo(() => {
        const groupedByDay = locations.reduce((accumulator, location) => {
            const timestamp = new Date(location.timestamp || location.date || location.createdAt);
            const dayKey = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}-${String(timestamp.getDate()).padStart(2, '0')}`;

            if (!accumulator[dayKey]) {
                accumulator[dayKey] = [];
            }

            accumulator[dayKey].push(location);
            return accumulator;
        }, {});

        return Object.entries(groupedByDay)
            .map(([day, dayLocations]) => {
                const ordered = [...dayLocations].sort(
                    (a, b) => new Date(a.timestamp || a.date || a.createdAt) - new Date(b.timestamp || b.date || b.createdAt)
                );

                const startTimestamp = new Date(ordered[0].timestamp || ordered[0].date || ordered[0].createdAt);
                const endTimestamp = new Date(
                    ordered[ordered.length - 1].timestamp || ordered[ordered.length - 1].date || ordered[ordered.length - 1].createdAt
                );

                const durationMs = Math.max(0, endTimestamp - startTimestamp);
                const totalMinutes = Math.floor(durationMs / (1000 * 60));
                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;

                return {
                    day,
                    startTime: startTimestamp,
                    endTime: endTimestamp,
                    durationLabel: `${hours}h ${minutes}m`,
                    totalPoints: ordered.length,
                };
            })
            .sort((a, b) => new Date(b.day) - new Date(a.day));
    }, [locations]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Visits & Tracking</h1>
                <button
                    onClick={() => {
                        if (!selectedEmployeeId) {
                            return;
                        }

                        const dateRange = {};
                        if (startDate) {
                            dateRange.startDate = startDate;
                        }
                        if (endDate) {
                            dateRange.endDate = endDate;
                        }

                        loadLocations(selectedEmployeeId, dateRange);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    disabled={loadingLocations || !selectedEmployeeId}
                >
                    {loadingLocations ? 'Refreshing...' : 'Refresh'}
                </button>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Employee
                        </label>
                        <select
                            className="w-full border rounded-lg px-3 py-2"
                            value={selectedEmployeeId}
                            onChange={(e) => setSelectedEmployeeId(e.target.value)}
                            disabled={loadingUsers}
                        >
                            {users.length === 0 ? (
                                <option value="">No users found</option>
                            ) : (
                                users.map((user) => (
                                    <option key={user._id} value={user._id}>
                                        {user.firstName} {user.lastName} ({user.role?.displayName || user.role?.name || 'User'})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
                <h2 className="text-lg font-semibold mb-3">Daily Tracking Summary</h2>
                {dailyTrackingRows.length === 0 ? (
                    <div className="text-sm text-gray-600">No tracking records found for selected range.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Start Time</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Stop Time</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Duration</th>
                                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Points</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dailyTrackingRows.map((row) => (
                                    <tr key={row.day} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3">{row.day}</td>
                                        <td className="px-4 py-3">{row.startTime.toLocaleTimeString()}</td>
                                        <td className="px-4 py-3">{row.endTime.toLocaleTimeString()}</td>
                                        <td className="px-4 py-3">{row.durationLabel}</td>
                                        <td className="px-4 py-3">{row.totalPoints}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-lg shadow p-4">
                <div className="mb-3 text-sm text-gray-600">
                    {selectedEmployee ? (
                        <span>
                            Showing location points for <strong>{selectedEmployee.firstName} {selectedEmployee.lastName}</strong>
                        </span>
                    ) : (
                        <span>Select an employee to view tracking</span>
                    )}
                </div>

                <div className="h-[500px] rounded overflow-hidden border">
                    <MapContainer center={mapCenter} zoom={13} className="h-full w-full" scrollWheelZoom>
                        <TileLayer
                            attribution='&copy; OpenStreetMap contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {locations.map((loc, index) => (
                            <Marker key={loc._id || index} position={[loc.latitude, loc.longitude]}>
                                <Popup>
                                    <div className="text-sm">
                                        <div><strong>Lat:</strong> {loc.latitude}</div>
                                        <div><strong>Lng:</strong> {loc.longitude}</div>
                                        <div><strong>Time:</strong> {new Date(loc.timestamp || loc.createdAt).toLocaleString()}</div>
                                        <div><strong>Accuracy:</strong> {loc.accuracy ?? 'N/A'}</div>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>

                <div className="mt-4 text-sm text-gray-600">
                    Total points: <strong>{locations.length}</strong>
                </div>
            </div>
        </div>
    );
}
