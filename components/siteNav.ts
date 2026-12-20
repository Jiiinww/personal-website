// The header does the scrolling between sections (it also keeps its own highlight in step), so anything else on
// the page that leads to a section asks it to: goTo('home') from the name in the footer, for one.
export type SectionId = 'home' | 'lab' | 'projects' | 'contact';

export const GO = 'site:go';
/** The header's "Hi!" or its "About me" tag was clicked: the "hi!" card or the About me boards open as soon as the
    footer's buttons are in view (Footer.tsx). */
export const CALL = 'site:call';
export type Callee = 'hi' | 'about';

export const goTo = (id: SectionId) => window.dispatchEvent(new CustomEvent<SectionId>(GO, { detail: id }));
export const call = (who: Callee) => window.dispatchEvent(new CustomEvent<Callee>(CALL, { detail: who }));
