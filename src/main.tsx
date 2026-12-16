import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initNativeAds } from './ads/initAds';

createRoot(document.getElementById('root')!).render(<App />);

void initNativeAds();
