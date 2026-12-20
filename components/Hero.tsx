import React from 'react';
import { SocialLink } from '../types';
import { Typewriter } from './Typewriter';
import FaIcon from './FaIcon';
import { faBilibili, faTiktok, faGithub, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { faArrowDown } from '@fortawesome/free-solid-svg-icons';

// Your accounts: change the links, delete the ones you don't have.
const socialLinks: SocialLink[] = [
  { id: 'bilibili', icon: faBilibili, href: 'https://www.bilibili.com', label: '哔哩哔哩' },
  { id: 'douyin', icon: faTiktok, href: 'https://www.douyin.com', label: 'Douyin' },
  { id: 'xiaohongshu', icon: null, href: 'https://www.xiaohongshu.com', label: 'Xiaohongshu' },
  { id: 'github', icon: faGithub, href: 'https://github.com', label: 'GitHub' },
  { id: 'twitter', icon: faXTwitter, href: 'https://x.com', label: 'X' },
];

const XiaohongshuIcon = () => (
  <svg
    viewBox="0 0 1024 1024"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M960 797.248V226.784C960 137.248 886.752 64 797.216 64H226.784C137.248 64 64 137.248 64 226.784v570.464c0 88.64 71.808 161.344 160.16 162.752h575.68c88.32-1.408 160.16-74.08 160.16-162.752" fill="currentColor" />
    <path d="M700.544 384h50.4v18.048c0 1.44.704 2.112 2.08 2.08 29.888-.896 60 .064 75.424 30.72 9.184 18.176 7.296 45.824 6.784 67.52-.032 1.28.576 1.984 1.792 2.112 3.52.32 6.944.64 10.272 1.056 59.424 7.136 47.68 63.168 47.872 107.2.096 15.36-1.632 26.592-5.12 33.76-7.36 14.848-20.544 23.36-39.552 25.472H813.44l-18.944-43.968a1.44 1.44 0 0 1 .096-1.344 1.376 1.376 0 0 1 1.152-.64l40.192-.032c2.24 0 4.352-.96 5.888-2.624a8.896 8.896 0 0 0 2.368-6.176c-.192-13.44-.288-26.848-.224-40.256 0-12.064-5.696-18.24-17.184-18.56-12.992-.32-37.6-.32-73.856.064-1.28 0-1.92.704-1.92 2.08l-.192 111.456H700.48l-.16-111.936a1.984 1.984 0 0 0-1.952-2.048h-47.04a2.24 2.24 0 0 1-2.176-2.24l.064-48.704c0-1.632.768-2.464 2.304-2.464l46.496.096a2.208 2.208 0 0 0 1.6-.704 2.432 2.432 0 0 0 .64-1.664v-42.112a2.784 2.784 0 0 0-2.688-2.848l-28.704.128c-1.504 0-2.24-.8-2.24-2.368l-.096-48.96c0-1.44.64-2.144 2.08-2.144h29.728c1.28 0 1.92-.64 1.92-2.016l.32-17.984zm52.192 120.736 31.264-.064c.512 0 .992-.224 1.344-.608a2.016 2.016 0 0 0 .544-1.408l-.16-39.136c0-3.072-2.24-5.568-4.96-5.568l-25.088.064a4.704 4.704 0 0 0-3.52 1.664 5.984 5.984 0 0 0-1.44 4l.16 39.136c0 1.088.864 1.92 1.856 1.92zM429.344 508.256c-12.16.224-34.144 3.616-38.944-12.032-2.912-9.344 3.68-22.368 7.68-31.488 11.392-25.952 22.56-52 33.536-78.144.448-1.056 1.216-1.6 2.304-1.6h48.096c.416 0 .768.224.96.576a1.28 1.28 0 0 1 .128 1.152l-27.84 65.056c-.64 1.504-.48 3.2.352 4.608a4.544 4.544 0 0 0 3.84 2.176h41.216c.512 0 .96.256 1.248.672.256.448.32.96.096 1.44-11.904 27.744-23.776 55.296-35.616 82.656-1.184 2.72-1.696 4.736-1.504 6.016.416 2.784 1.984 4.192 4.672 4.224l26.08.16c1.504.032 1.984.768 1.376 2.24l-16.864 39.68a3.328 3.328 0 0 1-3.2 2.208c-26.496.32-45.024.32-55.584-.16-17.472-.8-21.76-16.096-14.976-31.872l23.968-55.936a1.216 1.216 0 0 0-.096-1.088 1.088 1.088 0 0 0-.96-.544zM229.504 671.968h-18.88l-18.496-43.424a1.408 1.408 0 0 1 .096-1.312 1.28 1.28 0 0 1 1.088-.64l26.112-.064a6.112 6.112 0 0 0 5.984-6.24l.704-230.304a2.24 2.24 0 0 1 2.208-2.304h44.928c2.112 0 3.168 1.12 3.2 3.328.192 77.984.192 154.624 0 229.952-.128 30.912-14.464 52.032-46.944 51.008z" className="fill-white mouse:group-hover:fill-black dark:fill-black mouse:dark:group-hover:fill-white" />
    <path d="M650.944 671.968H480.512l22.848-51.52a3.04 3.04 0 0 1 2.976-1.952l41.728.064c1.472 0 2.24-.736 2.24-2.24V460c0-1.344-.64-2.016-1.92-2.016l-27.68-.032c-1.248 0-2.24-1.088-2.24-2.4v-50.144c0-.768.576-1.408 1.312-1.408h112.832c1.408 0 2.08.736 2.08 2.208l.064 49.6c0 1.44-.704 2.176-2.112 2.176h-27.904c-1.28 0-1.92.672-1.92 2.016v156.224c0 1.504.736 2.24 2.144 2.24l44.224.096c1.216 0 1.824.64 1.824 1.92L650.944 672zM853.92 408.864c34.816-23.936 59.328 37.088 21.184 47.552-6.208 1.728-16.096 1.824-29.632.32-1.216-.128-1.792-.8-1.792-2.08-.192-14.4-3.04-36.672 10.24-45.76zM373.312 588.288l-23.04 53.664c-2.08 4.8-4.352 4.896-6.88.384-16.96-30.656-22.72-55.68-26.048-93.792-2.56-29.6-4.768-59.2-6.688-88.864-.064-1.344.544-2.016 1.824-2.016l46.688.032c1.312 0 2.048.704 2.144 2.048 2.4 34.496 4.928 68.896 7.552 103.2.672 8.832 2.176 16.16 4.48 21.984a4.16 4.16 0 0 1-.032 3.36zM128 586.304v-2.208a22.592 22.592 0 0 0 4.16-10.112c3.456-38.08 6.272-76.128 8.48-114.208.096-1.184.672-1.792 1.792-1.792h47.68c.416 0 .832.192 1.152.544.288.32.448.768.416 1.216a6351.04 6351.04 0 0 1-8.416 105.184c-2.24 25.44-10.368 59.488-27.36 80.128-1.088 1.312-2.016 1.184-2.72-.416L128 586.304zM453.184 671.968h-69.056l-8.8-3.488c-1.248-.48-1.6-1.344-1.024-2.592l21.664-49.6c.64-1.44 1.664-1.984 3.136-1.6 23.68 6.432 51.104 3.776 75.328 3.872 1.504.032 1.92.768 1.28 2.176l-22.528 51.2z" className="fill-white mouse:group-hover:fill-black dark:fill-black mouse:dark:group-hover:fill-white" />
  </svg>
);

const Hero: React.FC = () => {
  return (
    <section id="home" className="select-none flex-grow flex flex-col items-center justify-center pt-32 pb-20 px-4 min-h-screen relative z-10">
      <div className="text-center w-full max-w-4xl mx-auto flex flex-col h-full justify-center items-center">
        
        <div className="max-w-xl mx-auto mb-8">
          <p className="font-mono text-gray-600 dark:text-gray-400 text-sm leading-relaxed text-center">
          One sentence you want people to remember goes here.
          </p>
        </div>

        <h1 className="text-7xl md:text-9xl font-shadows uppercase tracking-[-0.08em] leading-[0.8] mb-6">
          Your Name
        </h1>
        
        {/* Typewriter Component Replacement */}
        <Typewriter 
          texts={['What you do', 'What you make', 'What you love']} 
          className="font-orbitron text-primary text-sm font-bold tracking-widest uppercase mb-12 h-6"
        />

        <div className="w-24 h-px bg-gray-400 dark:bg-gray-600 mx-auto mb-10"></div>

        <div className="flex justify-center gap-4 sm:gap-6 mb-20">
          {socialLinks.map((link) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              // Colours swap on hover, size stays (index.css, .social)
              className="social w-10 h-10 border-[1.5px] border-black dark:border-white rounded-full flex items-center justify-center group"
              aria-label={link.label}
            >
              {link.id === 'xiaohongshu' ? (
                <XiaohongshuIcon />
              ) : (
                link.icon && <FaIcon icon={link.icon} />
              )}
            </a>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center animate-bounce">
          <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-gray-400 mb-2">Scroll</span>
          <FaIcon icon={faArrowDown} className="text-gray-400 text-xs" />
        </div>
      </div>
    </section>
  );
};

export default Hero;
