import './style.css';

const environment = import.meta.env.VITE_APP_ENV || 'development';
document.querySelector('#environment').textContent = environment;
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
document.querySelector('#backend').textContent = url && key
  ? 'Supabase 설정 있음 · 연결 검증 전'
  : 'Supabase 개발 프로젝트 연결 대기';
