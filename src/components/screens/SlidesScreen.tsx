import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { MVPSlide } from '@/types/mvp';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Copy, Download, Check, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SlidesScreenProps {
  slides: MVPSlide[];
  onBack: () => void;
  onHome: () => void;
}

export function SlidesScreen({ slides, onBack, onHome }: SlidesScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copied, setCopied] = useState(false);

  const goToSlide = (index: number) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlide(index);
    }
  };

  const handleCopyAll = () => {
    const text = slides.map(slide => 
      `# ${slide.title}\n\n${slide.content.map(c => `• ${c}`).join('\n')}`
    ).join('\n\n---\n\n');
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const text = slides.map(slide => 
      `# ${slide.title}\n\n${slide.content.map(c => `• ${c}`).join('\n')}`
    ).join('\n\n---\n\n');
    
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mvp-prototype-slides.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const slide = slides[currentSlide];

  return (
    <div className="min-h-screen flex flex-col px-6 py-12 animate-fade-in">
      {/* Navigation buttons */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to summary
        </button>
        <button
          onClick={onHome}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <Home className="w-4 h-4 mr-2" />
          Home
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center max-w-4xl mx-auto w-full">
        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          MVP Prototype Slides
        </h2>

        <p className="text-muted-foreground text-center mb-8">
          A concise narrative to share with developers, stakeholders, or early users.
        </p>

        {/* Slide navigation dots */}
        <div className="flex items-center gap-2 mb-8">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={cn(
                'w-2 h-2 rounded-full transition-all',
                currentSlide === index 
                  ? 'w-8 bg-accent' 
                  : 'bg-muted hover:bg-muted-foreground/30'
              )}
            />
          ))}
        </div>

        {/* Slide container */}
        <div className="w-full slide-container flex flex-col justify-between animate-scale-in" key={currentSlide}>
          <div>
            <div className="text-sm text-muted-foreground mb-4">
              Slide {currentSlide + 1} of {slides.length}
            </div>
            
            <h3 className="text-2xl md:text-3xl font-semibold text-foreground mb-8">
              {slide.title}
            </h3>

            <ul className="space-y-4">
              {slide.content.map((item, index) => (
                <li key={index} className="flex items-start gap-3 text-lg text-muted-foreground">
                  <span className="w-2 h-2 rounded-full bg-accent mt-2.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Slide navigation */}
          <div className="flex items-center justify-between mt-8 pt-8 border-t border-border">
            <Button
              variant="ghost"
              onClick={() => goToSlide(currentSlide - 1)}
              disabled={currentSlide === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              variant="ghost"
              onClick={() => goToSlide(currentSlide + 1)}
              disabled={currentSlide === slides.length - 1}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-4 mt-8">
          <Button variant="outline" onClick={handleCopyAll}>
            {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
            {copied ? 'Copied!' : 'Copy all slides'}
          </Button>
          <Button variant="default" onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" />
            Download as Markdown
          </Button>
        </div>
      </div>
    </div>
  );
}
