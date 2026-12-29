import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import './styles/base.css';
import './styles/layout.css';
import './styles/home.css';
import './styles/pages.css';
import './styles/tools.css';
import './styles/account.css';
import App from './App.jsx';

const Router = __DEMO__ ? HashRouter : BrowserRouter; // a file opened on a phone has no server to answer page addresses
createRoot(document.getElementById('root')).render(<StrictMode><Router><App /></Router></StrictMode>);
