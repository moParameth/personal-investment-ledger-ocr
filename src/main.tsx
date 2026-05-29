import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import { initializeAppSettings } from './db/db';
import { seedMockData } from './db/mockData';
import './styles/index.css';

// Initialize database defaults and seed mock data
initializeAppSettings()
  .then(() => seedMockData())
  .catch(console.error);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
