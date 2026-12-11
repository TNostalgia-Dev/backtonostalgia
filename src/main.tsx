import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import { App } from './App';
import { forgetStoredSession, getSupabase } from './api/supabase';
import { AudioProvider } from './audio/AudioProvider';
import { createAudioEngine } from './audio/engine';
import { loadAudioSettings } from './audio/settings';
import { createAuthApi } from './auth/authApi';
import { AuthProvider } from './auth/AuthProvider';
import { createGameApi } from './game/gameApi';
import { GameApiContext } from './game/gameContext';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root');

const authApi = createAuthApi(getSupabase(), forgetStoredSession);
const gameApi = createGameApi(getSupabase());
const audioEngine = createAudioEngine(undefined, loadAudioSettings());

createRoot(root).render(
  <StrictMode>
    <AuthProvider api={authApi}>
      <GameApiContext value={gameApi}>
        <AudioProvider engine={audioEngine}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AudioProvider>
      </GameApiContext>
    </AuthProvider>
  </StrictMode>,
);
