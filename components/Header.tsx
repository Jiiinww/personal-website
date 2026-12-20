import React, { useEffect, useState, useRef } from 'react';
import FaIcon from './FaIcon';
import { GO, call } from './siteNav';
import { glideTo } from './scroll';
import { faSun, faMoon } from '@fortawesome/free-solid-svg-icons';

// Private windows and blocked storage throw here; the theme then just isn't remembered
const saved = (): string | undefined => { try { return localStorage.theme; } catch { return undefined; } };
const keep = (theme: string) => { try { localStorage.theme = theme; } catch { /* not remembered */ } };

const Header: React.FC = () => {
  const [activeSection, setActiveSection] = useState('home');
  const [isTagSwaying, setIsTagSwaying] = useState(false);
  
  // Ref to track if we are currently navigating via click to prevent scroll spy flickering
  const isManualNavigation = useRef(false);
  const navigationTimeout = useRef<number | null>(null);

  useEffect(() => {
    // Dark unless the visitor has picked light
    if (saved() !== 'light') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Scroll Spy Logic
    const handleScroll = () => {
      // If user clicked a link, ignore scroll events until animation finishes
      if (isManualNavigation.current) return;

      // The very bottom is the footer's, however short it is: on a phone its middle never reaches the line below
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        setActiveSection('contact');
        return;
      }

      const sections = ['home', 'lab', 'projects', 'contact'];
      const scrollPosition = window.scrollY + window.innerHeight / 2; // Trigger when section is half way up

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          // GSAP Pin Handling:
          // If the element is pinned (like #projects), GSAP wraps it in a .pin-spacer.
          // The .pin-spacer element holds the correct document-flow dimensions (height including scroll duration).
          let target = element;
          if (element.parentElement && element.parentElement.classList.contains('pin-spacer')) {
            target = element.parentElement;
          }

          // Calculate position relative to document using getBoundingClientRect + scrollY
          // This handles nested positioning and fixed elements accurately
          const rect = target.getBoundingClientRect();
          const offsetTop = rect.top + window.scrollY;
          const offsetHeight = target.offsetHeight;

          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section);
            break; // Stop checking once we found the active section
          }
        }
      }
    };

    // At most once a frame: it measures the page, and scroll events can come faster than that
    let queued = 0;
    const onScroll = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; handleScroll(); }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll(); // Check initial position

    return () => { cancelAnimationFrame(queued); window.removeEventListener('scroll', onScroll); };
  }, []);

  const go = (id: string, jump = false) => {
    // Lab has its own pages; when the homepage has no Lab section, go straight there
    if (id === 'lab' && !document.getElementById('lab')) {
      window.location.href = '/lab/';
      return;
    }

    // Lock scroll spy
    isManualNavigation.current = true;
    if (navigationTimeout.current) {
      clearTimeout(navigationTimeout.current);
    }

    setActiveSection(id);

    const element = document.getElementById(id);
    if (element) {
      // If element is pinned, scroll to the wrapper (start of section)
      let target = element;
      if (element.parentElement && element.parentElement.classList.contains('pin-spacer')) {
        target = element.parentElement;
      }
      glideTo(target, unlock, jump);
    }

    // Unlock scroll spy once there (or soon after, if the wheel takes over on the way)
    navigationTimeout.current = window.setTimeout(unlock, 2000);
  };

  const unlock = () => {
    if (navigationTimeout.current) clearTimeout(navigationTimeout.current);
    navigationTimeout.current = null;
    isManualNavigation.current = false;
  };

  // A link from elsewhere to a section (/#contact): the browser jumps there before the page has its full height
  // (the Projects pin adds its scroll room later), so it lands halfway. Go there again once all is laid out,
  // unless the visitor has started scrolling by then.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!['home', 'lab', 'projects', 'contact'].includes(id) || !document.getElementById(id)) return;
    let moved = false;
    const mine = () => { moved = true; };
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    events.forEach((e) => window.addEventListener(e, mine, { passive: true, once: true }));
    let frame = 0;
    const land = () => { frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { if (!moved) go(id, true); }); }); };
    const ready = () => { document.fonts.ready.then(land); };
    if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('load', ready);
      events.forEach((e) => window.removeEventListener(e, mine));
    };
  }, []);

  // Links elsewhere on the page that lead to a section (siteNav.ts)
  useEffect(() => {
    const onGo = (e: Event) => go((e as CustomEvent<string>).detail);
    window.addEventListener(GO, onGo);
    return () => window.removeEventListener(GO, onGo);
  }, []);

  const toggleTheme = () => {
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
      keep('light');
    } else {
      document.documentElement.classList.add('dark');
      keep('dark');
    }
  };

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'lab', label: 'Lab' },
    { id: 'projects', label: 'Project' },
    { id: 'contact', label: 'Hi!' },
  ];

  return (
    <header className="select-none w-full px-4 py-8 flex justify-end items-center fixed top-0 left-0 z-50 pointer-events-none">
      <nav className="pointer-events-auto">
        <ul className="flex items-center gap-0 text-[7px] font-bold tracking-widest uppercase font-orbitron">
          {navItems.map((item) => (
            <li key={item.id} className={item.id === 'contact' ? 'relative' : undefined}>
              <a 
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.id);
                  // "Hi!" also opens the "hi!" card down there, as the About me tag opens the boards
                  if (item.id === 'contact') call('hi');
                }}
                // To change box size, adjust px-3 (horizontal padding) and py-1 (vertical padding). after: makes it taller to a
                // finger than it looks; under "Hi!" it stops short of the About me tag
                className={`relative block px-3 py-1 transition-all duration-300 after:absolute after:inset-x-0 after:-inset-y-2.5 ${
                  activeSection === item.id 
                    ? 'bg-black text-white dark:bg-white dark:text-black' 
                    : 'text-gray-900 dark:text-white mouse:hover:text-[#ff0000] mouse:dark:hover:text-[#ff0000]'
                }`}
              >
                {item.label}
              </a>
              {item.id === 'contact' && (
                // Hangs from "Hi!" on a thread: drops in when the page opens, keeps swaying a little on its own,
                // and swings wider on hover. It leads down to the footer and opens the About me boards there.
                <div className="absolute top-full left-1/2 -translate-x-1/2">
                  <div className="about-tag">
                    <div
                      className={`flex flex-col items-center origin-top ${isTagSwaying ? 'about-tag-sway' : ''}`}
                      onMouseEnter={() => setIsTagSwaying(true)}
                      onAnimationEnd={() => setIsTagSwaying(false)}
                    >
                      <span aria-hidden="true" className="block w-px h-3.5 bg-black dark:bg-white" />
                      <a
                        href="#contact"
                        onClick={(e) => {
                          e.preventDefault();
                          go('contact');
                          call('about');
                        }}
                        className="about-tag__link block whitespace-nowrap px-2.5 py-1.5 text-[8px] leading-none border border-black dark:border-white bg-background-light/80 dark:bg-background-dark/80 text-gray-900 dark:text-white mouse:hover:text-[#ff0000] mouse:dark:hover:text-[#ff0000] mouse:hover:border-[#ff0000] mouse:dark:hover:border-[#ff0000] transition-colors duration-300"
                      >
                        About me
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
          <li>
            <button 
              onClick={toggleTheme} 
              // To change the gap between the mode switch toggle and other nav bar elements, adjust the margin-left below
              className="text-gray-900 dark:text-white mouse:hover:text-primary mouse:dark:hover:text-primary transition-colors focus:outline-none px-4 py-2 ml-2"
              aria-label="Toggle Theme"
            >
              {/* Both are drawn and the theme's class picks one, so the right one shows before any script has run */}
              <span className="hidden dark:inline"><FaIcon icon={faSun} /></span>
              <span className="dark:hidden"><FaIcon icon={faMoon} /></span>
            </button>
          </li>
        </ul>
      </nav>
    </header>
  );
};

export default Header;