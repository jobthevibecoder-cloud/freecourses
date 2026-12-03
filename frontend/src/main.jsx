import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { LearnerProvider } from './learner.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <LearnerProvider>
      <App />
    </LearnerProvider>
  </BrowserRouter>
);