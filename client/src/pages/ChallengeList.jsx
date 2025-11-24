import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const ChallengeList = () => {
    const { user } = useAuth();
    const [challenges, setChallenges] = useState([]);
    const [error, setError] = useState('');
    const [submittingId, setSubmittingId] = useState(null);
    const [scores, setScores] = useState({}); // { challengeId: { userId: score } }

    const fetchChallenges = async () => {
        try {
            const res = await api.get('/challenges');
            setChallenges(res.data);
        } catch (err) {
            setError('Failed to fetch challenges.');
        }
    };

    useEffect(() => {
        fetchChallenges();
    }, []);

    const handleRespond = async (id, status) => {
        try {
            await api.put(`/challenges/${id}/status`, { status });
            fetchChallenges();
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const handleScoreChange = (challengeId, userId, value) => {
        setScores(prev => ({
            ...prev,
            [challengeId]: {
                ...prev[challengeId],
                [userId]: value
            }
        }));
    };

    const handleSubmitResult = async (challengeId) => {
        const challengeScores = scores[challengeId];
        if (!challengeScores || Object.keys(challengeScores).length === 0) {
            alert('Enter scores');
            return;
        }

        try {
            await api.post(`/challenges/${challengeId}/result`, {
                scores: challengeScores
            });
            alert('Result submitted! Pending approval.');
            setSubmittingId(null);
            fetchChallenges();
        } catch (err) {
            alert('Failed to submit result');
        }
    };

    return (
        <div className="dashboard-container">
            <h2>My Challenges</h2>
            {error && <p className="error">{error}</p>}
            <div className="group-grid">
                {challenges.map(c => {
                    const myParticipant = c.participants?.find(p => p.username === user.username); // Assuming username match or add ID to participant query
                    // Actually we need user ID in participants list from backend.
                    // Let's rely on the fact that we can filter by something or just show all.

                    return (
                        <div key={c.id} className="group-card">
                            <p><strong>Group:</strong> {c.group_name}</p>
                            <p><strong>Date:</strong> {new Date(c.battle_date).toLocaleDateString()}</p>
                            <p><strong>Status:</strong> <span className={`status-${c.status}`}>{c.status}</span></p>

                            <div style={{ margin: '0.5rem 0' }}>
                                <strong>Participants:</strong>
                                <ul style={{ listStyle: 'none', padding: 0 }}>
                                    {c.participants?.map((p, idx) => (
                                        <li key={idx}>
                                            {p.username} - {p.status} {p.score !== null && `(Score: ${p.score})`}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {c.my_status === 'pending' && c.status === 'pending' && (
                                <div>
                                    <button onClick={() => handleRespond(c.id, 'accepted')} className="btn-primary" style={{ marginRight: '0.5rem' }}>Accept</button>
                                    <button onClick={() => handleRespond(c.id, 'declined')} className="btn-secondary">Decline</button>
                                </div>
                            )}

                            {c.status === 'accepted' && (
                                <div>
                                    {submittingId === c.id ? (
                                        <div style={{ marginTop: '0.5rem' }}>
                                            {c.participants?.map((p, idx) => (
                                                <div key={idx} style={{ marginBottom: '0.5rem' }}>
                                                    <label style={{ marginRight: '0.5rem' }}>{p.username}:</label>
                                                    <input
                                                        type="number"
                                                        placeholder="Score"
                                                        // We need user ID here. The backend query for participants returns username, status, score. 
                                                        // I should update backend to return user_id as well.
                                                        // Assuming I fix backend, let's assume p.user_id exists.
                                                        // Wait, I need to fix backend query first.
                                                        // For now, let's assume I'll fix it.
                                                        onChange={e => handleScoreChange(c.id, p.user_id, e.target.value)}
                                                        style={{ width: '80px', padding: '0.25rem' }}
                                                    />
                                                </div>
                                            ))}
                                            <button onClick={() => handleSubmitResult(c.id)} className="btn-primary">Submit</button>
                                            <button onClick={() => setSubmittingId(null)} className="btn-secondary" style={{ marginLeft: '0.5rem' }}>Cancel</button>
                                        </div>
                                    ) : (
                                        <button onClick={() => setSubmittingId(c.id)} className="btn-primary">Enter Result</button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ChallengeList;
