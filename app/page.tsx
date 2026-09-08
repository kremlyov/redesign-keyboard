'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';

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
  const [toolbarMotion, setToolbarMotion] = useState({ scroll: 0, step: 40 });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toolGroupRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const suggestionDragRef = useRef<{ pointerId: number; startX: number; scrollLeft: number } | null>(null);

  const resizeInput = () => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = '52px';
    input.style.height = `${Math.min(Math.max(input.scrollHeight, 52), 168)}px`;
  };

  useEffect(resizeInput, [text]);

  const updateToolbarMotion = useCallback((scrollLeft: number) => {
    const toolGroup = toolGroupRef.current;
    if (!toolGroup) return;
    const gap = Number.parseFloat(
      getComputedStyle(toolGroup).getPropertyValue('--tool-gap'),
    );
    const step = 32 + (Number.isFinite(gap) ? gap : 8);
    setToolbarMotion((current) => {
      const next = { scroll: Math.max(0, scrollLeft), step };
      return current.scroll === next.scroll && current.step === next.step ? current : next;
    });
  }, []);

  useEffect(() => {
    const suggestions = suggestionsRef.current;
    const toolbar = toolGroupRef.current;
    if (!suggestions || !toolbar) return;

    updateToolbarMotion(suggestions.scrollLeft);
    const resizeObserver = new ResizeObserver(() => updateToolbarMotion(suggestions.scrollLeft));
    resizeObserver.observe(toolbar);
    return () => resizeObserver.disconnect();
  }, [updateToolbarMotion]);

  const toolVisibility = (index: number) => {
    if (index === toolbar.length - 1) return 1;
    const start = index * toolbarMotion.step;
    return Math.max(0, Math.min(1, 1 - (toolbarMotion.scroll - start) / toolbarMotion.step));
  };

  const beginSuggestionDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    suggestionDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const moveSuggestions = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = suggestionDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.currentTarget.scrollLeft = drag.scrollLeft + drag.startX - event.clientX;
  };

  const endSuggestionDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (suggestionDragRef.current?.pointerId !== event.pointerId) return;
    suggestionDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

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

  const toolPillRight = 52 + toolbar
    .slice(0, -1)
    .reduce((width, _, index) => width + toolbarMotion.step * toolVisibility(index), 0);
  const suggestionMask = `linear-gradient(to right, transparent 0, transparent ${toolPillRight}px, #000 ${toolPillRight + 20}px, #000 calc(100% - 68px), transparent calc(100% - 48px), transparent 100%)`;

  return (
    <main className="page">
      <section className="phone" aria-label="Прототип клавиатуры">
        <textarea
          ref={inputRef}
          className="text-input"
          value={text}
          rows={1}
          placeholder="Напишите текст"
          aria-label="Напишите текст"
          inputMode="none"
          readOnly
          onChange={(event) => setText(event.target.value)}
          onPointerDown={(event) => {
            event.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
            inputRef.current?.setSelectionRange(text.length, text.length);
          }}
        />

        <section className="keyboard-panel" aria-label="Экранная клавиатура">
          <div className="keyboard-main">
            <div className="keyboard-toolbar">
              <div className="tool-group" ref={toolGroupRef}>
                {toolbar.map((item, index) => {
                  const visibility = toolVisibility(index);
                  const gap = toolbarMotion.step - 32;
                  const style = {
                    width: `${32 * visibility}px`,
                    flexBasis: `${32 * visibility}px`,
                    marginRight: index === toolbar.length - 1 ? '0px' : `${gap * visibility}px`,
                    opacity: visibility,
                    pointerEvents: visibility < 0.15 ? 'none' : 'auto',
                  } satisfies CSSProperties;

                  return (
                    <button
                      className="tool"
                      type="button"
                      aria-label={item.label}
                      aria-hidden={visibility === 0}
                      tabIndex={visibility < 0.15 ? -1 : 0}
                      key={item.label}
                      style={style}
                    >
                      <img
                        src={item.icon}
                        alt=""
                        style={{ transform: `scale(${visibility})` }}
                      />
                    </button>
                  );
                })}
              </div>
              <div
                className="suggestions"
                ref={suggestionsRef}
                aria-label="Подсказки"
                style={{ maskImage: suggestionMask, WebkitMaskImage: suggestionMask }}
                onScroll={(event) => updateToolbarMotion(event.currentTarget.scrollLeft)}
                onPointerDown={beginSuggestionDrag}
                onPointerMove={moveSuggestions}
                onPointerUp={endSuggestionDrag}
                onPointerCancel={endSuggestionDrag}
                onWheel={(event) => {
                  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
                  event.currentTarget.scrollLeft += event.deltaY;
                }}
              >
                <div className="suggestions-track">
                  {['Привет', 'Я', 'Ты', 'Ну', 'Да', 'Пошли'].map((word) => <span key={word}>{word}</span>)}
                </div>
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
            <span className="footer-icon"><img className="footer-language" src="/figma-assets/language-footer.svg" alt="" /></span>
            <span className="footer-icon"><img className="footer-mic" src="/figma-assets/mic-footer.svg" alt="" /></span>
          </div>
        </section>
      </section>
    </main>
  );
}
