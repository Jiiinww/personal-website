import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css'; // Tailwind, built with the site
import './shared/quiet-links.js'; // no link URL in the window's corner on hover

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// The built page already has the first screenful of HTML in it (vite.config.ts, prerender): React takes it over.
// In development the element is empty and React draws it.
if (rootElement.dataset.drawn !== undefined) {
  const takeOver = () => ReactDOM.hydrateRoot(rootElement, app);
  // Let the browser paint what is there first; a page nobody is looking at yet has no paint to wait for
  if (document.hidden || (document as Document & { prerendering?: boolean }).prerendering) takeOver();
  else requestAnimationFrame(() => setTimeout(takeOver));
}
else ReactDOM.createRoot(rootElement).render(app);