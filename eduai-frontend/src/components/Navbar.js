import React, { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Avatar from './Avatar';
import eduaiLogo from '../assets/eduai-logo.svg';

export default function Navbar() {
  const { userType, user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const navLinkClass = ({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-shell">
        <Link to="/" className="brand" aria-label="EduAI home">
          <img src={eduaiLogo} alt="EduAI logo" className="brand-logo" />
          <span className="brand-name">EduAI</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/courses" className={navLinkClass}>Courses</NavLink>
          <NavLink to="/certificates" className={navLinkClass}>Certificates</NavLink>

          {userType === 'student' && (
            <>
              <Link to="/dashboard" className="nav-user-chip" aria-label="Open dashboard">
                <Avatar src={user?.profileImageUrl} name={user?.name || 'Student'} size={30} />
                <span className="nav-user-name">{user?.name || 'Student'}</span>
              </Link>
              <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
              <button onClick={handleLogout} className="btn btn-danger btn-small" type="button">
                Logout
              </button>
            </>
          )}

          {userType === 'admin' && (
            <>
              <NavLink to="/admin" className={navLinkClass}>Admin</NavLink>
              <button onClick={handleLogout} className="btn btn-danger btn-small" type="button">
                Logout
              </button>
            </>
          )}

          {!userType && (
            <>
              <NavLink to="/login" className={navLinkClass}>Student Login</NavLink>
              <NavLink to="/admin/login" className={navLinkClass}>Admin Login</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
