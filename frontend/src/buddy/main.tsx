import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BuddyApp } from './BuddyApp';
import './buddy.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');

createRoot(root).render(
  <StrictMode>
    <BuddyApp />
  </StrictMode>,
);
