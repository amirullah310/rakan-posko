import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app';
import '../../css/posko-app.css';

const root = document.getElementById('posko-app');

if (root) {
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>,
    );
}

// Service worker hanya didaftarkan pada build produksi (PRD §12.2).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
        void navigator.serviceWorker.register('/sw.js', { scope: '/' });
    });
}
