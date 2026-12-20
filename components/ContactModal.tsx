import React, { useState, useEffect, useRef } from 'react';
import { ContactModalProps, ContactFormData } from '../types';

// How long the card takes to rise out of its slot, or sink back into it
const CARD_MS = 750;
// The slot's edge sits this far below the card's resting bottom edge, so the bottom border comes into view
// a moment before the card lands and glides the last stretch, instead of appearing all at once.
const SLOT_GAP = 18;
// shadow-bling.com's easing: a quick start and a long, soft landing
const EASE = 'cubic-bezier(0.2, 0.9, 0.45, 1)';

const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  // Controls render lifecycle
  const [isMounted, setIsMounted] = useState(false);
  // The card is up (it rises out of the slot at its own bottom edge when this turns true, and sinks back when false)
  const [isActive, setIsActive] = useState(false);
  // The card's contents have come in. They only ever animate in: on close they stay put and sink with the card.
  const [isFilled, setIsFilled] = useState(false);
  
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    message: '',
  });
  
  // Track errors for each field individually
  const [errors, setErrors] = useState({
    name: false,
    email: false,
    message: false
  });
  
  const [isShaking, setIsShaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<'success' | 'error' | null>(null);

  // Counts openings and closings, so a late answer or timer from one can't touch the next
  const opening = useRef(0);
  const sending = useRef(false);

  useEffect(() => {
    opening.current += 1;
    if (isOpen) {
      setIsMounted(true);
    } else {
      setIsActive(false);
      // Wait for the card to sink out of sight, then unmount (and reset the contents for next time)
      const timer = setTimeout(() => {
        setIsMounted(false);
        setIsFilled(false);
      }, CARD_MS + 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Up it comes, once it is on the page. Counted from there, not from the click: on a busy page the card can be put in
  // later than two frames on, and would then appear already up and blurred, with nothing to animate from.
  useEffect(() => {
    if (!isOpen || !isMounted) return;
    // Double RAF ensures the browser paints the initial "closed" state
    // (e.g. translate-y-24) before applying the "open" state.
    // This forces the CSS transition to play even on the first render.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setIsActive(true);
        setIsFilled(true);
      });
    });
    // Closed again before it came up: don't bring it up after all
    return () => cancelAnimationFrame(frame);
  }, [isOpen, isMounted]);

  // Reset errors when modal closes
  useEffect(() => {
    if (!isOpen) {
      setErrors({ name: false, email: false, message: false });
      setIsShaking(false);
      setIsSubmitting(false);
      setSubmitResult(null);
    }
  }, [isOpen]);

  if (!isMounted) return null;

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Validate all fields
    const newErrors = {
      name: !formData.name.trim(),
      email: !validateEmail(formData.email),
      message: !formData.message.trim()
    };

    // If any field has an error
    if (newErrors.name || newErrors.email || newErrors.message) {
      setErrors(newErrors);
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500); // Shake duration
      return;
    }

    if (sending.current) return; // Enter pressed twice, or a double click
    sending.current = true;
    setIsSubmitting(true);
    setSubmitResult(null);
    const mine = opening.current;

    try {
      const formDataObj = new FormData(e.currentTarget);

      // The access_key is stored as a Cloudflare Worker secret — never in client code.
      // Update VITE_CONTACT_URL in .env.local to point to your deployed Worker URL.
      const workerUrl = import.meta.env.VITE_CONTACT_URL as string;
      const response = await fetch(workerUrl, {
        method: "POST",
        body: formDataObj,
        signal: AbortSignal.timeout?.(20000) // no answer: say so, rather than "Sending..." for good
      });

      const data = await response.json();

      if (data.success) {
        // It went out: empty the form, even if it was closed meanwhile, but not something written since
        setFormData((now) => (now.message === formData.message ? { name: '', email: '', message: '' } : now));
        if (mine !== opening.current) return;
        setSubmitResult('success');
        setErrors({ name: false, email: false, message: false });
        setTimeout(() => { if (mine === opening.current) onClose(); }, 1000);
      } else if (mine === opening.current) {
        setSubmitResult('error');
      }
    } catch {
      if (mine === opening.current) setSubmitResult('error');
    } finally {
      sending.current = false;
      if (mine === opening.current) setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error for the specific field being edited
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: false }));
    }
  };

  // --- Animation Helpers ---

  // Open: the card rises out of a slot at its own bottom edge, then its contents come in one after another
  // (labels rise out of their own slots, underlines draw left to right, the submit button rises last).
  // Close: the whole card sinks back into the slot at once, contents and all.
  const getDelayStyle = (enterDelay: number) => ({ transitionDelay: isFilled ? `${enterDelay}ms` : '0ms' });

  // Labels rise into place from behind their own bottom edge (the wrapper clips them)
  const getLabelClass = (hasError: boolean) => `block font-orbitron font-bold uppercase tracking-widest text-xs transition-[transform,color] duration-500 ease-[cubic-bezier(0.2,0.9,0.45,1)] ${
    isFilled ? 'translate-y-0' : 'translate-y-full'
  } ${hasError ? 'text-[#ff0000]' : 'text-text-light dark:text-text-dark'}`;

  // Lines: Expand from LEFT to RIGHT
  const getLineClass = (hasError: boolean) => `absolute bottom-0 left-0 h-[1px] transition-[width,background-color] duration-700 ease-[cubic-bezier(0.2,0.9,0.45,1)] ${
    isFilled ? 'w-full' : 'w-0'
  } ${hasError ? 'bg-[#ff0000]' : 'bg-black dark:bg-white'}`;

  // Submit Button: rises out of its slot like the labels
  const submitButtonClass = `bg-black dark:bg-white text-white dark:text-black px-6 py-2 font-orbitron font-bold uppercase tracking-widest text-xs mouse:hover:bg-[#ff0000] mouse:dark:hover:bg-[#ff0000] mouse:hover:text-white mouse:dark:hover:text-white transition-[transform,background-color,color] duration-500 ease-[cubic-bezier(0.2,0.9,0.45,1)] active:scale-95 ${
    isFilled ? 'translate-y-0' : 'translate-y-[110%]'
  }`;

  return (
    <>
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
          20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>

      {/* Backdrop */}
      {/* Rendered whenever mounted to allow clicking outside to close even during exit animation */}
      {/* High z-index to block interaction with underlying elements (Project Cards) */}
      <div 
        className="fixed inset-0 z-[9999] bg-transparent"
        onClick={onClose}
      />

      {/*
        Card Container
        Centered horizontally, positioned above the trigger button. Z-index 10000 to sit above the backdrop.

        Animation (after shadow-bling.com/contact):
        Open: the card rises out of a slot at its own bottom edge; its contents follow in a stagger.
        Close: the card sinks back into the slot straight away, contents and all.
      */}
      <div
        className="absolute bottom-full left-1/2 -translate-x-1/2 z-[10000] overflow-hidden px-2 pt-2"
        style={{
          width: 'calc(480px + 1rem)',
          maxWidth: 'calc(90vw + 1rem)',
          // The card still rests 2rem above the button; the slot reaches SLOT_GAP further down
          marginBottom: `calc(2rem - ${SLOT_GAP}px)`,
          paddingBottom: SLOT_GAP,
        }}
      >
        {/* The slot: this wrapper clips SLOT_GAP below the card's bottom edge (a little room at the sides and top for the shake) */}
        <div
          className="transition-transform motion-reduce:transition-none"
          style={{
            transform: isActive ? 'translateY(0)' : `translateY(calc(100% + ${SLOT_GAP + 1}px))`,
            transitionDuration: `${CARD_MS}ms`,
            transitionTimingFunction: EASE,
          }}
        >
        <div className={`relative ${isShaking ? 'animate-shake' : ''}`}>
          
          {/* 
             Main Shape Wrapper
             Replaced filter drop-shadow hack with a standard border to prevent text shadow artifacts.
             Removed clip-path and folded corner graphic.
          */}
          <div className="relative">
            {/* White Content Area */}
            {/* 
               Animated backdrop blur:
               - We use inline styles to explicitly animate backdrop-filter.
               - Duration: 7000ms (7 seconds), the same as behind the About me boards (index.css, .about__blur).
               - The tint is strong enough that the project card behind never reads through the labels;
                 the waves still do, faintly.
            */}
            <div 
              className="bg-background-light/85 dark:bg-background-dark/85 p-6 relative border border-black dark:border-white"
              style={{
                backdropFilter: isActive ? 'blur(2px)' : 'blur(0px)',
                WebkitBackdropFilter: isActive ? 'blur(2px)' : 'blur(0px)',
                transition: 'backdrop-filter 7000ms ease-out, -webkit-backdrop-filter 7000ms ease-out, background-color 300ms, border-color 300ms'
              }}
            >
              {/* Form Content */}
              <form onSubmit={handleSubmit} className="relative z-10 flex flex-col gap-5" noValidate>
                {/* Top Row: Name and Email */}
                <div className="grid grid-cols-2 gap-6">
                  {/* Name Field */}
                  <div className="group relative">
                    <div className="overflow-hidden mb-1">
                      <label className={getLabelClass(errors.name)} style={getDelayStyle(450)}>
                        Name
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full bg-transparent py-1 text-sm text-text-light dark:text-text-dark outline-none rounded-none font-orbitron font-bold tracking-widest"
                      />
                      {/* Animated Line */}
                      <div 
                        className={getLineClass(errors.name)}
                        style={getDelayStyle(510)}
                      />
                    </div>
                  </div>

                  {/* Email Field */}
                  <div className="group relative">
                    <div className="overflow-hidden mb-1">
                      <label className={getLabelClass(errors.email)} style={getDelayStyle(530)}>
                        Email
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full bg-transparent py-1 text-sm text-text-light dark:text-text-dark outline-none rounded-none font-orbitron font-bold tracking-widest"
                      />
                      {/* Animated Line */}
                      <div 
                        className={getLineClass(errors.email)}
                        style={getDelayStyle(590)}
                      />
                    </div>
                  </div>
                </div>

                {/* Message Field */}
                <div className="group w-full relative">
                  <div className="overflow-hidden mb-2">
                    <label className={getLabelClass(errors.message)} style={getDelayStyle(610)}>
                      Message
                    </label>
                  </div>
                  <div className="relative">
                    <textarea
                      name="message"
                      required
                      value={formData.message}
                      onChange={handleInputChange}
                      className="w-full h-24 bg-transparent py-2 text-sm text-text-light dark:text-text-dark outline-none resize-none rounded-none font-orbitron font-bold tracking-widest align-top"
                    />
                    {/* Animated Line */}
                    <div 
                      className={getLineClass(errors.message)}
                      style={getDelayStyle(670)}
                    />
                  </div>
                </div>

                {/* Breathing room above the last row */}
                <div aria-hidden="true" />

                {/* Submit Button Area, with a note on the fastest way to reach me (rises just before the button) */}
                <div className="select-none flex justify-between items-end gap-4 mr-8 overflow-hidden">
                  <p
                    className={`font-mono text-[10px] leading-snug text-gray-500 dark:text-gray-400 transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.45,1)] ${
                      isFilled ? 'translate-y-0' : 'translate-y-[110%]'
                    }`}
                    style={getDelayStyle(740)}
                  >
                    Fastest reply: DM me on any platform.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={submitButtonClass}
                    style={{
                      clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                      ...getDelayStyle(800)
                    }}
                  >
                    {isSubmitting ? 'Sending...' : submitResult === 'success' ? 'Sent!' : submitResult === 'error' ? 'Failed — Retry' : 'Submit'}
                  </button>
                </div>

              </form>
            </div>
          </div>
          
        </div>
        </div>
      </div>
    </>
  );
};

export default ContactModal;