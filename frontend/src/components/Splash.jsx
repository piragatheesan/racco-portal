import { useEffect, useState } from 'react';
import logo from '../assets/racco-logo.png';

export default function Splash({ onDone }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    // Match animation-delay 4s + fade 0.6s
    const t = setTimeout(() => { setGone(true); onDone(); }, 4700);
    return () => clearTimeout(t);
  }, [onDone]);

  if (gone) return null;

  return (
    <div className="splash">
      {/* Compass SVG */}
      <div className="splash-compass">
        <svg width="72" height="72" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(201,168,76,0.25)" strokeWidth="1.5"/>
          <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(201,168,76,0.15)" strokeWidth="1"/>
          <polygon points="50,8 54.5,45 50,50 45.5,45" fill="#e8c96d"/>
          <polygon points="50,92 45.5,55 50,50 54.5,55" fill="rgba(201,168,76,0.4)"/>
          <polygon points="8,50 45,45.5 50,50 45,54.5" fill="rgba(201,168,76,0.4)"/>
          <polygon points="92,50 55,54.5 50,50 55,45.5" fill="rgba(201,168,76,0.6)"/>
          <circle cx="50" cy="50" r="4.5" fill="#e8c96d"/>
          <circle cx="50" cy="50" r="2" fill="#0a0a0f"/>
          {/* Cardinal markers */}
          <text x="50" y="5"  textAnchor="middle" fill="rgba(201,168,76,0.6)" fontSize="7" fontWeight="700">N</text>
          <text x="50" y="99" textAnchor="middle" fill="rgba(201,168,76,0.4)" fontSize="6">S</text>
          <text x="98"  y="53" textAnchor="middle" fill="rgba(201,168,76,0.4)" fontSize="6">E</text>
          <text x="3"   y="53" textAnchor="middle" fill="rgba(201,168,76,0.4)" fontSize="6">W</text>
        </svg>
      </div>

      <div className="splash-line1">Welcome to the City of God</div>
      <div className="splash-line2">Rotaract Club of Colombo Odyssey</div>
      <div className="splash-bar" />

      {/* Logo fades in last */}
      <img
        src={logo}
        alt="RACCO"
        style={{
          width: 220,
          marginTop: 32,
          opacity: 0,
          animation: 'slideUp .8s ease forwards',
          animationDelay: '2.6s'
        }}
      />
    </div>
  );
}
