import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { NeonAuthUIProvider } from '@neondatabase/auth-ui';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { authClient } from './neon.js';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <NeonAuthUIProvider authClient={authClient} emailOTP>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </NeonAuthUIProvider>
);