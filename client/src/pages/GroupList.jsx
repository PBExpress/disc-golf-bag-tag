import React, { useEffect, useState } from 'react';
import api from '../api';

const GroupList = () => {
    const [groups, setGroups] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchGroups = async () => {
            try {
                const res = await api.get('/groups');
                setGroups(res.data);
            } catch (err) {
                setError('Failed to fetch groups.');
            }
        };
        fetchGroups();
    }, []);

    const handleJoin = async (groupId) => {
        try {
            await api.post(`/groups/${groupId}/join`);
            alert('Joined group successfully!');
            // Optionally refresh or redirect
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to join group');
        }
    };

    return (
        <div className="dashboard-container">
            <h2>Find Groups</h2>
            {error && <p className="error">{error}</p>}
            <div className="group-grid">
                {groups.map(group => (
                    <div key={group.id} className="group-card">
                        <h3>{group.name}</h3>
                        <p>{group.description}</p>
                        <p><strong>Location:</strong> {group.location || 'N/A'}</p>
                        <button onClick={() => handleJoin(group.id)} className="btn-primary" style={{ marginTop: '1rem' }}>
                            Join Group
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default GroupList;
