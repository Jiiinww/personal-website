import React, { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Lab from './components/Lab';
import { LAB_ARTICLES } from './components/labData';
import Footer from './components/Footer';
import { setLenis } from './components/scroll';
import CanvasBackground from './components/CanvasBackground';

gsap.registerPlugin(ScrollTrigger);

const App: React.FC = () => {
  useEffect(() => {
    // The page is drawn: let it fade in (see the #root rule in index.html)
    document.documentElement.classList.add('is-ready');
  }, []);

  useEffect(() => {
    // Initialize Lenis
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    // Scrolls from code go through it too (components/scroll.ts)
    setLenis(lenis);

    // Synchronize ScrollTrigger with Lenis
    lenis.on('scroll', ScrollTrigger.update);

    // Integrate Lenis update into GSAP ticker for perfect synchronization
    const update = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(update);
    
    // Disable lag smoothing to prevent jumps
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="relative w-full overflow-hidden">
      <CanvasBackground />
      <Header />
      <main className="flex-grow flex flex-col">
        <Hero />
        {LAB_ARTICLES.length > 0 && <Lab articles={LAB_ARTICLES} />}
        <Projects />
        <Footer />
      </main>
    </div>
  );
};

export default App;