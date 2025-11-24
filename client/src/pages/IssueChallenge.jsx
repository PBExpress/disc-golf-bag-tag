import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const IssueChallenge = () => {
    const { groupId } = useParams();
    const [searchParams] = useSearchParams();
    const preSelectedOpponent = searchParams.get('opponent');

    const navigate = useNavigate();
    const { user } = useAuth();

    const [members, setMembers] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [date, setDate] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchMembers = async () => {
            try {
                const res = await api.get(`/groups/${groupId}`);
                // Filter out self
                setMembers(res.data.members.filter(m => m.id !== user.id));
                if (preSelectedOpponent) {
                    setSelectedIds([parseInt(preSelectedOpponent)]);
                }
            } catch (err) {
                setError('Failed to load members');
            }
        };
        fetchMembers();
    }, [groupId, user.id, preSelectedOpponent]);

    const handleCheckboxChange = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(sid => sid !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (selectedIds.length === 0) {
            setError('Select at least one opponent');
            return;
        }

        try {
            await api.post('/challenges', {
                group_id: groupId,
                participant_ids: [user.id, ...selectedIds],
                date
            });
            navigate(`/groups/${groupId}`);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to issue challenge');
        }
    };

    return (
        <div className="auth-container">
            <h2>Issue Challenge</h2>
            {error && <p className="error">{error}</p>}
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Select Opponents</label>
                    <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '0.5rem' }}>
                        {members.map(m => (
                            <div key={m.id} style={{ marginBottom: '0.5rem' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(m.id)}
                                        onChange={() => handleCheckboxChange(m.id)}
                                    />
                                    <span>{m.username} (Tag #{m.tag_number})</span>
                                </label>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="form-group">
                    <label>Proposed Date</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        required
                    />
                </div>
                <button type="submit" className="btn-primary">Send Challenge</button>
            </form>
        </div>
    );
};

export default IssueChallenge;
