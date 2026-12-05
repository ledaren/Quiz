import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './theme.css';
import Home from './pages/Home';
import Host from './pages/Host';
import Join from './pages/Join';
import Screen from './pages/Screen';
import Callback from './pages/Callback';
import EditorHome from './pages/EditorHome';
import Editor from './pages/Editor';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host/:code" element={<Host />} />
        <Route path="/join" element={<Join />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/screen/:code" element={<Screen />} />
        <Route path="/callback" element={<Callback />} />
        <Route path="/editor" element={<EditorHome />} />
        <Route path="/editor/:id" element={<Editor />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
