import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, Plus, Trash2, Clock, ChevronRight } from 'lucide-react';
import { MVPSession } from '@/hooks/use-mvp-sessions';
import { formatDistanceToNow } from 'date-fns';

interface SessionsListScreenProps {
  sessions: MVPSession[];
  isLoading: boolean;
  onNewSession: () => void;
  onLoadSession: (session: MVPSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onSignOut?: () => void;
}

const stepLabels: Record<string, string> = {
  'idea-input': 'Idea Input',
  'lane-generation': 'Lane Generation',
  'tradeoff-evaluation': 'Tradeoff Evaluation',
  'recommendation': 'Recommendation',
  'commitment-output': 'Commitment',
  'slides': 'Slides',
  'spec': 'Spec Complete',
};

export function SessionsListScreen({
  sessions,
  isLoading,
  onNewSession,
  onLoadSession,
  onDeleteSession,
  onSignOut,
}: SessionsListScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center px-6 py-12 animate-fade-in bg-muted">
      <div className="w-full max-w-3xl space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent/10 text-accent">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">MVP Clarity</h1>
              <p className="text-sm text-muted-foreground">Your saved sessions</p>
            </div>
          </div>
          {onSignOut && (
            <Button variant="ghost" size="sm" onClick={onSignOut}>
              Sign out
            </Button>
          )}
        </div>

        {/* New Session Button */}
        <Button onClick={onNewSession} className="w-full" size="lg">
          <Plus className="w-5 h-5 mr-2" />
          Start New MVP Decision
        </Button>

        {/* Sessions List */}
        <div className="space-y-4">
          <h2 className="text-lg font-medium text-foreground">Recent Sessions</h2>
          
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading sessions...
            </div>
          ) : sessions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No sessions yet. Start your first MVP decision!
                </p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="h-[calc(100vh-350px)]">
              <div className="space-y-3 pr-4">
                {sessions.map((session) => (
                  <Card 
                    key={session.id} 
                    className="group hover:shadow-md transition-all cursor-pointer"
                    onClick={() => onLoadSession(session)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-base font-medium truncate pr-4">
                            {session.title}
                          </CardTitle>
                          <CardDescription className="flex items-center gap-2 mt-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                              {stepLabels[session.current_step] || session.current_step}
                            </span>
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSession(session.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {session.idea}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    </div>
  );
}
