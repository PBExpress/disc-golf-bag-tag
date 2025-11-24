import React, { useEffect, useState } from 'react';
import api from '../api';

const ApprovalList = () => {
    const [approvals, setApprovals] = useState([]);
    const [error, setError] = useState('');

    const fetchApprovals = async () => {
        try {
            const res = await api.get('/approvals');
            setApprovals(res.data);
        } catch (err) {
            setError('Failed to fetch approvals.');
        }
    };

    useEffect(() => {
        fetchApprovals();
    }, []);

    const handleVote = async (id, vote) => {
        try {
            await api.post(`/approvals/${id}/vote`, { vote });
            alert('Vote recorded');
            fetchApprovals();
        } catch (err) {
            alert('Failed to vote');
        }
    };

    return (
        <div className="dashboard-container">
            <h2>Pending Approvals</h2>
            {error && <p className="error">{error}</p>}
            {approvals.length === 0 ? (
                <p>No pending approvals.</p>
            ) : (
                <div className="group-grid">
                    {approvals.map(approval => (
                        <div key={approval.id} className="group-card">
                            <h3>Group: {approval.group_name}</h3>
                            <p>Proposed Rank Changes:</p>
                            <pre style={{ background: '#f1f5f9', padding: '0.5rem', borderRadius: '4px' }}>
                                {JSON.stringify(JSON.parse(approval.proposed_rank_changes), null, 2)}
                            </pre>
                            <div style={{ marginTop: '1rem' }}>
                                <button onClick={() => handleVote(approval.id, 'approve')} className="btn-primary" style={{ marginRight: '0.5rem' }}>Approve</button>
                                <button onClick={() => handleVote(approval.id, 'reject')} className="btn-secondary">Reject</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ApprovalList;
