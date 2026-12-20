import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { PROJECT_DATA } from './projectData';
import { glideTo } from './scroll';

gsap.registerPlugin(ScrollTrigger);

// --- Project Card Component with Tilt & Parallax Logic ---
interface ProjectCardProps {
  name: string;
  description: string;
  tech: string;
  number: string;
  imageUrl?: string;
  imageFocus?: 'center' | 'left';
  coverKind?: 'image' | 'collaborative-terminal';
  coverMotion?: 'parallax';
  link: string;
  starBadgeUrl?: string;
  className?: string; // for positioning (self-start, margins) and base classes
  scoopClass: string; // scoop-odd / scoop-even
  radiusClass: string; // rounded classes for non-scooped corners
}

const CollaborativeTerminalCover = React.forwardRef<HTMLDivElement>((_, ref) => (
  <div
    ref={ref}
    aria-hidden="true"
    className="absolute inset-0 overflow-hidden bg-[#171a19] text-white pointer-events-none transition-transform duration-500 ease-out will-change-transform"
    style={{ transform: 'scale(1.08)' }}
  >
    <div
      className="absolute inset-0 opacity-35"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    />
    <div className="absolute -left-16 top-[20%] h-52 w-52 rounded-full bg-[#ff2d20]/20 blur-[58px]" />
    <div className="absolute -right-16 bottom-[14%] h-44 w-44 rounded-full bg-[#66d9ff]/15 blur-[54px]" />

    <svg className="absolute inset-0 h-full w-full opacity-75" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M18 51 C34 26, 60 26, 80 39" fill="none" stroke="rgba(255,81,71,.55)" strokeWidth=".45" strokeDasharray="2 2.8" />
      <path d="M20 56 C45 75, 66 70, 86 57" fill="none" stroke="rgba(102,217,255,.48)" strokeWidth=".45" strokeDasharray="1.6 3" />
      <circle cx="18" cy="51" r="1.2" fill="#ff5147" />
      <circle cx="80" cy="39" r="1.2" fill="#ff5147" />
      <circle cx="20" cy="56" r="1.2" fill="#66d9ff" />
      <circle cx="86" cy="57" r="1.2" fill="#66d9ff" />
    </svg>

    <div className="absolute left-[8%] top-[31%] h-[26%] w-[45%] rotate-[-4deg] overflow-hidden border border-white/15 bg-[#242826]/90 shadow-2xl backdrop-blur-sm">
      <div className="flex h-6 items-center gap-1 border-b border-white/10 px-2">
        <i className="h-1.5 w-1.5 rounded-full bg-[#ff5147]" />
        <i className="h-1.5 w-1.5 rounded-full bg-white/30" />
        <i className="h-1.5 w-1.5 rounded-full bg-white/15" />
      </div>
      <div className="space-y-2 p-3">
        <i className="block h-px w-4/5 bg-white/20" />
        <i className="block h-px w-2/3 bg-[#ff5147]/55" />
        <i className="block h-px w-3/4 bg-white/10" />
      </div>
    </div>

    <div className="absolute right-[7%] top-[29%] h-[29%] w-[40%] rotate-[4deg] overflow-hidden border border-white/15 bg-[#202625]/95 shadow-2xl backdrop-blur-sm">
      <div className="flex h-6 items-center justify-between border-b border-white/10 px-2">
        <span className="flex gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-[#66d9ff]" />
          <i className="h-1.5 w-1.5 rounded-full bg-white/25" />
        </span>
        <i className="h-1.5 w-6 rounded-full bg-[#66d9ff]/25" />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3 p-3">
        <span className="space-y-2">
          <i className="block h-px w-full bg-white/20" />
          <i className="block h-px w-3/4 bg-white/10" />
          <i className="block h-px w-5/6 bg-[#66d9ff]/45" />
        </span>
        <span className="grid h-5 w-5 place-items-center rounded-full border border-[#66d9ff]/45 bg-[#66d9ff]/10 text-[6px] text-[#9be8ff]">02</span>
      </div>
    </div>

    <div className="absolute inset-x-[12%] top-[41%] h-[29%] overflow-hidden border border-white/25 bg-[#0d100f]/95 font-mono text-[7px] text-white/50 shadow-[0_18px_45px_rgba(0,0,0,.55)] backdrop-blur-md">
      <div className="flex h-7 items-center justify-between border-b border-white/15 px-2.5">
        <span className="flex gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-[#ff5147]" />
          <i className="h-1.5 w-1.5 rounded-full bg-[#ffd166]/60" />
          <i className="h-1.5 w-1.5 rounded-full bg-[#66d9ff]/70" />
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-1.5 w-1.5 rounded-full bg-[#ff5147] animate-pulse" />
          <i className="h-1.5 w-1.5 rounded-full bg-[#66d9ff] animate-pulse [animation-delay:350ms]" />
        </span>
      </div>
      <div className="grid h-[calc(100%-1.75rem)] grid-cols-[1fr_34%]">
        <div className="space-y-1 border-r border-white/10 p-2.5 leading-3.5">
          <p><span className="text-[#ff5147]">$</span> task split</p>
          <p><span className="text-[#66d9ff]">✓</span> build</p>
          <p><span className="text-[#ffd166]">↗</span> review <i className="ml-1 inline-block h-2 w-0.5 bg-white/80 align-middle animate-pulse" /></p>
        </div>
        <div className="flex flex-col justify-center gap-2 p-2.5">
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#ff5147]" /><i className="h-px flex-1 bg-white/15" /></span>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#66d9ff]" /><i className="h-px flex-1 bg-white/15" /></span>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#ffd166]" /><i className="h-px flex-1 bg-white/15" /></span>
        </div>
      </div>
    </div>

    <div className="absolute left-[31%] top-[52%] flex items-start gap-1 drop-shadow-lg">
      <span className="h-0 w-0 border-x-[4px] border-b-[9px] border-x-transparent border-b-[#ff5147] -rotate-45" />
      <span className="rounded-sm bg-[#ff5147] px-1 py-0.5 font-mono text-[6px] leading-none text-white">01</span>
    </div>
    <div className="absolute right-[24%] top-[59%] flex items-start gap-1 drop-shadow-lg">
      <span className="h-0 w-0 border-x-[4px] border-b-[9px] border-x-transparent border-b-[#66d9ff] -rotate-45" />
      <span className="rounded-sm bg-[#66d9ff] px-1 py-0.5 font-mono text-[6px] leading-none text-[#101414]">02</span>
    </div>
  </div>
));

CollaborativeTerminalCover.displayName = 'CollaborativeTerminalCover';

const ProjectCard: React.FC<ProjectCardProps> = ({ name, description, tech, number, imageUrl, imageFocus = 'center', coverKind, coverMotion, link, starBadgeUrl, className, scoopClass, radiusClass }) => {
  const cardRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const terminalCoverRef = useRef<HTMLDivElement>(null);

  // Configuration for effects
  const MAX_TILT = 10; 
  const PERSPECTIVE = 1000;
  const SCALE_ON_HOVER = 1.05;
  const MAX_MOVE = 20; // Pixels to move image for parallax reveal
  const coverScale = coverKind === 'collaborative-terminal' ? 1.08 : 1.2;

  const isEven = scoopClass.includes('even');

  useEffect(() => {
    const handleGlobalMove = (e: MouseEvent) => {
      // Safety checks
      if (!cardRef.current || !contentRef.current) return;

      // The event's target is what is visually under the cursor: with a modal or overlay over the card it is the
      // overlay, which is not inside cardRef. (Asking elementFromPoint instead made the browser lay the page out
      // again for every card on every move.)
      const isInside = cardRef.current.contains(e.target as Node);

      if (isInside) {
          const rect = cardRef.current.getBoundingClientRect();

          // Add class for style changes (opacity, etc) manually since CSS hover might be blocked by overlay
          cardRef.current.classList.add('is-hovering');

          // Tilt Math
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const centerX = rect.width / 2;
          const centerY = rect.height / 2;

          const rotateX = ((y - centerY) / centerY) * -MAX_TILT;
          const rotateY = ((x - centerX) / centerX) * MAX_TILT;

          // Apply the tilt while the card is under the cursor.
          contentRef.current.style.transform = `
            perspective(${PERSPECTIVE}px)
            rotateX(${rotateX}deg)
            rotateY(${rotateY}deg)
            scale3d(${SCALE_ON_HOVER}, ${SCALE_ON_HOVER}, ${SCALE_ON_HOVER})
          `;

          // Parallax the cover image within the card.
          const movableCover = imageRef.current ?? (coverMotion === 'parallax' ? terminalCoverRef.current : null);
          if (movableCover) {
            const moveX = ((x - centerX) / centerX) * MAX_MOVE;
            const moveY = ((y - centerY) / centerY) * MAX_MOVE;
            movableCover.style.transform = `scale(${coverScale}) translate3d(${moveX}px, ${moveY}px, 0)`;
          }

      } else {
          // Check if we need to clean up (optimization: only if class exists)
          if (cardRef.current.classList.contains('is-hovering')) {
              cardRef.current.classList.remove('is-hovering');
              
              // Reset Transforms
              contentRef.current.style.transform = `
                perspective(${PERSPECTIVE}px) 
                rotateX(0deg) 
                rotateY(0deg) 
                scale3d(1, 1, 1)
              `;
              const movableCover = imageRef.current ?? (coverMotion === 'parallax' ? terminalCoverRef.current : null);
              if (movableCover) movableCover.style.transform = `scale(${coverScale}) translate3d(0, 0, 0)`;
          }
      }
    };

    window.addEventListener('mousemove', handleGlobalMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleGlobalMove);
  }, [coverMotion, coverScale]);

  const wrapperClassName = `block w-full h-full ${scoopClass} ${radiusClass} bg-black dark:bg-white p-[1px] will-change-transform ease-out duration-200 transition-all shadow-2xl`;

  const cardInner = (
    <div className={`w-full h-full relative overflow-hidden flex flex-col justify-between p-4 md:p-6 ${scoopClass} ${radiusClass}`}>
        {coverKind === 'collaborative-terminal' ? (
          <CollaborativeTerminalCover ref={terminalCoverRef} />
        ) : imageUrl ? (
          <img
              ref={imageRef}
              src={imageUrl}
              alt={`${name} project cover`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover scale-120 transition-transform duration-500 ease-out will-change-transform pointer-events-none"
              style={{
                transform: 'scale(1.2)',
                transformOrigin: imageFocus === 'left' ? 'left center' : 'center',
                objectPosition: imageFocus === 'left' ? 'left center' : 'center',
              }}
          />
        ) : null}
        <div className={`absolute inset-0 transition-colors duration-500 pointer-events-none ${coverKind === 'collaborative-terminal' ? 'bg-black/25 mouse:group-hover:bg-black/10 group-[.is-hovering]:bg-black/10' : 'bg-black/50 mouse:group-hover:bg-black/25 group-[.is-hovering]:bg-black/25'}`} />

        <div className="relative z-10 w-full h-full flex flex-col justify-between text-white pointer-events-none">
            {isEven ? (
                <>
                    <div className="flex flex-col items-start gap-1">
                        <span className="font-mono text-base text-gray-300 transition-opacity duration-300 mouse:group-hover:opacity-50 group-[.is-hovering]:opacity-50">
                            {number}
                        </span>
                        <h2 className="font-orbitron text-2xl md:text-3xl font-bold uppercase tracking-tight leading-none break-words w-full transition-opacity duration-300 mouse:group-hover:opacity-50 group-[.is-hovering]:opacity-50 drop-shadow-md">
                            {name}
                        </h2>
                    </div>
                    <div className="mt-auto flex justify-end">
                        <div className="w-full text-right">
                            <p className="font-mono text-[8px] uppercase tracking-widest mb-4 opacity-70 transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0 text-gray-200 drop-shadow-sm">
                                {tech}
                            </p>
                            {starBadgeUrl && (
                              <img
                                src={starBadgeUrl}
                                alt={`${name} GitHub stars`}
                                loading="lazy"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }} // shields.io out of reach: no broken picture
                                className="ml-auto mb-3 h-5 w-auto transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0"
                              />
                            )}
                            <p className="font-mono text-[10px] md:text-xs leading-relaxed opacity-90 transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0 drop-shadow-sm">
                                {description}
                            </p>
                        </div>
                    </div>
                </>
            ) : (
                <>
                    <div className="flex justify-end">
                        <div className="w-full text-right">
                            <p className="font-mono text-[10px] md:text-xs leading-relaxed opacity-90 transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0 drop-shadow-sm">
                                {description}
                            </p>
                            <p className="font-mono text-[8px] uppercase tracking-widest mt-4 opacity-70 transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0 text-gray-200 drop-shadow-sm">
                                {tech}
                            </p>
                            {starBadgeUrl && (
                              <img
                                src={starBadgeUrl}
                                alt={`${name} GitHub stars`}
                                loading="lazy"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }} // shields.io out of reach: no broken picture
                                className="ml-auto mt-3 h-5 w-auto transition-opacity duration-300 mouse:group-hover:opacity-0 group-[.is-hovering]:opacity-0"
                              />
                            )}
                        </div>
                    </div>
                    <div className="mt-auto pt-6 md:pt-10 flex flex-col items-start gap-1">
                        <h2 className="font-orbitron text-2xl md:text-3xl font-bold uppercase tracking-tight leading-none break-words w-full transition-opacity duration-300 mouse:group-hover:opacity-50 group-[.is-hovering]:opacity-50 drop-shadow-md">
                            {name}
                        </h2>
                        <span className="font-mono text-base text-gray-300 transition-opacity duration-300 mouse:group-hover:opacity-50 group-[.is-hovering]:opacity-50">{number}</span>
                    </div>
                </>
            )}
        </div>
    </div>
  );

  return (
    <article
        ref={cardRef}
        className={`${className} group cursor-pointer`}
    >
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          ref={contentRef as React.RefObject<HTMLAnchorElement>}
          className={`${wrapperClassName} cursor-pointer`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {cardInner}
        </a>
    </article>
  );
};

