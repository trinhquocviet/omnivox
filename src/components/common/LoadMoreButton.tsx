import React, { useEffect, useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';

interface LoadMoreButtonProps {
  onClick: () => void;
  isLoading: boolean;
  hasMore: boolean;
  className?: string;
}

export function LoadMoreButton({ onClick, isLoading, hasMore, className = '' }: LoadMoreButtonProps) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  
  // Performance: Use a stable ref for props to avoid recreating the observer
  const propsRef = useRef({ onClick, isLoading, hasMore });
  useEffect(() => {
    propsRef.current = { onClick, isLoading, hasMore };
  }, [onClick, isLoading, hasMore]);

  // Clean Code & Performance: Use a callback ref to manage observer lifecycle securely
  const elementRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    if (node) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          const { isIntersecting } = entry || {};
          const { isLoading: currentIsLoading, hasMore: currentHasMore, onClick: currentOnClick } = propsRef.current;
          
          if (isIntersecting && !currentIsLoading && currentHasMore) {
            currentOnClick();
          }
        },
        { threshold: 0.1, rootMargin: '100px' }
      );
      
      observer.observe(node);
      observerRef.current = observer;
    }
  }, []);

  if (!hasMore) {
    return (
      <div className={`py-8 text-center text-sm text-base-content/50 ${className}`}>
        No more items to load
      </div>
    );
  }

  return (
    <div ref={elementRef} className={`flex justify-center py-6 ${className}`}>
      <button 
        onClick={onClick} 
        disabled={isLoading}
        className="btn rounded-full px-8 shadow-sm flex items-center justify-center gap-2"
        aria-label={isLoading ? 'Loading more items' : 'Load more items'}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{isLoading ? 'Loading...' : 'Load More'}</span>
      </button>
    </div>
  );
}
