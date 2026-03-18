import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { normalizeErrors } from '../utils/validation';

export default function UserRegister() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setStatusMessage('');

    if (!name || !email || !password || !confirmPassword) {
      setErrors([{ field: null, msg: 'All fields are required' }]);
      return;
    }

    if (password !== confirmPassword) {
      setErrors([{ field: null, msg: 'Passwords do not match' }]);
      return;
    }

    if (password.length < 6) {
      setErrors([{ field: null, msg: 'Password must be at least 6 characters' }]);
      return;
    }

    setLoading(true);
    try {
      await register({ name, email, password, profileImageUrl });
      setStatusMessage('Account created successfully. Redirecting to login...');
      setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setErrors(normalizeErrors(err));
    } finally {
      setLoading(false);
    }
  };

  const nameError = errors.find((f) => f.field === 'name');
  const emailError = errors.find((f) => f.field === 'email');
  const profileImageError = errors.find((f) => f.field === 'profileImageUrl');
  const passwordError = errors.find((f) => f.field === 'password');
  const confirmPasswordError = errors.find((f) => f.field === 'confirmPassword');
  const genericError = errors.find((f) => !f.field);

  return (
    <div className="page auth-page">
      <section className="surface-card auth-card">
        <h1>Create Account</h1>
        <p className="form-note">Register as a student to access courses and quizzes.</p>

        <form onSubmit={submit}>
          <div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              type="text"
            />
            {nameError && <div className="field-error">{nameError.msg}</div>}
          </div>

          <div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
            />
            {emailError && <div className="field-error">{emailError.msg}</div>}
          </div>

          <div>
            <input
              value={profileImageUrl}
              onChange={(e) => setProfileImageUrl(e.target.value)}
              placeholder="Profile Image URL (optional)"
              type="url"
            />
            {profileImageError && <div className="field-error">{profileImageError.msg}</div>}
          </div>

          <div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              type="password"
            />
            {passwordError && <div className="field-error">{passwordError.msg}</div>}
          </div>

          <div>
            <input
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm Password"
              type="password"
            />
            {confirmPasswordError && <div className="field-error">{confirmPasswordError.msg}</div>}
          </div>

          {genericError && <div className="field-error">{genericError.msg}</div>}
          {statusMessage && <div className="status-message">{statusMessage}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="form-note form-note-center">
          Already have an account? <Link to="/login" className="text-link">Login</Link>
        </p>
      </section>
    </div>
  );
}
