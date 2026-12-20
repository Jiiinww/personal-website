import React, { useState, useEffect, useRef } from 'react';

interface TypewriterProps {
  texts: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  className?: string;
}

export const Typewriter: React.FC<TypewriterProps> = ({
  texts,
  typingSpeed = 150,
  deletingSpeed = 50,
  pauseDuration = 2000,
  className = "",
}) => {
  const [displayText, setDisplayText] = useState('');
  const [isBlinking, setIsBlinking] = useState(true);
  const [cursorVisible, setCursorVisible] = useState(true);

  // Refs to hold mutable state without triggering re-renders for logic variables
  const indexRef = useRef(0);      // Current string index in array
  const charIndexRef = useRef(0);  // Current character index
  const isDeletingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleTyping = () => {
      const currentFullText = texts[indexRef.current];
      let delay = typingSpeed;

      if (isDeletingRef.current) {
        // Deleting state
        charIndexRef.current--;
        delay = deletingSpeed;
      } else {
        // Typing state
        charIndexRef.current++;
        // Add "human" randomness
        delay = typingSpeed - Math.random() * (typingSpeed / 2);
      }

      // Update UI
      const currentSubString = currentFullText.substring(0, charIndexRef.current);
      setDisplayText(currentSubString);

      // Logic for switching states
      if (!isDeletingRef.current && charIndexRef.current === currentFullText.length) {
        // Finished typing sentence
        isDeletingRef.current = true;
        delay = pauseDuration; // Pause at end
        setIsBlinking(true); // Ensure blink while waiting
      } else if (isDeletingRef.current && charIndexRef.current === 0) {
        // Finished deleting sentence
        isDeletingRef.current = false;
        indexRef.current = (indexRef.current + 1) % texts.length; // Move to next text
        delay = 500; // Pause before starting new
        setIsBlinking(true);
      } else {
        // While typing/deleting, stop blinking (cursor solid)
        setIsBlinking(false);
      }

      timerRef.current = setTimeout(handleTyping, delay);
    };

    // Start the loop
    timerRef.current = setTimeout(handleTyping, 500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [texts, typingSpeed, deletingSpeed, pauseDuration]);

  // Separate effect for cursor blinking
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isBlinking) {
      interval = setInterval(() => {
        setCursorVisible((v) => !v);
      }, 530); 
    } else {
      setCursorVisible(true);
    }
    return () => clearInterval(interval);
  }, [isBlinking]);

  return (
    <span className={`${className} inline-flex items-center`}>
      {displayText}
      <span 
        className={`block w-[2px] h-[1.1em] ml-[2px] bg-current ${isBlinking ? 'transition-opacity duration-500' : ''} ${cursorVisible ? 'opacity-100' : 'opacity-0'}`}
      ></span>
    </span>
  );
};