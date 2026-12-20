import React, { useRef, useEffect } from 'react';
import { mountWaves } from './waves/mount';

// The wave canvas behind the homepage (the Lab pages mount the same one without React: lab/waves.ts)
const CanvasBackground: React.FC = () => {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => (hostRef.current ? mountWaves(hostRef.current).stop : undefined), []);
  return <div ref={hostRef} className="fixed inset-0 overflow-hidden z-0 pointer-events-none" />;
};

export default CanvasBackground;
