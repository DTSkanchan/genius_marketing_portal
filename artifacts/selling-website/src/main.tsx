import { createRoot } from 'react-dom/client';

import App from './App';

import './index.css';
import './styles/v3/bootstrap-subset.css';
import './styles/v3/shell.css';
import './styles/v3/home-parity.css';

createRoot(document.getElementById('root')!).render(<App />);
