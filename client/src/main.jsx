import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppProvider } from './components/AppContext.jsx';
import './styles.css';

// The single-file demo opens from a file/preview URL, so it uses #/ routes.
const Router = import.meta.env.VITE_DEMO === '1' ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <AppProvider>
        <App />
      </AppProvider>
    </Router>
  </React.StrictMode>
);
