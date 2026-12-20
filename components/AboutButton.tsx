import React from 'react';

interface AboutButtonProps {
  onClick: () => void;
  isActive: boolean;
}

// Beside the red "hi!" button and its quieter sibling: an outline that fills in on hover, its label sliding
// to "close" while the boards are down.
const AboutButton = React.forwardRef<HTMLButtonElement, AboutButtonProps>(({ onClick, isActive }, ref) => (
  <button
    ref={ref}
    onClick={onClick}
    aria-expanded={isActive}
    className="about-btn group relative z-[10001] flex items-center justify-center w-36 h-16 rounded-lg border-[1.5px] border-black dark:border-white bg-background-light/70 dark:bg-background-dark/70 text-black dark:text-white mouse:hover:text-white mouse:dark:hover:text-black transition-colors duration-300 ease-in-out cursor-pointer overflow-hidden"
  >
    <div className="absolute inset-0 bg-black dark:bg-white opacity-0 mouse:group-hover:opacity-100 transition-opacity duration-300" />
    <div className="relative z-10 h-8 overflow-hidden">
      <div className={`flex flex-col items-center transition-transform duration-300 ${isActive ? '-translate-y-8' : ''}`}>
        <span className="select-none h-8 flex items-center text-2xl font-shadows uppercase tracking-wider whitespace-nowrap">about me</span>
        <span className="select-none h-8 flex items-center text-2xl font-shadows uppercase tracking-wider">close</span>
      </div>
    </div>
  </button>
));

export default AboutButton;
