import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { normalizeErrors } from '../utils/validation';

export default function AdminLogin() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors([]);
    try {
      await login({ email, password });
      navigate('/admin');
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
        <h1>Admin Login</h1>
        <p className="form-note">Use admin credentials to manage courses, quizzes, and members.</p>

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
      </section>
    </div>
  );
}
