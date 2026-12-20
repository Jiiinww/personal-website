import React from 'react';
import { ContactButtonProps } from '../types';
import { APP_COLORS } from '../constants';

const ContactButton: React.FC<ContactButtonProps> = ({ onClick, isActive }) => {
  return (
    <button
      onClick={onClick}
      // Increased z-index from z-50 to z-[10001] to sit above the ContactModal backdrop (z-[9999])
      className="group relative z-[10001] flex items-center justify-center w-36 h-16 rounded-lg shadow-lg transition-colors duration-300 ease-in-out cursor-pointer overflow-hidden"
      style={{ backgroundColor: APP_COLORS.primaryRed }}
    >
      {/* 
        Hover overlay: the page's ink (white in dark mode, where black would sink into the page).
        Only shows on hover (group-hover).
        This ensures the button returns to red when not hovered, even if active.
      */}
      <div 
        className="absolute inset-0 bg-black dark:bg-white opacity-0 mouse:group-hover:opacity-100 transition-opacity duration-300" 
      />
      
      {/* Text Container for sliding animation */}
      <div className="relative z-10 h-8 overflow-hidden">
        <div 
          className={`flex flex-col items-center transition-transform duration-300 ${
            isActive ? '-translate-y-8' : ''
          }`}
        >
          {/* Default Text: "hi!" */}
          <span className="select-none h-8 flex items-center text-white dark:mouse:group-hover:text-black transition-colors duration-300 text-2xl font-shadows uppercase tracking-wider">
            hi!
          </span>
          
          {/* Hover/Active Text: "close" */}
          <span className="select-none h-8 flex items-center text-white dark:mouse:group-hover:text-black transition-colors duration-300 text-2xl font-shadows uppercase tracking-wider">
            close
          </span>
        </div>
      </div>
    </button>
  );
};

export default ContactButton;