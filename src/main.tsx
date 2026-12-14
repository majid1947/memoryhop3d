import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initNativeAdMob } from './ads/nativeAdMob';

createRoot(document.getElementById('root')!).render(<App />);

void initNativeAdMob();
