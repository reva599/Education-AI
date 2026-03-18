import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { normalizeErrors } from '../utils/validation';

export default function UserLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const { userLogin } = useContext(AuthContext);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setLoading(true);

    try {
      await userLogin({ email, password });
      navigate('/dashboard');
    } catch (err) {
      setErrors(normalizeErrors(err));
    } finally {
      setLoading(false);
    }
  };

  const emailError = errors.find((f) => f.field === 'email');
  const passwordError = errors.find((f) => f.field === 'password');
  const genericError = errors.find((f) => !f.field);

  return (
    <div className="page auth-page">
      <section className="surface-card auth-card">
        <h1>Student Login</h1>
        <p className="form-note">Sign in to continue your learning path.</p>

        <form onSubmit={submit}>
          <div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
              required
            />
            {emailError && <div className="field-error">{emailError.msg}</div>}
          </div>

          <div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              type="password"
              required
            />
            {passwordError && <div className="field-error">{passwordError.msg}</div>}
          </div>

          {genericError && <div className="field-error">{genericError.msg}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="form-note form-note-center">
          Do not have an account? <Link to="/register" className="text-link">Sign up</Link>
        </p>
      </section>
    </div>
  );
}
