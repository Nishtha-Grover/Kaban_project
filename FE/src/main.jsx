import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ConfettiLayer } from './components/ui/ConfettiLayer.jsx';
import { ToastStack } from './components/ui/ToastStack.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { BoardProvider } from './context/BoardContext.jsx';
import { FocusProvider } from './context/FocusContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { UIProvider } from './context/UIContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <UIProvider>
          <AuthProvider>
            <BoardProvider>
              <FocusProvider>
                <App />
                <ConfettiLayer />
                <ToastStack />
              </FocusProvider>
            </BoardProvider>
          </AuthProvider>
        </UIProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
);
