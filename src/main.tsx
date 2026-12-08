import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import { StoreRoutes } from './routes';
import './styles.css';

const container = document.getElementById('root')!;
const app = <StrictMode><BrowserRouter><StoreRoutes /></BrowserRouter></StrictMode>;

if (container.dataset.path === (window.location.pathname.replace(/\/+$/, '') || '/') && !window.location.search) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
