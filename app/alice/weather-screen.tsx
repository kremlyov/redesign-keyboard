import type { ReactNode } from 'react';

const assets = '../alice-assets';

export function WeatherScreen({ search }: { search: ReactNode }) {
  return (
    <>
      <img className="alice-weather" src={`${assets}/weather.png`} alt="Погода в Стамбуле. 14°, небольшой дождь." />
      <img className="alice-keyboard-backdrop" src={`${assets}/keyboard-backdrop.png`} alt="" />
      <div className="alice-status" aria-hidden="true">
        <span className="alice-status-time">9:41</span>
        <span className="alice-status-island" />
        <span className="alice-status-signals">
          <img src={`${assets}/status-signal.svg`} alt="" />
          <img src={`${assets}/status-wifi.svg`} alt="" />
          <img src={`${assets}/status-battery.svg`} alt="" />
        </span>
      </div>
      {search}
    </>
  );
}
