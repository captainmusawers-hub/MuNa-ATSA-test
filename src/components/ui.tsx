import React, { ReactNode } from 'react';

export type ButtonProps = React.ComponentProps<'button'> & {
  variant?: 'primary' | 'danger' | 'warning' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
};

export function Button({ 
  variant = 'primary', 
  size = 'md', 
  className = '', 
  children, 
  ...props 
}: ButtonProps) {
  const baseStyles = 'font-mono transition-all focus:outline-none focus:ring-1 focus:ring-atsa-green uppercase tracking-widest relative overflow-hidden rounded-2xl';

  const variants = {
    primary: 'bg-atsa-green/10 text-atsa-green border border-atsa-green/50 hover:bg-atsa-green hover:text-black hover:shadow-[0_0_20px_rgba(57,255,20,0.4)]',
    danger: 'bg-atsa-red/10 text-atsa-red border border-atsa-red/50 hover:bg-atsa-red hover:text-black hover:shadow-[0_0_20px_rgba(255,49,49,0.4)]',
    warning: 'bg-atsa-amber/10 text-atsa-amber border border-atsa-amber/50 hover:bg-atsa-amber hover:text-black hover:shadow-[0_0_20px_rgba(251,191,36,0.4)]',
    outline: 'bg-transparent text-atsa-green border border-atsa-green/30 hover:bg-atsa-green hover:text-black',
    ghost: 'bg-transparent text-atsa-green hover:bg-atsa-green/20 border border-transparent',
  };

  const sizes = {
    sm: 'px-4 py-1.5 text-xs',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-4 text-base font-bold',
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className} disabled:opacity-50 disabled:cursor-not-allowed active:scale-95`}
      {...props}
    >
      {children}
    </button>
  );
}

export type CardProps = React.ComponentProps<'div'> & {
  children: ReactNode;
  variant?: 'default' | 'danger' | 'warning';
};

export function Card({ children, className = '', variant = 'default', ...props }: CardProps) {
  const variants = {
    default: 'border-atsa-green/20 hud-glass',
    danger: 'border-atsa-red/30 hud-glass shadow-[0_0_30px_rgba(255,49,49,0.1)]',
    warning: 'border-atsa-amber/40 hud-glass shadow-[0_0_30px_rgba(251,191,36,0.1)]',
  };

  return (
    <div className={`border p-8 rounded-[2.5rem] ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
