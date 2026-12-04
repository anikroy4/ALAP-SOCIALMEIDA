import { GoogleOAuthProvider } from '@react-oauth/google';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import { store } from './store';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const tree = (
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        {googleClientId ? (
          <GoogleOAuthProvider clientId={googleClientId}>
            <App />
          </GoogleOAuthProvider>
        ) : (
          <App />
        )}
      </BrowserRouter>
    </Provider>
  </StrictMode>
);

createRoot(document.getElementById('root')).render(tree);
