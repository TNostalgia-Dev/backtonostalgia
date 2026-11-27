import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import { App } from './App';
import { getSupabase } from './api/supabase';
import { createAuthApi } from './auth/authApi';
import { AuthProvider } from './auth/AuthProvider';
import { createGameApi } from './game/gameApi';
import { GameApiContext } from './game/gameContext';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root');

// Los enlaces de los emails vuelven a "Tu cuenta".
const authApi = createAuthApi(getSupabase(), `${window.location.origin}/cuenta`);
const gameApi = createGameApi(getSupabase());

createRoot(root).render(
  <StrictMode>
    <AuthProvider api={authApi}>
      <GameApiContext value={gameApi}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </GameApiContext>
    </AuthProvider>
  </StrictMode>,
);
