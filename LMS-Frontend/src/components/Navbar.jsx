import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <div>
      {/* Top Bar preserving original contact and social icons */}
      <div id="top">
        <div className="top-left">
          <a href="mailto:nagulantharan26@gmail.com" className="fa fa-envelope">
            {' '}nagulantharan26@gmail.com
          </a>
          <a href="tel:+919360405478" className="fa fa-phone">
            {' '}+91-9360405478
          </a>
        </div>
        <div className="top-right">
          <a href="https://www.facebook.com/profile.php?id=100085348140505" target="_blank" rel="noreferrer" className="fa fa-facebook"></a>
          <a href="#" className="fa fa-instagram"></a>
          <a href="https://x.com/Nagulantharan" target="_blank" rel="noreferrer" className="fa fa-twitter"></a>
        </div>
      </div>

      {/* Main Navigation Menu Bar */}
      <div id="menu">
        <div id="logo">
          <Link to="/">
            LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
          </Link>
        </div>
        <div id="menu1">
          <ul>
            <Link to="/home">
              <li className={`fa fa-home ${location.pathname === '/home' || location.pathname === '/' ? 'active' : ''}`}>
                Home
              </li>
            </Link>
            <Link to="/gallery">
              <li className={`fa fa-image ${location.pathname === '/gallery' ? 'active' : ''}`}>
                Gallery
              </li>
            </Link>
            {!user ? (
              <>
                <Link to="/admin-login">
                  <li className={`fa fa-user-secret ${location.pathname === '/admin-login' ? 'active' : ''}`}>
                    Admin Login
                  </li>
                </Link>
                <Link to="/register">
                  <li className={`fa fa-registered ${location.pathname === '/register' ? 'active' : ''}`}>
                    Register
                  </li>
                </Link>
                <Link to="/login">
                  <li className={`fa fa-user ${location.pathname === '/login' ? 'active' : ''}`}>
                    Login
                  </li>
                </Link>
              </>
            ) : (
              <>
                <Link to="/dashboard">
                  <li className={`fa fa-dashboard ${location.pathname.startsWith('/dashboard') ? 'active' : ''}`}>
                    Dashboard
                  </li>
                </Link>
                <li className="fa fa-sign-out" onClick={logout} style={{ cursor: 'pointer' }}>
                  Logout ({user.name.split(' ')[0]})
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
