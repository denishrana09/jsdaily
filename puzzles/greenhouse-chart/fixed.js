import { useEffect, useState } from 'react';
import { getReadings } from './sensor-feed.js';

export function useTemperatureChart() {
  const [minutes, setMinutes] = useState(20);
  const [points, setPoints] = useState([]);

  const redraw = () => {
    const since = Date.now() - minutes * 60_000;
    setPoints(getReadings().filter((reading) => reading.time >= since));
  };

  useEffect(() => {
    const timer = setInterval(redraw, 1000);
    return () => clearInterval(timer);
  }, [minutes]);

  const zoomIn = () => setMinutes((current) => Math.max(current / 2, 5));
  const zoomOut = () => setMinutes((current) => Math.min(current * 2, 160));

  return { minutes, points, zoomIn, zoomOut };
}
