import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy, Download, Check, Home } from 'lucide-react';

interface SpecScreenProps {
  spec: string;
  onBack: () => void;
  onHome: () => void;
}

export function SpecScreen({ spec, onBack, onHome }: SpecScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(spec);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([spec], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mvp-specification.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Parse markdown for display
  const renderSpec = () => {
    const lines = spec.split('\n');
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <h1 key={index} className="text-2xl font-bold text-foreground mt-8 mb-4 first:mt-0">
            {line.replace('# ', '')}
          </h1>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h2 key={index} className="text-lg font-semibold text-foreground mt-6 mb-3">
            {line.replace('## ', '')}
          </h2>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={index} className="text-muted-foreground ml-4 mb-1">
            {line.replace('- ', '')}
          </li>
        );
      }
      if (line.match(/^\d+\./)) {
        return (
          <li key={index} className="text-muted-foreground ml-4 mb-1 list-decimal">
            {line.replace(/^\d+\.\s*/, '')}
          </li>
        );
      }
      if (line.trim() === '') {
        return <div key={index} className="h-2" />;
      }
      return (
        <p key={index} className="text-muted-foreground mb-2">
          {line}
        </p>
      );
    });
  };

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

      <div className="flex-1 flex flex-col items-center max-w-3xl mx-auto w-full">
        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          Shareable MVP Spec
        </h2>

        <p className="text-muted-foreground text-center mb-8">
          A clean, one-page specification ready to share.
        </p>

        {/* Spec content */}
        <div className="w-full card-elevated p-8 mb-8">
          <div className="prose prose-slate max-w-none">
            {renderSpec()}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-4">
          <Button variant="outline" onClick={handleCopy}>
            {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
            {copied ? 'Copied!' : 'Copy to clipboard'}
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
