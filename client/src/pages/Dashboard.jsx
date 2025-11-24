import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [myGroups, setMyGroups] = useState([]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await api.get('/groups/my');
        setMyGroups(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchGroups();
  }, []);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Welcome, {user.username}</h1>
        <nav>
          <Link to="/create-group" style={{ marginRight: '1rem' }}>Create Group</Link>
          <Link to="/groups" style={{ marginRight: '1rem' }}>Find Groups</Link>
          <Link to="/challenges" style={{ marginRight: '1rem' }}>Challenges</Link>
          <Link to="/approvals" style={{ marginRight: '1rem' }}>Approvals</Link>
          <button onClick={logout} className="btn-secondary">Logout</button>
        </nav>
      </header>
      <main>
        <section>
          <h2>My Groups</h2>
          {myGroups.length === 0 ? (
            <p>You haven't joined any groups yet.</p>
          ) : (
            <div className="group-grid">
              {myGroups.map(group => (
                <div key={group.id} className="group-card">
                  <h3>{group.name}</h3>
                  <p>Tag #{group.tag_number}</p>
                  <p>{group.description}</p>
                  <Link to={`/groups/${group.id}`} className="btn-primary" style={{ display: 'inline-block', marginTop: '0.5rem', textDecoration: 'none', fontSize: '0.9rem' }}>View Group</Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
