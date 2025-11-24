import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PrivateRoute from './components/PrivateRoute';
import CreateGroup from './pages/CreateGroup';
import GroupList from './pages/GroupList';
import GroupDetails from './pages/GroupDetails';
import IssueChallenge from './pages/IssueChallenge';
import ChallengeList from './pages/ChallengeList';
import ApprovalList from './pages/ApprovalList';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<PrivateRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/create-group" element={<CreateGroup />} />
            <Route path="/groups" element={<GroupList />} />
            <Route path="/groups/:id" element={<GroupDetails />} />
            <Route path="/groups/:groupId/challenge" element={<IssueChallenge />} />
            <Route path="/challenges" element={<ChallengeList />} />
            <Route path="/approvals" element={<ApprovalList />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
