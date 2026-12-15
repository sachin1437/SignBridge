import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './store/index.js';
import { setRecognitionProvider } from './ai/RecognitionProvider.js';
import { MediaPipeIslProvider } from './ai/MediaPipeIslProvider.js';
import { ToastProvider } from './context/ToastContext.jsx';
import App from './App.jsx';
import './styles/index.css';

setRecognitionProvider(new MediaPipeIslProvider());

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
