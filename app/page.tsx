'use client';

import { useEffect, useRef, useState } from 'react';

type KeyAction = 'shift' | 'delete' | 'numbers' | 'letters' | 'space' | 'return';
type Key = { label?: string; value?: string; icon?: string; action?: KeyAction; dark?: boolean };

const letters = [
  ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х'],
  ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'э'],
  ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю'],
];

const digits = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '₽', '&', '@', '“'],
  ['.', ',', '?', '!', '’', '№', '%', '+', '='],
];

const toolbar = [
  { icon: '/figma-assets/ai.svg', label: 'AI' },
  { icon: '/figma-assets/paste.svg', label: 'Вставить' },
  { icon: '/figma-assets/translate.svg', label: 'Перевести' },
  { icon: '/figma-assets/settings.svg', label: 'Настройки' },
];

export default function Home() {
  const [text, setText] = useState('');
  const [shift, setShift] = useState(false);
  const [numeric, setNumeric] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const resizeInput = () => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = '52px';
    input.style.height = `${Math.min(Math.max(input.scrollHeight, 52), 168)}px`;
  };

  useEffect(resizeInput, [text]);

  const insert = (value: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + value + text.slice(end);
    setText(next);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + value.length, start + value.length);
    });
  };

  const remove = () => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    if (start !== end) {
      setText(text.slice(0, start) + text.slice(end));
      requestAnimationFrame(() => input?.setSelectionRange(start, start));
      return;
    }
    if (start === 0) return;
    setText(text.slice(0, start - 1) + text.slice(end));
    requestAnimationFrame(() => input?.setSelectionRange(start - 1, start - 1));
  };

  const press = (key: Key) => {
    if (key.action === 'shift') return setShift((value) => !value);
    if (key.action === 'delete') return remove();
    if (key.action === 'numbers') {
      setNumeric(true);
      setShift(false);
      return;
    }
    if (key.action === 'letters') {
      setNumeric(false);
      return;
    }
    if (key.action === 'space') return insert(' ');
    if (key.action === 'return') return insert('\n');
    if (key.value) {
      insert(shift ? key.value.toUpperCase() : key.value);
      if (shift) setShift(false);
    }
  };

  const sourceRows = numeric ? digits : letters;
  const rows: Key[][] = sourceRows.map((row) => row.map((value) => ({
    value,
    label: shift ? value.toUpperCase() : value.toUpperCase(),
  })));

  rows[2] = [
    { icon: '/figma-assets/shift.svg', action: 'shift' },
    ...rows[2],
    { icon: '/figma-assets/delete.svg', action: 'delete' },
  ];

  return (
    <main className="page">
      <section className="phone" aria-label="Прототип клавиатуры">
        <div className="status-bar" aria-hidden="true">
          <span className="time">9:41</span>
          <img className="notch" src="/figma-assets/notch.svg" alt="" />
          <div className="status-icons">
            <img src="/figma-assets/signal.svg" alt="" />
            <img src="/figma-assets/wifi.svg" alt="" />
            <span className="battery"><i /></span>
          </div>
        </div>

        <textarea
          ref={inputRef}
          className="text-input"
          value={text}
          rows={1}
          placeholder="Напишите текст"
          aria-label="Напишите текст"
          onChange={(event) => setText(event.target.value)}
        />

        <section className="keyboard-panel" aria-label="Экранная клавиатура">
          <div className="keyboard-main">
            <div className="keyboard-toolbar">
              <div className="tool-group">
                {toolbar.map((item) => (
                  <button className="tool" type="button" aria-label={item.label} key={item.label}>
                    <img src={item.icon} alt="" />
                  </button>
                ))}
              </div>
              <div className="suggestions" aria-hidden="true">
                {['Привет', 'Я', 'Ты', 'Ну', 'Да', 'Пошли'].map((word) => <span key={word}>{word}</span>)}
              </div>
              <button className="smile" type="button" aria-label="Эмодзи">
                <img src="/figma-assets/smile.svg" alt="" />
              </button>
            </div>

            <div className="key-rows" role="group" aria-label="Клавиши">
              {rows.map((row, rowIndex) => (
                <div className="key-row" key={rowIndex}>
                  {row.map((key, index) => (
                    <button
                      className={`key ${key.action ? 'key-secondary' : ''} ${key.action === 'shift' && shift ? 'key-selected' : ''}`}
                      type="button"
                      key={`${key.label ?? key.action}-${index}`}
                      aria-label={key.action === 'delete' ? 'Удалить' : key.action === 'shift' ? 'Регистр' : key.label}
                      onClick={() => press(key)}
                    >
                      {key.icon ? <img src={key.icon} alt="" /> : key.label}
                    </button>
                  ))}
                </div>
              ))}

              <div className="key-row bottom-row">
                <button className="key key-secondary" type="button" onClick={() => press({ action: numeric ? 'letters' : 'numbers' })}>{numeric ? 'АБВ' : '123'}</button>
                <button className="key key-secondary icon-key" type="button" aria-label="Язык"><img src="/figma-assets/globe.svg" alt="" /></button>
                <button className="key" type="button" onClick={() => insert(',')}>,</button>
                <button className="key space-key" type="button" onClick={() => press({ action: 'space' })}>
                  <span><img src="/figma-assets/left.svg" alt="" /> Русский <img src="/figma-assets/right.svg" alt="" /></span>
                </button>
                <button className="key" type="button" onClick={() => insert('.')}>.</button>
                <button className="key enter-key" type="button" aria-label="Ввод" onClick={() => press({ action: 'return' })}><img src="/figma-assets/enter.svg" alt="" /></button>
              </div>
            </div>
          </div>

          <div className="keyboard-footer" aria-hidden="true">
            <img src="/figma-assets/globe.svg" alt="" />
            <span className="microphone"><i /></span>
          </div>
          <div className="home-indicator" />
        </section>
      </section>
    </main>
  );
}
