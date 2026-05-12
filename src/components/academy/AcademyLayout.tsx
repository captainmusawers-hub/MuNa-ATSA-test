import React, { ReactNode } from 'react';
import { Button } from '../ui';
import { BookOpen } from 'lucide-react';

interface AcademyLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  onExit?: () => void;
}

export function AcademyLayout({ title, subtitle, children, onExit }: AcademyLayoutProps) {
  return (
    <div className="min-h-full w-full bg-[#E5E9F0] text-[#2E3440] font-sans flex flex-col p-8 rounded border-4 border-[#88C0D0]">
      <header className="flex justify-between items-start border-b-2 border-[#88C0D0] pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-[#5E81AC] font-bold text-sm uppercase tracking-widest mb-1">
            <BookOpen className="w-4 h-4" />
            Phase 1: The Academy (Study Mode)
          </div>
          <h1 className="text-3xl font-extrabold text-[#2E3440]">{title}</h1>
          <p className="text-[#4C566A] mt-1">{subtitle}</p>
        </div>
        {onExit && (
          <Button variant="outline" onClick={onExit} className="border-[#4C566A] text-[#4C566A] hover:bg-[#4C566A] hover:text-white">
            EXIT ACADEMY
          </Button>
        )}
      </header>
      
      <main className="flex-1 flex flex-col items-center justify-center">
        {children}
      </main>
    </div>
  );
}
