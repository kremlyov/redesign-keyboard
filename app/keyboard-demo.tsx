'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { WeatherScreen } from './alice/weather-screen';

type KeyAction = 'shift' | 'delete' | 'numbers' | 'letters' | 'space' | 'return';
type Key = { label?: string; value?: string; icon?: string; action?: KeyAction; dark?: boolean };
type CustomKeyboard = 'smile-right' | 'smile-left' | 'smelo';
type SystemKeyboard = 'ios' | 'yandex';
type ToolbarItem = {
  icon: string;
  label: string;
  kind?: 'settings' | 'mic' | 'smile' | 'expand' | 'alice' | 'apps';
};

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

const toolbar: ToolbarItem[] = [
  { icon: './figma-assets/ai.svg', label: 'AI' },
  { icon: './figma-assets/paste.svg', label: 'Вставить' },
  { icon: './figma-assets/translate.svg', label: 'Перевести' },
  { icon: './figma-assets/settings.svg', label: 'Настройки', kind: 'settings' },
];

const aliceAssets = '../alice-assets';
const aliceToolbar: ToolbarItem[] = [
  { icon: `${aliceAssets}/alice.svg`, label: 'Алиса AI', kind: 'alice' },
  { icon: `${aliceAssets}/verticals.svg`, label: 'AI-инструменты' },
  { icon: `${aliceAssets}/insert.svg`, label: 'Вставить' },
  { icon: `${aliceAssets}/apps.svg`, label: 'Приложения', kind: 'apps' },
];

const smeloToolbar: ToolbarItem[] = [
  { icon: './figma-assets/toolbar-mic.svg', label: 'Микрофон', kind: 'mic' },
  { icon: './figma-assets/ai.svg', label: 'AI' },
  { icon: './figma-assets/translate.svg', label: 'Перевести' },
  { icon: './figma-assets/smile.svg', label: 'Эмодзи', kind: 'smile' },
  { icon: './figma-assets/toolbar-expand.svg', label: 'Смело', kind: 'expand' },
];

const yandexToolbar = [
  { icon: './figma-assets/yandex-toolbar.svg', label: 'Яндекс' },
  { icon: './figma-assets/ai.svg', label: 'AI' },
  { icon: './figma-assets/paste.svg', label: 'Буфер обмена' },
  { icon: './figma-assets/translate.svg', label: 'Перевести' },
  { icon: './figma-assets/settings.svg', label: 'Настройки' },
  { icon: './figma-assets/smile.svg', label: 'Эмодзи' },
];

const isLetterKey = (value?: string) => Boolean(value && /^[а-яё]$/iu.test(value));
const isProMaxCharacterKey = (value?: string) => Boolean(
  value && (isLetterKey(value) || !/^\d$/.test(value)),
);

function KeyboardFooter({ alice = false }: { alice?: boolean }) {
  return (
    <div className="keyboard-footer" aria-hidden="true">
      <span className="footer-icon"><img className="footer-language" src={alice ? `${aliceAssets}/footer-language.svg` : './figma-assets/language-footer.svg'} alt="" /></span>
      <span className="footer-icon"><img className="footer-mic" src={alice ? `${aliceAssets}/footer-mic.svg` : './figma-assets/mic-footer.svg'} alt="" /></span>
    </div>
  );
}

