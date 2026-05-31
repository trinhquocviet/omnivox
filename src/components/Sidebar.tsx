import React, { useState } from 'react';
import { Mic, Users, Clock, Library, Box, Settings, ChevronLeft, ChevronRight } from 'lucide-react';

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
      className={`
        relative my-4 ml-4 flex flex-col justify-between 
        bg-base-200/40 backdrop-blur-3xl border border-white/20 dark:border-white/10 
        shadow-[0_8px_32px_rgba(0,0,0,0.1)] rounded-[24px] z-30
        transition-all duration-300 ease-out
        ${isExpanded ? 'w-64' : 'w-[72px] items-center'}
      `}
    >
      <div className="w-full flex flex-col py-4">
        {/* Toggle Button */}
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="btn btn-circle btn-sm h-7 w-7 min-h-0 absolute -right-3.5 top-8 bg-base-100 border-base-300 shadow-md text-base-content/70 hover:text-base-content z-40"
        >
          {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        <div className={`mt-2 ${isExpanded ? 'px-4' : 'px-2'} flex flex-col items-center`}>
          {/* Logo */}
          <div className="mb-6 w-full flex items-center px-1 overflow-hidden h-10">
             <div className="w-10 h-10 min-w-[40px] rounded-2xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center shadow-lg border border-white/20 text-white">
                <Mic className="w-5 h-5" />
             </div>
             <span 
               className={`
                 font-bold text-lg tracking-tight whitespace-nowrap transition-all duration-300 overflow-hidden
                 ${isExpanded ? 'opacity-100 max-w-[200px] ml-3' : 'opacity-0 max-w-0 ml-0'}
               `}
             >
               OmniVox
             </span>
          </div>

          {/* Navigation Links */}
          <ul className="menu w-full gap-2">
            {navItems.map((item) => {
              const isActive = urlPathname === item.href || (item.href !== '/' && urlPathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <li key={item.name} className="w-full flex">
                  <a 
                    href={item.href} 
                    className={`
                      flex items-center rounded-xl transition-all duration-200
                      ${!isExpanded ? 'tooltip tooltip-right justify-center px-0 gap-0' : ''}
                      ${isActive ? 'menu-active backdrop-blur-md' : 'hover:text-base-content'}
                    `}
                    data-tip={!isExpanded ? item.name : ''}
                  >
                    <Icon className="w-5" />
                    <span 
                      className={`
                        whitespace-nowrap transition-all duration-100 overflow-hidden
                        ${isExpanded ? 'opacity-100 max-w-[200px] ml-3' : 'opacity-0 max-w-0 ml-0'}
                      `}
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
