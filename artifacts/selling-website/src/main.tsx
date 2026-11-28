import { createRoot } from 'react-dom/client';

import App from './App';

import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './styles/fonts.css';
import './index.css';
import './styles/legacy/shell.css';
// Genius V3 design CSS: each file scoped at build time by scripts/v3-scope.mjs (design <link> order).
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/v3/original/style.css';
import './styles/v3/original/modules.css';
import './styles/v3/original/pricing.css';
import './styles/v3/original/bookdemo.css';
import './styles/v3/original/customerportal.css';
import './styles/v3/original/CustomerPortalDashboard.css';
import './styles/v3/portal-additions.css';
import './styles/v3/v3-reset.css';
import './styles/v3/corrections.css';

createRoot(document.getElementById('root')!).render(<App />);