export default function KeyboardDemo({ alice = false }: { alice?: boolean }) {
  const [text, setText] = useState('');
  const [shift, setShift] = useState(true);
  const [numeric, setNumeric] = useState(false);
  const [customKeyboard, setCustomKeyboard] = useState<CustomKeyboard>('smile-right');
  const [systemKeyboard, setSystemKeyboard] = useState<SystemKeyboard | null>(alice ? null : 'yandex');
  const [proMax, setProMax] = useState(false);
  const [promoEnabled, setPromoEnabled] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef(0);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const toolGroupRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const toolbarCollapsedRef = useRef(false);
  const toolbarReopeningRef = useRef(false);
  const aliceCompactRef = useRef(false);
  const suggestionDragRef = useRef<{ pointerId: number; startX: number; scrollLeft: number } | null>(null);
  const keySwipeRef = useRef<{ pointerId: number; startX: number; startY: number; value: string } | null>(null);
  const smileLeft = customKeyboard === 'smile-left';
  const smelo = customKeyboard === 'smelo';
  const inlineSmile = smileLeft || smelo;
  const keyAssets = alice ? aliceAssets : './figma-assets';

  useEffect(() => {
    const input = inputRef.current;
    if (!input || alice) return;
    input.style.height = '52px';
    input.style.height = `${Math.min(Math.max(input.scrollHeight, 52), 168)}px`;
  }, [alice, text]);

  useEffect(() => {
    caretRef.current = Math.min(caretRef.current, text.length);
    inputRef.current?.setSelectionRange(caretRef.current, caretRef.current);
  }, [text]);

  useEffect(() => {
    const suggestions = suggestionsRef.current;
    const toolbar = toolbarRef.current;
    const toolGroup = toolGroupRef.current;
    if (!suggestions || !toolbar || !toolGroup) return;

    const tools = Array.from(toolGroup.querySelectorAll<HTMLButtonElement>('.tool'));
    const settingsTool = toolGroup.querySelector<HTMLButtonElement>('.tool-settings, .tool-apps');
    const expandedToolLabel = alice ? 'Приложения' : 'Настройки';
    const aliceLabel = toolGroup.querySelector<HTMLElement>('.alice-tool-label');
    const promoPill = toolbar.querySelector<HTMLButtonElement>('.promo-pill');
    const suggestionItems = Array.from(suggestions.querySelectorAll<HTMLSpanElement>('span'));
    let frame = 0;
    let step = 42;
    let fullWidth = smelo ? 205 : 172;
    let groupLeft = smelo ? 8 : 6;
    let suggestionBaseStart = smelo ? 219 : 184;
    let promoReservedSpace = promoEnabled && smelo ? 71 : 0;
    let aliceExtra = 0;
    let promoDismissed = false;

    const maxCollapseDistance = () => smelo ? fullWidth - 77 : step * 3 + aliceExtra;

    const readMetrics = () => {
      const styles = getComputedStyle(toolbar);
      const nextStep = Number.parseFloat(styles.getPropertyValue('--tool-step'));
      const nextGroupLeft = Number.parseFloat(styles.getPropertyValue('--tool-group-left'));
      const nextSuggestionBaseStart = Number.parseFloat(styles.getPropertyValue('--suggestion-base-start'));
      const nextPromoReservedSpace = Number.parseFloat(styles.getPropertyValue('--promo-reserved-space'));
      const suggestionEndInset = Number.parseFloat(styles.getPropertyValue('--suggestion-end-inset'));
      step = Number.isFinite(nextStep) ? nextStep : 42;
      groupLeft = Number.isFinite(nextGroupLeft) ? nextGroupLeft : (smelo ? 8 : 6);
      suggestionBaseStart = Number.isFinite(nextSuggestionBaseStart)
        ? nextSuggestionBaseStart
        : (smelo ? 219 : 184);
      promoReservedSpace = Number.isFinite(nextPromoReservedSpace)
        ? nextPromoReservedSpace
        : (promoEnabled && smelo ? 71 : 0);
      if (aliceLabel) {
        // The text starts 2px beyond the icon slot and the next button starts 2px after the pill.
        aliceExtra = aliceCompactRef.current ? 0 : Math.ceil(Number.parseFloat(getComputedStyle(aliceLabel).width)) + 4;
        toolbar.style.setProperty('--alice-extra', `${aliceExtra}px`);
      }
      fullWidth = toolGroup.getBoundingClientRect().width || (smelo ? 205 : smileLeft ? 213 : 172);
      if (alice) {
        suggestionBaseStart = groupLeft + fullWidth + 4;
      }

      const start = suggestionBaseStart + promoReservedSpace;
      const endInset = Number.isFinite(suggestionEndInset) ? suggestionEndInset : 48;
      const contentWidth = suggestionItems.reduce(
        (width, item) => width + item.getBoundingClientRect().width,
        0,
      );
      const maxCollapse = maxCollapseDistance();
      const collapsedStart = start - maxCollapse - promoReservedSpace;
      const availableWidth = Math.max(0, toolbar.clientWidth - endInset - collapsedStart);
      const endSpace = endInset + Math.max(0, availableWidth - contentWidth);
      toolbar.style.setProperty('--suggestion-end-space', `${endSpace}px`);
    };

    const renderMotion = () => {
      frame = 0;
      const currentScroll = Math.max(suggestions.scrollLeft, 0);
      if (aliceExtra > 0 && currentScroll >= maxCollapseDistance() - 0.5) {
        // Remove the label's space from both the track and its scroll position.
        const removedWidth = aliceExtra;
        aliceCompactRef.current = true;
        readMetrics();
        suggestions.scrollTo({ left: currentScroll - removedWidth, behavior: 'instant' });
        if (suggestionDragRef.current) suggestionDragRef.current.scrollLeft -= removedWidth;
      }
      const maxCollapse = maxCollapseDistance();
      const scrollPosition = Math.max(suggestions.scrollLeft, 0);
      const collapse = Math.min(scrollPosition, maxCollapse);
      // Collapse the Alice pill into one slot before starting the original icon stack.
      const aliceCompression = Math.min(collapse, aliceExtra);
      const layoutCollapse = Math.min(collapse - aliceCompression, step * 3);
      const iconDuration = step * 1.5;
      const iconStagger = iconDuration / 2;
      const scales = [0, 1, 2].map((index) => {
        const progress = Math.max(
          0,
          Math.min(1, (layoutCollapse - index * iconStagger) / iconDuration),
        );
        const easedProgress = progress * progress * (3 - 2 * progress);
        return 1 - easedProgress;
      });
      while (scales.length < tools.length) scales.push(1);

      // Keep the pill edge tied directly to the scroll while the icons overlap.
      const remainingSlots = Math.max(0, 3 - layoutCollapse / step);
      const visibleScale = scales.slice(0, 3).reduce((sum, scale) => sum + scale, 0);
      const layoutMultiplier = visibleScale > 0 ? remainingSlots / visibleScale : 0;
      const layoutScales = scales.map((scale, index) => (
        index < 3 ? scale * layoutMultiplier : 1
      ));

      const finalTransitionStart = maxCollapse * 0.85;
      const finalTransitionProgress = Math.max(
        0,
        Math.min(1, (collapse - finalTransitionStart) / (maxCollapse - finalTransitionStart)),
      );
      const appsProgress = finalTransitionProgress
        * finalTransitionProgress
        * (3 - 2 * finalTransitionProgress);
      const promoProgress = promoReservedSpace > 0
        ? Math.max(0, Math.min(1, (scrollPosition - maxCollapse) / promoReservedSpace))
        : 1;
      const easedPromoProgress = promoProgress * promoProgress * (3 - 2 * promoProgress);
      if (
        promoReservedSpace > 0
        && scrollPosition >= maxCollapse + promoReservedSpace - 0.5
      ) promoDismissed = true;
      const promoVisibility = promoReservedSpace > 0 && !promoDismissed
        ? 1 - easedPromoProgress
        : 0;
      const promoLayoutSpace = promoReservedSpace;
      const promoScrollDistance = maxCollapse + promoReservedSpace;
      const dismissedOffset = promoDismissed && promoScrollDistance > 0
        ? -promoReservedSpace * (1 - Math.min(1, scrollPosition / promoScrollDistance))
        : 0;
      const finalPillWidth = alice ? step : smelo ? 77 : smileLeft ? 86 : 42;
      const circleTrim = Math.max(0, fullWidth - maxCollapse - finalPillWidth);
      const visualCollapse = collapse + circleTrim * appsProgress;
      const isCollapsed = collapse >= maxCollapse - 0.5;

      toolbarCollapsedRef.current = isCollapsed;
      toolbar.style.setProperty('--tool-collapse', `${visualCollapse}px`);
      toolbar.style.setProperty('--tool-pill-right', `${groupLeft + fullWidth - visualCollapse}px`);
      toolbar.style.setProperty('--promo-layout-space', `${promoLayoutSpace}px`);
      toolbar.style.setProperty('--promo-end-compensation', '0px');
      toolbar.style.setProperty('--suggestion-dismiss-offset', `${dismissedOffset}px`);
      toolbar.style.setProperty('--promo-opacity', promoVisibility.toFixed(4));
      toolbar.style.setProperty('--promo-scale', '1');
      toolbar.style.setProperty('--apps-progress', appsProgress.toFixed(4));
      const finalPairNudge = appsProgress * (smelo ? 2 : smileLeft ? 1 : 0);
      toolbar.style.setProperty('--final-pair-nudge', `${finalPairNudge}px`);
      toolbar.style.setProperty('--collapsed-left-nudge', `${alice ? 0 : appsProgress * 2}px`);
      if (alice) {
        const chrome = aliceExtra > 0 ? 1 - aliceCompression / aliceExtra : 0;
        toolbar.style.setProperty('--alice-chrome', chrome.toFixed(4));
      }

      if (promoPill) {
        const promoHidden = promoVisibility < 0.05;
        promoPill.style.zIndex = promoProgress > 0 ? '1' : '3';
        promoPill.style.pointerEvents = promoHidden ? 'none' : 'auto';
        promoPill.tabIndex = promoHidden ? -1 : 0;
        promoPill.setAttribute('aria-hidden', String(promoHidden));
      }

      if (settingsTool && settingsTool.dataset.expandedControl !== String(isCollapsed)) {
        settingsTool.dataset.expandedControl = String(isCollapsed);
        settingsTool.setAttribute('aria-label', isCollapsed ? 'Развернуть панель' : expandedToolLabel);
      }

      let visibleBefore = 0;
      scales.forEach((scale, index) => {
        const shift = step * (visibleBefore - index) - (index > 0 ? aliceCompression : 0);
        toolbar.style.setProperty(`--tool-${index + 1}-scale`, scale.toFixed(4));
        toolbar.style.setProperty(`--tool-${index + 1}-shift`, `${shift}px`);
        visibleBefore += layoutScales[index];

        if (index >= 3) return;
        const hidden = scale < 0.05;
        if (tools[index].dataset.collapsed === String(hidden)) return;
        tools[index].dataset.collapsed = String(hidden);
        tools[index].tabIndex = hidden ? -1 : 0;
        tools[index].style.pointerEvents = hidden ? 'none' : 'auto';
        tools[index].setAttribute('aria-hidden', String(hidden));
      });
    };

    const scheduleMotion = () => {
      if (frame) return;
      frame = requestAnimationFrame(renderMotion);
    };

    const handleWheel = (event: WheelEvent) => {
      toolbarReopeningRef.current = false;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      suggestions.scrollLeft += event.deltaY;
      event.preventDefault();
    };

    const finishReopening = () => {
      const { scrollLeft } = suggestions;
      // Touch momentum can move the strip a few pixels after a smooth scroll ends.
      if (toolbarReopeningRef.current && scrollLeft > 0 && scrollLeft <= 12) {
        suggestions.scrollTo({ left: 0, behavior: 'instant' });
      }
    };

    readMetrics();
    renderMotion();
    suggestions.addEventListener('scroll', scheduleMotion, { passive: true });
    suggestions.addEventListener('scrollend', finishReopening);
    suggestions.addEventListener('wheel', handleWheel, { passive: false });
    const resizeObserver = new ResizeObserver(() => {
      readMetrics();
      scheduleMotion();
    });
    resizeObserver.observe(toolbar);
    suggestionItems.forEach((item) => resizeObserver.observe(item));
    return () => {
      suggestions.removeEventListener('scroll', scheduleMotion);
      suggestions.removeEventListener('scrollend', finishReopening);
      suggestions.removeEventListener('wheel', handleWheel);
      resizeObserver.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [alice, smileLeft, smelo, promoEnabled, systemKeyboard]);

  const beginSuggestionDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    toolbarReopeningRef.current = false;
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

  const resetToolbar = () => {
    if (!toolbarCollapsedRef.current) return;
    const suggestions = suggestionsRef.current;
    if (!suggestions) return;
    toolbarReopeningRef.current = alice;
    suggestions.scrollTo({
      left: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  const collapseToolbar = () => {
    if (toolbarCollapsedRef.current && !toolbarReopeningRef.current) return;
    const suggestions = suggestionsRef.current;
    if (!suggestions) return;
    toolbarReopeningRef.current = false;
    suggestions.scrollTo({
      left: suggestions.scrollWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  const selectCustomKeyboard = (keyboard: CustomKeyboard) => {
    if (keyboard !== customKeyboard && suggestionsRef.current) {
      suggestionsRef.current.scrollLeft = 0;
      toolbarCollapsedRef.current = false;
    }
    setCustomKeyboard(keyboard);
    setSystemKeyboard(null);
  };

  const toggleProMax = () => {
    setProMax((enabled) => !enabled);
    setSystemKeyboard(null);
  };

  const togglePromo = () => {
    setPromoEnabled((enabled) => !enabled);
    setSystemKeyboard(null);
  };

  const insert = (value: string) => {
    const input = inputRef.current;
    setText((current) => {
      const position = Math.min(caretRef.current, current.length);
      caretRef.current = position + value.length;
      return current.slice(0, position) + value + current.slice(position);
    });
    collapseToolbar();
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(caretRef.current, caretRef.current);
    });
  };

  const remove = () => {
    const input = inputRef.current;
    const position = Math.min(caretRef.current, text.length);
    if (position === 0) return;
    const remaining = text.slice(0, position - 1) + text.slice(position);
    caretRef.current = position - 1;
    setText(remaining);
    if (remaining.length === 0) setShift(true);
    requestAnimationFrame(() => input?.setSelectionRange(caretRef.current, caretRef.current));
  };

  const press = (key: Key) => {
    if (key.action === 'shift') return setShift((value) => !value);
    if (key.action === 'delete') return remove();
    if (key.action === 'numbers') {
      setNumeric(true);
      setShift(text.length === 0);
      return;
    }
    if (key.action === 'letters') {
      setNumeric(false);
      return;
    }
    if (key.action === 'space') return insert(' ');
    if (key.action === 'return') return insert('\n');
    if (key.value) {
      const letter = isLetterKey(key.value);
      insert(shift && letter ? key.value.toUpperCase() : key.value);
      if (shift && letter) setShift(false);
    }
  };

  const beginKeySwipe = (event: ReactPointerEvent<HTMLButtonElement>, key: Key) => {
    if (!event.isPrimary || event.button !== 0 || !isLetterKey(key.value)) return;
    keySwipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      value: key.value!,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const endKeySwipe = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = keySwipeRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    keySwipeRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const upwardDistance = gesture.startY - event.clientY;
    const horizontalDistance = Math.abs(gesture.startX - event.clientX);
    if (upwardDistance >= 20 && upwardDistance > horizontalDistance) {
      insert(gesture.value.toUpperCase());
      if (shift) setShift(false);
      return;
    }

    const movement = Math.hypot(horizontalDistance, gesture.startY - event.clientY);
    if (movement <= 16) press({ value: gesture.value });
  };

  const cancelKeySwipe = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (keySwipeRef.current?.pointerId === event.pointerId) keySwipeRef.current = null;
  };

  const handleKeyClick = (event: ReactMouseEvent<HTMLButtonElement>, key: Key) => {
    if (isLetterKey(key.value) && event.detail > 0) return;
    press(key);
  };

  const sourceRows = numeric ? digits : letters;
  const rows: Key[][] = sourceRows.map((row) => row.map((value) => ({
    value,
    label: shift ? value.toUpperCase() : value,
  })));

  rows[2] = [
    { icon: `${keyAssets}/shift.svg`, action: 'shift' },
    ...rows[2],
    { icon: `${keyAssets}/delete.svg`, action: 'delete' },
  ];

  const iosRows: Key[][] = numeric ? [
    digits[0].map((value) => ({ value, label: value })),
    digits[1].map((value) => ({ value, label: value })),
    [
      { label: '#+=', dark: true },
      ...digits[2].map((value) => ({ value, label: value })),
      { icon: './figma-assets/delete.svg', action: 'delete' },
    ],
  ] : rows;

  const renderKeyFace = (key: Key) => {
    if (key.action === 'shift' && !shift) {
      return <img src={alice ? '../figma-assets/shift-outline.svg' : './figma-assets/shift-outline.svg'} alt="" />;
    }
    return key.icon ? <img src={key.icon} alt="" /> : <span className="key-label">{key.label}</span>;
  };

  const input = (
    <textarea
      ref={inputRef}
      className={alice ? 'alice-search-input' : 'text-input'}
      value={text}
      rows={1}
      placeholder={alice ? 'İstanbul, Hocapaşa Mah.' : 'Напишите текст'}
      aria-label={alice ? 'Поиск по карте' : 'Напишите текст'}
      inputMode="none"
      readOnly={!alice}
      onChange={(event) => {
        caretRef.current = event.target.selectionStart;
        setText(event.target.value);
        if (!event.target.value) setShift(true);
        if (alice && event.target.value) collapseToolbar();
      }}
      onSelect={(event) => {
        if (alice) caretRef.current = event.currentTarget.selectionStart;
      }}
      onPointerDown={(event) => {
        if (alice) return;
        event.preventDefault();
        caretRef.current = text.length;
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.setSelectionRange(text.length, text.length);
      }}
    />
  );

  return (
    <main className={`page ${alice ? 'alice-page' : ''}`}>
      <section className={`phone ${alice ? 'alice-phone' : ''} ${systemKeyboard === 'ios' ? 'phone-ios' : ''}`} aria-label="Прототип клавиатуры">
        {alice ? <WeatherScreen search={input} /> : <>
        <section className="prototype-controls" aria-label="Варианты клавиатуры">
          <div className={`custom-controls ${systemKeyboard ? 'custom-controls-muted' : ''}`}>
            <div className="control-row" role="tablist" aria-label="Дизайн клавиатуры">
              <button
                className={`control-chip ${customKeyboard === 'smile-right' ? 'control-chip-selected' : ''}`}
                type="button"
                role="tab"
                aria-selected={customKeyboard === 'smile-right'}
                onClick={() => selectCustomKeyboard('smile-right')}
              >
                🙂 Справа
              </button>
              <button
                className={`control-chip ${customKeyboard === 'smile-left' ? 'control-chip-selected' : ''}`}
                type="button"
                role="tab"
                aria-selected={customKeyboard === 'smile-left'}
                onClick={() => selectCustomKeyboard('smile-left')}
              >
                🙂 Слева
              </button>
              <button
                className={`control-chip ${customKeyboard === 'smelo' ? 'control-chip-selected' : ''}`}
                type="button"
                role="tab"
                aria-selected={customKeyboard === 'smelo'}
                onClick={() => selectCustomKeyboard('smelo')}
              >
                Смело
              </button>
            </div>

            <div className="control-row custom-option-row">
              <button
                className={`control-chip pro-max-control ${proMax ? 'control-chip-selected' : ''}`}
                type="button"
                aria-pressed={proMax}
                onClick={toggleProMax}
              >
                Кнопки&nbsp;<strong>Pro Max</strong>
              </button>
              {customKeyboard === 'smelo' && (
                <button
                  className={`control-chip ${promoEnabled ? 'control-chip-selected' : ''}`}
                  type="button"
                  aria-pressed={promoEnabled}
                  onClick={togglePromo}
                >
                  Промо
                </button>
              )}
            </div>
          </div>

          <div className="control-row system-controls" role="tablist" aria-label="Системная клавиатура">
            <button
              className={`control-chip system-control ${systemKeyboard === 'ios' ? 'control-chip-selected' : ''}`}
              type="button"
              role="tab"
              aria-selected={systemKeyboard === 'ios'}
              onClick={() => setSystemKeyboard((current) => (
                current === 'ios' ? null : 'ios'
              ))}
            >
              <span>Дефолтная</span>
              <img className="apple-control-icon" src="./figma-assets/apple.svg" alt="" />
            </button>
            <button
              className={`control-chip system-control ${systemKeyboard === 'yandex' ? 'control-chip-selected' : ''}`}
              type="button"
              role="tab"
              aria-selected={systemKeyboard === 'yandex'}
              onClick={() => setSystemKeyboard((current) => (
                current === 'yandex' ? null : 'yandex'
              ))}
            >
              <span>Текущая</span>
              <img className="yandex-control-icon" src="./figma-assets/yandex.svg" alt="" />
            </button>
          </div>
        </section>

        {input}
        </>}

        {systemKeyboard === 'ios' ? (
          <section className="ios-keyboard-panel" aria-label="Клавиатура iOS">
            <div className="ios-predictive" aria-label="Предиктивный ввод">
              {['Я', 'Ну', 'Как'].map((word) => (
                <button type="button" key={word} onClick={() => insert(`${word} `)}>{word}</button>
              ))}
            </div>

            <div className="ios-key-rows" role="group" aria-label="Клавиши iOS">
              {iosRows.map((row, rowIndex) => (
                <div className={`ios-key-row ios-key-row-${rowIndex + 1}`} key={rowIndex}>
                  {row.map((key, index) => (
                    <button
                      className={`ios-key ${isLetterKey(key.value) ? 'swipe-letter-key' : ''} ${key.action || key.dark ? 'ios-key-modifier' : ''} ${key.action === 'shift' && shift ? 'ios-key-shift-active' : ''}`}
                      type="button"
                      key={`${key.label ?? key.action}-${index}`}
                      aria-label={key.action === 'delete' ? 'Удалить' : key.action === 'shift' ? 'Регистр' : key.label}
                      onPointerDown={(event) => beginKeySwipe(event, key)}
                      onPointerUp={endKeySwipe}
                      onPointerCancel={cancelKeySwipe}
                      onClick={(event) => handleKeyClick(event, key)}
                    >
                      {renderKeyFace(key)}
                    </button>
                  ))}
                </div>
              ))}

              <div className="ios-key-row ios-bottom-row">
                <button className="ios-key ios-key-modifier" type="button" onClick={() => press({ action: numeric ? 'letters' : 'numbers' })}>{numeric ? 'АБВ' : '123'}</button>
                <button className="ios-key ios-space-key" type="button" aria-label="Пробел" onClick={() => press({ action: 'space' })}>
                  <span className="ios-space-language">ру</span>
                </button>
                <button className="ios-key ios-key-modifier ios-return-key" type="button" aria-label="Ввод" onClick={() => press({ action: 'return' })}>
                  <img src="./figma-assets/enter.svg" alt="" />
                </button>
              </div>
            </div>

            <KeyboardFooter />
          </section>
        ) : systemKeyboard === 'yandex' ? (
          <section className="keyboard-panel yandex-keyboard-panel" aria-label="Текущая клавиатура Яндекса">
            <div className="yandex-keyboard-main">
              <div className="yandex-toolbar" aria-label="Панель инструментов">
                {yandexToolbar.map((item, index) => (
                  <button type="button" aria-label={item.label} key={item.label}>
                    <img className={`yandex-toolbar-icon yandex-toolbar-icon-${index + 1}`} src={item.icon} alt="" />
                  </button>
                ))}
              </div>

              <div className="yandex-key-rows" role="group" aria-label="Клавиши Яндекса">
                {rows.map((row, rowIndex) => (
                  <div className="yandex-key-row" key={rowIndex}>
                    {row.map((key, index) => (
                      <button
                        className={`key yandex-key ${isLetterKey(key.value) ? 'swipe-letter-key' : ''} ${key.action === 'delete' || key.action === 'shift' ? 'yandex-key-secondary' : ''} ${key.action === 'shift' && shift ? 'yandex-key-selected' : ''}`}
                        type="button"
                        key={`${key.label ?? key.action}-${index}`}
                        aria-label={key.action === 'delete' ? 'Удалить' : key.action === 'shift' ? 'Регистр' : key.label}
                        onPointerDown={(event) => beginKeySwipe(event, key)}
                        onPointerUp={endKeySwipe}
                        onPointerCancel={cancelKeySwipe}
                        onClick={(event) => handleKeyClick(event, key)}
                      >
                        {renderKeyFace(key)}
                      </button>
                    ))}
                  </div>
                ))}

                <div className="yandex-key-row yandex-bottom-row">
                  <button className="key yandex-key yandex-key-secondary" type="button" onClick={() => press({ action: numeric ? 'letters' : 'numbers' })}>{numeric ? 'АБВ' : '123'}</button>
                  <button className="key yandex-key yandex-key-secondary yandex-icon-key" type="button" aria-label="Язык"><img src="./figma-assets/globe.svg" alt="" /></button>
                  <button className="key yandex-key" type="button" onClick={() => insert(',')}>,</button>
                  <button className="key yandex-key yandex-space-key" type="button" onClick={() => press({ action: 'space' })}>
                    <span className="yandex-space-language"><img src="./figma-assets/left.svg" alt="" /> Русский <img src="./figma-assets/right.svg" alt="" /></span>
                    <img className="yandex-space-mic" src="./figma-assets/yandex-space-mic.svg" alt="" />
                  </button>
                  <button className="key yandex-key" type="button" onClick={() => insert('.')}>.</button>
                  <button className="key yandex-key yandex-enter-key" type="button" aria-label="Ввод" onClick={() => press({ action: 'return' })}><img src="./figma-assets/enter.svg" alt="" /></button>
                </div>
              </div>
            </div>

            <KeyboardFooter />
          </section>
        ) : (
          <section className={`keyboard-panel ${smelo ? 'keyboard-panel-smelo' : ''} ${proMax ? 'keyboard-panel-pro-max' : ''}`} aria-label="Экранная клавиатура">
            <div className="keyboard-main">
            <div className={`keyboard-toolbar ${alice ? 'keyboard-toolbar-alice' : ''} ${smileLeft ? 'keyboard-toolbar-smile-left' : ''} ${smelo ? 'keyboard-toolbar-smelo' : ''} ${smelo && promoEnabled ? 'keyboard-toolbar-promo' : ''}`} ref={toolbarRef}>
              <div className="tool-group" ref={toolGroupRef}>
                {(alice ? aliceToolbar : smelo ? smeloToolbar : toolbar).map((item) => (
                  <button
                    className={`tool ${item.kind ? `tool-${item.kind}` : ''}`}
                    type="button"
                    aria-label={item.label}
                    key={item.label}
                    onClick={item.kind === 'settings' || item.kind === 'apps' ? resetToolbar : undefined}
                  >
                    {item.kind === 'settings' ? (
                      <>
                        <img className="tool-settings-icon" src={item.icon} alt="" />
                        <img className="tool-apps-icon" src="./figma-assets/apps.svg" alt="" />
                      </>
                    ) : item.kind === 'alice' ? (
                      <>
                        <span className="alice-tool-icon" aria-hidden="true">
                          <img className="alice-tool-outline" src={item.icon} alt="" />
                          <span className="alice-eight" style={{ backgroundImage: `url('${aliceAssets}/alice-turn.svg')` }} />
                        </span>
                        <span className="alice-tool-label" aria-hidden="true">{item.label}</span>
                      </>
                    ) : <img src={item.icon} alt="" />}
                  </button>
                ))}
                {smileLeft && (
                  <button className="tool tool-smile" type="button" aria-label="Эмодзи">
                    <img src="./figma-assets/smile.svg" alt="" />
                  </button>
                )}
              </div>
              {smelo && promoEnabled && (
                <button className="promo-pill" type="button" aria-label="Тема">
                  <img src="./figma-assets/promo-theme.png" alt="" />
                  <span>Тема</span>
                </button>
              )}
              <div
                className="suggestions"
                ref={suggestionsRef}
                aria-label="Подсказки"
                onPointerDown={beginSuggestionDrag}
                onPointerMove={moveSuggestions}
                onPointerUp={endSuggestionDrag}
                onPointerCancel={endSuggestionDrag}
              >
                <div className="suggestions-track">
                  {['Привет', 'Я', 'Ты', 'Ну', 'Да', 'Пошли'].map((word) => <span key={word}>{word}</span>)}
                </div>
              </div>
              {!inlineSmile && (
                <button className="smile" type="button" aria-label="Эмодзи">
                  <img src={alice ? `${aliceAssets}/emoji.svg` : './figma-assets/smile.svg'} alt="" />
                </button>
              )}
            </div>

            <div className="key-rows" role="group" aria-label="Клавиши">
              {rows.map((row, rowIndex) => (
                <div className="key-row" key={rowIndex}>
                  {row.map((key, index) => (
                    <button
                      className={`key ${isLetterKey(key.value) ? 'swipe-letter-key' : ''} ${isProMaxCharacterKey(key.value) ? 'pro-max-text-key' : ''} ${key.action ? 'key-secondary' : ''} ${key.action === 'shift' && shift ? 'key-selected' : ''}`}
                      type="button"
                      key={`${key.label ?? key.action}-${index}`}
                      aria-label={key.action === 'delete' ? 'Удалить' : key.action === 'shift' ? 'Регистр' : key.label}
                      onPointerDown={(event) => beginKeySwipe(event, key)}
                      onPointerUp={endKeySwipe}
                      onPointerCancel={cancelKeySwipe}
                      onClick={(event) => handleKeyClick(event, key)}
                    >
                      {renderKeyFace(key)}
                    </button>
                  ))}
                </div>
              ))}

              <div className="key-row bottom-row">
                <button className="key key-secondary" type="button" onClick={() => press({ action: numeric ? 'letters' : 'numbers' })}>{numeric ? 'АБВ' : '123'}</button>
                <button className="key key-secondary icon-key" type="button" aria-label="Язык"><img src={`${keyAssets}/globe.svg`} alt="" /></button>
                <button className="key pro-max-text-key" type="button" onClick={() => insert(',')}><span className="key-label">,</span></button>
                <button className="key space-key" type="button" aria-label={alice ? 'Пробел' : undefined} onClick={() => press({ action: 'space' })}>
                  {alice && <img className="alice-space-cursor" src={`${aliceAssets}/space-cursor.svg`} alt="" />}
                  <span><img src={`${keyAssets}/left.svg`} alt="" /> Русский <img src={`${keyAssets}/right.svg`} alt="" /></span>
                  {alice && <img className="alice-space-mic" src={`${aliceAssets}/space-mic.svg`} alt="" />}
                </button>
                <button className="key pro-max-text-key" type="button" onClick={() => insert('.')}><span className="key-label">.</span></button>
                <button className="key enter-key" type="button" aria-label="Ввод" onClick={() => press({ action: 'return' })}><img src={`${keyAssets}/enter.svg`} alt="" /></button>
              </div>
            </div>
          </div>

            <KeyboardFooter alice={alice} />
          </section>
        )}
      </section>
    </main>
  );
}
