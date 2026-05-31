import React, { useState } from 'react';
import { Mic, Users, Clock, Library, Box, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';
import omnivoxLogo from '../assets/omnivox-logo.webp';
import omnivoxTextRaw from '../assets/omnivox-text.svg?raw';

export function Sidebar({ urlPathname }: { urlPathname: string }) {
  const [isExpanded, setIsExpanded] = useState(true);

  const navItems = [
    { name: 'Voice Clone', href: '/', icon: Mic },
    { name: 'Profiles', href: '/profiles', icon: Users },
    { name: 'History', href: '/history', icon: Clock },
    { name: 'Stories', href: '/stories', icon: Library },
    { name: 'Models', href: '/models', icon: Box },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside 
      className={clsx([
        "relative my-4 ml-4 flex flex-col justify-between",
        "bg-base-200/40 backdrop-blur-3xl border border-white/20 dark:border-white/10",
        "shadow-[0_8px_32px_rgba(0,0,0,0.1)] rounded-[24px] z-30",
        "transition-all duration-300 ease-out",
        { "w-64": isExpanded, "w-[72px] items-center": !isExpanded }
      ])}
    >
      <div className="w-full flex flex-col py-4">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="btn btn-circle btn-sm h-7 w-7 min-h-0 absolute -right-3.5 top-8 bg-base-100 border-base-300 shadow-md text-base-content/70 hover:text-base-content z-40"
        >
          {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        <div className={clsx("mt-2 flex flex-col items-center", isExpanded ? "px-4" : "px-2")}>
          <div className="mb-6 w-full flex items-center px-1 overflow-hidden h-10">
             <div className="w-10 h-10 min-w-[40px] flex items-center justify-center overflow-hidden">
                <img src={omnivoxLogo} alt="OmniVox" className="w-full h-full object-contain" />
             </div>
             <div 
               className={clsx(
                 "transition-all duration-300 overflow-hidden text-neutral h-6 flex items-center",
                 isExpanded ? "opacity-100 max-w-[200px] ml-3" : "opacity-0 max-w-0 ml-0"
               )}
               style={{ width: isExpanded ? '120px' : '0px' }}
               dangerouslySetInnerHTML={{ 
                 __html: omnivoxTextRaw
                   .replace(/fill="black"/g, 'fill="currentColor"')
                   .replace('<svg ', '<svg class="w-full h-full" ')
               }}
             />
          </div>

          {/* Navigation Links */}
          <ul className={clsx("menu w-full gap-2 p-0", !isExpanded && "items-center")}>
            {navItems.map((item) => {
              const isActive = urlPathname === item.href || (item.href !== '/' && urlPathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <li 
                  key={item.name} 
                  className={clsx("w-full flex", !isExpanded && "tooltip tooltip-right")}
                  data-tip={!isExpanded ? item.name : undefined}
                >
                  <a 
                    href={item.href} 
                    className={clsx(
                      "flex items-center text-gray-800 dark:text-gray-200 transition-all duration-200",
                      !isExpanded ? "justify-center w-12 h-12 p-0 rounded-full" : "w-full px-4 py-3 rounded-full",
                      isActive ? "bg-base-200 font-semibold" : "hover:bg-base-200/50"
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span 
                      className={clsx(
                        "whitespace-nowrap transition-all duration-300 overflow-hidden",
                        isExpanded ? "opacity-100 max-w-[200px] ml-3" : "opacity-0 max-w-0 ml-0 hidden"
                      )}
                    >
                      {item.name}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}

