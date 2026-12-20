import React, { useCallback, useState, useRef, useEffect } from 'react';
import ContactButton from './ContactButton';
import ContactModal from './ContactModal';
import AboutButton from './AboutButton';
import AboutLayer from './AboutLayer';
import { CALL, Callee, goTo } from './siteNav';

const Footer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  // About me, let down by the button beside "hi!" (one of the two at a time)
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLButtonElement>(null);
  const closeAbout = useCallback(() => setIsAboutOpen(false), []);

  useEffect(() => {
    if (!wrapperRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          setIsModalOpen(false);
          setIsAboutOpen(false);
        }
      },
      { threshold: 0 }
    );

    observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, []);

  // "Hi!" in the header and the "About me" tag under it bring you here and open the "hi!" card or the boards, once
  // the buttons are in view. If the scroll is cut short, it still opens on arrival for a while, then the call
  // lapses. A second call replaces the first.
  useEffect(() => {
    let watch: IntersectionObserver | null = null;
    let lapse = 0;
    const stop = () => { watch?.disconnect(); window.clearTimeout(lapse); };
    const onCall = (e: Event) => {
      const who = (e as CustomEvent<Callee>).detail;
      stop();
      if (!aboutRef.current) return;
      watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        stop();
        setIsModalOpen(who === 'hi');
        setIsAboutOpen(who === 'about');
      }, { threshold: 1 });
      watch.observe(aboutRef.current);
      lapse = window.setTimeout(stop, 10000);
    };
    window.addEventListener(CALL, onCall);
    return () => { window.removeEventListener(CALL, onCall); stop(); };
  }, []);

  return (
    // Above the header (z-50) while the About me layer is down, so the header goes out of focus with the page
    <footer id="contact" className="w-full pt-24 px-6 md:px-12 flex flex-col items-center justify-center min-h-[50vh] relative z-10 has-[.about]:z-[60]">
      <div className="flex-grow flex items-center justify-center w-full">
        {/*
          Main Contact Button Wrapper
          Centered in the available space.
        */}
        <div className="relative flex items-center gap-4" ref={wrapperRef}>
          <ContactModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
          <AboutLayer isOpen={isAboutOpen} onClose={closeAbout} anchor={aboutRef} />
          <ContactButton
            onClick={() => {
              setIsAboutOpen(false);
              setIsModalOpen(!isModalOpen);
            }}
            isActive={isModalOpen}
          />
          <AboutButton
            ref={aboutRef}
            onClick={() => {
              setIsModalOpen(false);
              setIsAboutOpen(!isAboutOpen);
            }}
            isActive={isAboutOpen}
          />
        </div>
      </div>
      
      {/* Positioned absolutely at the bottom of the footer/page */}
      <div className="absolute bottom-8 left-0 w-full px-6 md:px-12 flex justify-between items-end text-[10px] md:text-xs font-bold tracking-widest uppercase text-gray-900 dark:text-gray-100">
        {/* The name is the way back up, as it is on the Lab pages */}
        <a
          href="#home"
          onClick={(e) => { e.preventDefault(); goTo('home'); }}
          className="select-none font-orbitron -m-3 p-3 transition-colors duration-300 mouse:hover:text-[#ff0000]"
          aria-label="Your Name, back to the top"
        >
          Your Name
        </a>
        <span className="select-none font-mono text-gray-500 dark:text-gray-500">© 2026</span>
      </div>
    </footer>
  );
};

export default Footer;