// --- Main Scroll Component ---
const Projects: React.FC = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardsBoxRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const [hoveredProject, setHoveredProject] = useState<number | null>(null);
  const hoverTimeoutRef = useRef<number | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const overlayTlRef = useRef<gsap.core.Timeline | null>(null);
  const blurTweenRef = useRef<gsap.core.Tween | null>(null);
  const fadeTweenRef = useRef<gsap.core.Tween | null>(null);
  const lastHoveredRef = useRef<number | null>(null);
  const clipProxyRef = useRef({ t: 0, r: 0, b: 0, l: 0 });
  const mouseOnOverlayRef = useRef(false);

  const getClipStates = (index: number, W: number, H: number) => {
    const s = 32;
    switch (index) {
      case 0: return { start: { t: 0, r: W-s, b: H-s, l: 0 }, mid: { t: 0, r: 0, b: H-s, l: 0 } };
      case 1: return { start: { t: 0, r: 0, b: H-s, l: W-s }, mid: { t: 0, r: 0, b: H-s, l: 0 } };
      case 2: return { start: { t: H-s, r: W-s, b: 0, l: 0 }, mid: { t: H-s, r: 0, b: 0, l: 0 } };
      case 3: return { start: { t: H-s, r: 0, b: 0, l: W-s }, mid: { t: H-s, r: 0, b: 0, l: 0 } };
      default: return { start: { t: 0, r: 0, b: 0, l: 0 }, mid: { t: 0, r: 0, b: 0, l: 0 } };
    }
  };

  const applyClipPath = () => {
    const el = overlayRef.current;
    if (!el) return;
    const { t, r, b, l } = clipProxyRef.current;
    el.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round 15px)`;
  };

  const NUMBER_ALIGN: Record<number, string> = {
    0: 'items-start justify-start',
    1: 'items-start justify-end',
    2: 'items-end justify-start',
    3: 'items-end justify-end',
  };

  const handleMouseEnter = (index: number) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoveredProject(index);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = window.setTimeout(() => {
      setHoveredProject(null);
    }, 100);
  };

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const cardsBox = cardsBoxRef.current;

    if (!wrapper || !cardsBox) return;

    // Use GSAP Context for proper cleanup
    const ctx = gsap.context(() => {
      // Calculate how far we need to translate the container
      const getScrollAmount = () => {
        const lastCard = cardsBox.querySelector('article:last-of-type') as HTMLElement;
        let distance = 0;
        
        if (lastCard) {
            // Logic: Scroll until the last card is centered (or at least visible)
            const lastCardCenter = lastCard.offsetLeft + lastCard.offsetWidth / 2;
            distance = lastCardCenter - window.innerWidth / 2;
        } else {
            // Fallback
            distance = cardsBox.offsetWidth - window.innerWidth;
        }
        return Math.max(0, distance);
      };

      // Create the Tween & ScrollTrigger
      // Note: We use functional values for 'x' and 'end' to handle window resizing properly 
      // without needing manual 'resize' listeners (ScrollTrigger's invalidateOnRefresh handles it)
      const st = ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: () => `+=${getScrollAmount()}`, 
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        animation: gsap.to(cardsBox, {
            x: () => -getScrollAmount(),
            ease: "none",
        }),
      });

      scrollTriggerRef.current = st;

    }, wrapper);

    return () => {
      ctx.revert();
      scrollTriggerRef.current = null;
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  // --- Overlay clip-path animation ---
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    if (hoveredProject !== null) {
      // Kill any running timeline
      if (overlayTlRef.current) {
        overlayTlRef.current.kill();
        overlayTlRef.current = null;
      }

      const rect = overlay.getBoundingClientRect();
      const clips = getClipStates(hoveredProject, rect.width, rect.height);

      lastHoveredRef.current = hoveredProject;

      // Set proxy to start values
      const proxy = clipProxyRef.current;
      proxy.t = clips.start.t;
      proxy.r = clips.start.r;
      proxy.b = clips.start.b;
      proxy.l = clips.start.l;

      // Set initial collapsed state at the icon corner
      gsap.set(overlay, {
        visibility: 'visible',
        pointerEvents: 'auto',
        opacity: 0,
        backdropFilter: 'blur(0px)',
        webkitBackdropFilter: 'blur(0px)',
      });
      applyClipPath();

      // Clip-path timeline (paused — starts after fade-in completes)
      // Animates proxy object; onUpdate applies clip-path with permanent round 15px
      const tl = gsap.timeline({ paused: true, onUpdate: applyClipPath });

      // Phase 1: width extends fully
      tl.to(proxy, {
        t: clips.mid.t, r: clips.mid.r, b: clips.mid.b, l: clips.mid.l,
        duration: 0.35,
        ease: 'power3.inOut',
      });

      // Phase 2: height expands
      tl.to(proxy, {
        t: 0, r: 0, b: 0, l: 0,
        duration: 0.35,
        ease: 'power3.inOut',
      });

      overlayTlRef.current = tl;

      // Fade in first, then play clip-path timeline
      if (fadeTweenRef.current) fadeTweenRef.current.kill();
      fadeTweenRef.current = gsap.to(overlay, {
        opacity: 1,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => { tl.play(); },
      });

      // Separate blur tween — slow fade in (independent of clip-path timeline)
      if (blurTweenRef.current) blurTweenRef.current.kill();
      blurTweenRef.current = gsap.to(overlay, {
        backdropFilter: 'blur(30px)',
        webkitBackdropFilter: 'blur(30px)',
        duration: 3,
        ease: 'power1.out',
      });

    } else {
      // Close
      if (fadeTweenRef.current) { fadeTweenRef.current.kill(); fadeTweenRef.current = null; }

      const el = overlayRef.current;
      if (!el) return;
      gsap.set(el, { pointerEvents: 'none' });

      const tl = overlayTlRef.current;

      if (tl && tl.progress() > 0) {
        // Timeline was played — reverse clip-path, then fade out after it finishes
        const reverseTime = tl.time(); // seconds for reverse to reach 0
        tl.reverse();

        fadeTweenRef.current = gsap.to(el, {
          opacity: 0,
          duration: 0.3,
          delay: reverseTime,
          ease: 'power2.in',
          onComplete: () => {
            lastHoveredRef.current = null;
            if (blurTweenRef.current) { blurTweenRef.current.kill(); blurTweenRef.current = null; }
            if (overlayTlRef.current) { overlayTlRef.current.kill(); overlayTlRef.current = null; }
            gsap.set(el, { visibility: 'hidden', pointerEvents: 'none' });
          },
        });
      } else {
        // Timeline never played (user left during fade-in) — just fade out
        if (tl) { tl.kill(); overlayTlRef.current = null; }

        fadeTweenRef.current = gsap.to(el, {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.in',
          onComplete: () => {
            lastHoveredRef.current = null;
            if (blurTweenRef.current) { blurTweenRef.current.kill(); blurTweenRef.current = null; }
            gsap.set(el, { visibility: 'hidden', pointerEvents: 'none' });
          },
        });
      }

      // Separate blur tween — fast fade out
      if (blurTweenRef.current) blurTweenRef.current.kill();
      blurTweenRef.current = gsap.to(el, {
        backdropFilter: 'blur(0px)',
        webkitBackdropFilter: 'blur(0px)',
        duration: 5,
        ease: 'power2.inOut',
      });
    }
  }, [hoveredProject]);

  // Close overlay on scroll or section jump
  useEffect(() => {
    if (hoveredProject === null) return;

    const handleScroll = () => {
      if (mouseOnOverlayRef.current) return;
      setHoveredProject(null);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hoveredProject]);

  // Cleanup overlay timeline on unmount
  useEffect(() => {
    return () => {
      if (overlayTlRef.current) {
        overlayTlRef.current.kill();
        overlayTlRef.current = null;
      }
      if (blurTweenRef.current) {
        blurTweenRef.current.kill();
        blurTweenRef.current = null;
      }
      if (fadeTweenRef.current) {
        fadeTweenRef.current.kill();
        fadeTweenRef.current = null;
      }
    };
  }, []);

  const scrollToProject = (index: number) => {
    if (!cardsBoxRef.current || !scrollTriggerRef.current) return;

    const cardsBox = cardsBoxRef.current;
    const cards = cardsBox.querySelectorAll('article');
    const card = cards[index] as HTMLElement;
    if (!card) return;

    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
    // Target X Translation needed to center this card
    let targetX = cardCenter - window.innerWidth / 2;
    if (targetX < 0) targetX = 0;
    
    // Clamp to max scroll
    const lastCard = cardsBox.querySelector('article:last-of-type') as HTMLElement;
    if (lastCard) {
         const lastCardCenter = lastCard.offsetLeft + lastCard.offsetWidth / 2;
         const maxDist = lastCardCenter - window.innerWidth / 2;
         if (targetX > maxDist) targetX = maxDist;
    }

    // ScrollTrigger maps vertical scroll to horizontal scroll 1:1
    // So the vertical scroll position = start + x_translation
    const targetY = scrollTriggerRef.current.start + targetX;

    glideTo(targetY);
  };

  const cardBaseClass = "shrink-0 relative w-[210px] h-[350px] md:w-[252px] md:h-[52.5vh] min-w-0";
  const getCircleBtnClass = (index: number) => {
    const base = "absolute w-8 h-8 rounded-full border border-current flex items-center justify-center text-[10px] font-mono bg-background-light dark:bg-background-dark transition-colors duration-300 cursor-pointer";
    if (hoveredProject !== null && hoveredProject !== index) {
      return `${base} pointer-events-none`;
    }
    return `${base} z-10 mouse:hover:bg-black mouse:hover:text-white mouse:dark:hover:bg-white mouse:dark:hover:text-black`;
  };

  const previewIndex = hoveredProject ?? lastHoveredRef.current;
  const previewProject = previewIndex !== null ? PROJECT_DATA[previewIndex] : null;

  return (
    <div className="select-none w-full bg-background-light dark:bg-background-dark text-black dark:text-white font-display transition-colors duration-300">
        
        {/* Horizontal Scroll Wrapper (Pinned Section) */}
        {/* Using h-screen and overflow-hidden to act as the viewport for the pin */}
        <div id="projects" ref={wrapperRef} className="w-full h-screen overflow-hidden flex items-center">
            {/* Horizontal Container - Moves Left */}
            <div ref={cardsBoxRef} className="flex flex-nowrap items-center h-full gap-8 md:gap-[25vw] pr-8 md:pr-[25vw]">
                    
                    {/* PROJECT Title Section */}
                    <section className="font-shadows shrink-0 w-[85vw] md:w-[80vw] h-full flex flex-col justify-center items-center relative select-none pl-[15vw] md:pl-[20vw]">
                        <div className="relative group cursor-default">
                            {PROJECT_DATA[0] && <button onMouseEnter={() => handleMouseEnter(0)} onClick={() => scrollToProject(0)} className={`${getCircleBtnClass(0)} -top-8 -left-6`}>01</button>}
                            {PROJECT_DATA[1] && <button onMouseEnter={() => handleMouseEnter(1)} onClick={() => scrollToProject(1)} className={`${getCircleBtnClass(1)} -top-8 -right-6`}>02</button>}
                            
                            <h1 className="text-[5rem] md:text-[7rem] font-black tracking-tighter text-center leading-[0.8]">
                                PRO<br/>JECT
                            </h1>

                            {PROJECT_DATA[2] && <button onMouseEnter={() => handleMouseEnter(2)} onClick={() => scrollToProject(2)} className={`${getCircleBtnClass(2)} -bottom-8 -left-6`}>03</button>}
                            {PROJECT_DATA[3] && <button onMouseEnter={() => handleMouseEnter(3)} onClick={() => scrollToProject(3)} className={`${getCircleBtnClass(3)} -bottom-8 -right-6`}>04</button>}

                            {/* Hover Preview Overlay */}
                            <div
                              ref={overlayRef}
                              className="absolute overflow-hidden cursor-pointer z-20"
                              style={{
                                top: '-2rem',
                                left: '-1.5rem',
                                right: '-1.5rem',
                                bottom: '-2rem',
                                visibility: 'hidden',
                                pointerEvents: 'none',
                                clipPath: 'inset(50% 50% 50% 50% round 15px)',
                              }}
                              onMouseEnter={() => { mouseOnOverlayRef.current = true; if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current); }}
                              onMouseLeave={() => { mouseOnOverlayRef.current = false; handleMouseLeave(); }}
                              onClick={() => {
                                if (hoveredProject !== null) {
                                  scrollToProject(hoveredProject);
                                  setHoveredProject(null);
                                }
                              }}
                            >
                              {/* Project image */}
                              <div
                                className="absolute inset-0 bg-cover opacity-80"
                                style={{
                                  backgroundImage: previewProject?.imageUrl
                                    ? `url(${previewProject.imageUrl})`
                                    : 'linear-gradient(135deg, #050505 0%, #1b1b1b 55%, #ff2d20 140%)',
                                  backgroundPosition: previewProject?.imageFocus === 'left' ? 'left top' : 'center',
                                }}
                              />
                              {previewProject?.coverKind === 'collaborative-terminal' && (
                                <CollaborativeTerminalCover />
                              )}
                              {/* Tint overlay */}
                              <div className="absolute inset-0 bg-black/0 dark:bg-white/10" />
                              {/* Project number label — positioned at the icon's corner */}
                              <div className={`absolute inset-0 flex ${previewIndex !== null ? NUMBER_ALIGN[previewIndex] : 'items-center justify-center'}`}>
                                <span className="font-mono text-[10px] w-8 h-8 rounded-full border border-current flex items-center justify-center bg-background-light dark:bg-background-dark">
                                  {previewProject?.number ?? ''}
                                </span>
                              </div>
                            </div>
                        </div>
                        
                    </section>

                    {/* Dynamic Project Rendering */}
                    {PROJECT_DATA.map((project, index) => {
                        const isEven = index % 2 !== 0;
                        const scoopClass = isEven ? 'scoop-even' : 'scoop-odd';
                        
                        const radiusClass = isEven 
                            ? "rounded-tl-[10px] rounded-br-[10px]" 
                            : "rounded-tr-[10px] rounded-bl-[10px]";

                        const positionClass = !isEven 
                            ? "self-start mt-8 md:mt-14" 
                            : "self-end mb-8 md:mb-11";
                        
                        return (
                            <ProjectCard
                                key={project.number}
                                {...project}
                                scoopClass={scoopClass}
                                radiusClass={radiusClass}
                                className={`${cardBaseClass} ${positionClass}`}
                            />
                        );
                    })}

                    <div className="snap-start shrink-0 w-32"></div>
            </div>
        </div>
    </div>
  );
};

export default Projects;
