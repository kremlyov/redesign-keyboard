import type { Metadata } from 'next';
import KeyboardDemo from '../keyboard-demo';
import './alice.css';

export const metadata: Metadata = {
  title: 'Клавиатура с Алисой',
  description: 'Интерактивный прототип панели инструментов клавиатуры с кнопкой Алиса AI.',
};

export default function AlicePage() {
  return <KeyboardDemo alice />;
}
