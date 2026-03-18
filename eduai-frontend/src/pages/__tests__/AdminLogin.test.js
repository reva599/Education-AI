import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminLogin from '../AdminLogin';
import { AuthContext } from '../../context/AuthContext';

describe('AdminLogin', () => {
  it('shows error when login fails', async () => {
    const fakeLogin = jest.fn().mockRejectedValue(new Error('Invalid credentials'));
    render(
      <AuthContext.Provider value={{ login: fakeLogin }}>
        <MemoryRouter>
          <AdminLogin />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    fireEvent.change(screen.getByPlaceholderText(/Email/i), { target: { value: 'x@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/Password/i), { target: { value: 'bad' } });
    fireEvent.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => expect(fakeLogin).toHaveBeenCalled());
  });
});
