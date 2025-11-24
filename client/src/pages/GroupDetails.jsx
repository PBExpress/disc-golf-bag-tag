import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const GroupDetails = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [group, setGroup] = useState(null);
    const [error, setError] = useState('');
    const [editMode, setEditMode] = useState(false);
    const [tags, setTags] = useState({});

    const fetchGroup = async () => {
        try {
            const res = await api.get(`/groups/${id}`);
            setGroup(res.data);
            // Initialize tags state
            const initialTags = {};
            res.data.members.forEach(m => {
                initialTags[m.id] = m.tag_number;
            });
            setTags(initialTags);
        } catch (err) {
            setError('Failed to fetch group details.');
        }
    };

    useEffect(() => {
        fetchGroup();
    }, [id]);

    const handleTagChange = (userId, value) => {
        setTags({ ...tags, [userId]: parseInt(value) });
    };

    const saveTags = async () => {
        try {
            await api.put(`/groups/${id}/tags`, { tags });
            setEditMode(false);
            fetchGroup();
        } catch (err) {
            alert('Failed to update tags');
        }
    };

    if (error) return <div className="error">{error}</div>;
    if (!group) return <div>Loading...</div>;

    const myMember = group.members.find(m => m.id === user.id);
    const isAdmin = myMember?.role === 'admin';

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {group.picture_url && (
                        <img
                            src={`http://localhost:5000${group.picture_url}`}
                            alt={group.name}
                            style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                    )}
                    <div>
                        <h2>{group.name}</h2>
                        <p>{group.description}</p>
                    </div>
                </div>
                <Link to="/" className="btn-secondary">Back to Dashboard</Link>
            </header>

            {isAdmin && (
                <section style={{ marginBottom: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                    <h3>Admin Tools</h3>
                    {!editMode ? (
                        <button onClick={() => setEditMode(true)} className="btn-primary">Distribute Tags</button>
                    ) : (
                        <div>
                            <button onClick={saveTags} className="btn-primary" style={{ marginRight: '0.5rem' }}>Save Changes</button>
                            <button onClick={() => setEditMode(false)} className="btn-secondary">Cancel</button>
                        </div>
                    )}
                </section>
            )}

            <section>
                <h3>Leaderboard</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '0.5rem' }}>Tag #</th>
                            <th style={{ padding: '0.5rem' }}>Player</th>
                            <th style={{ padding: '0.5rem' }}>Role</th>
                            <th style={{ padding: '0.5rem' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {group.members.map(member => (
                            <tr key={member.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '0.5rem', fontWeight: 'bold' }}>
                                    {editMode ? (
                                        <input
                                            type="number"
                                            value={tags[member.id]}
                                            onChange={(e) => handleTagChange(member.id, e.target.value)}
                                            style={{ width: '50px' }}
                                        />
                                    ) : (
                                        member.tag_number
                                    )}
                                </td>
                                <td style={{ padding: '0.5rem' }}>
                                    {member.username} {member.id === user.id && '(You)'}
                                </td>
                                <td style={{ padding: '0.5rem' }}>{member.role}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    {!editMode && myMember && member.id !== user.id && (
                                        <Link to={`/groups/${id}/challenge?opponent=${member.id}`} className="btn-primary" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem', textDecoration: 'none' }}>
                                            Challenge
                                        </Link>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
};

export default GroupDetails;
