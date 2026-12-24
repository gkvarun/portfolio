import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initProceduralTextures} from './utils/proceduralTextures.ts';

initProceduralTextures();

createRoot(document.getElementById('root')!).render(<App />);
