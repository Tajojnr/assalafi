import React from 'react';
import { sounds } from '../lib/audio';

interface NotFound404Props {
  onBackHome: () => void;
}

export const NotFound404: React.FC<NotFound404Props> = ({ onBackHome }) => {
  return (
    <div className="min-h-screen bg-gunmetal-950 flex flex-col items-center justify-center p-6 text-center">
      <img src="/assets/concern.webp" alt="Confused As-Salafi" className="w-36 h-36 object-contain mb-4 animate-bounce" />
      <h1 className="text-4xl font-mono font-bold text-amber-glow mb-2">404: SECTOR NOT FOUND</h1>
      <p className="text-sm text-titanium-300 max-w-sm mb-6">
        "Salam! You seem to have wandered off the grid. This page doesn't exist on our radar."
      </p>
      <button
        onClick={() => { sounds.click(); onBackHome(); }}
        className="px-6 py-3 bg-amber-glow text-gunmetal-950 font-bold rounded-xl text-xs shadow-beveled-gold"
      >
        RETURN TO GADGET STORE
      </button>
    </div>
  );
};