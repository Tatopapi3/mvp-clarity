import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle, LinkIcon } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';

const resetPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isValidSession, setIsValidSession] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  // Check if user has a valid recovery session
  useEffect(() => {
    const checkSession = async () => {
      setIsCheckingSession(true);
      
      // The recovery token is handled automatically by Supabase
      // We need to check if there's an active session after the redirect
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (session) {
        setIsValidSession(true);
      } else {
        // Try to exchange the token from URL if present
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const type = hashParams.get('type');
        
        if (type === 'recovery' && accessToken) {
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          });
          
          if (!setSessionError) {
            setIsValidSession(true);
          }
        }
      }
      
      setIsCheckingSession(false);
    };

    checkSession();
  }, []);

  const handleResetPassword = async (data: ResetPasswordFormData) => {
    setIsLoading(true);
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      });

      if (error) {
        throw error;
      }

      setIsSuccess(true);
      toast.success('Password updated successfully!');
      
      // Sign out and redirect to login after a delay
      setTimeout(async () => {
        await supabase.auth.signOut();
        navigate('/');
      }, 2000);
      
    } catch (error) {
      console.error('Error resetting password:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingSession) {
    return (
      <AuthLayout showPitch={false}>
        <div role="status" aria-live="polite" className="surface-raised flex flex-col items-center gap-4 p-10 text-center">
          <Loader2 aria-hidden className="h-8 w-8 animate-spin text-accent-text" />
          <p className="text-muted-foreground">Verifying reset link...</p>
        </div>
      </AuthLayout>
    );
  }

  if (!isValidSession && !isSuccess) {
    return (
      <AuthLayout showPitch={false}>
        <div className="surface-raised p-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/12 text-destructive">
            <LinkIcon aria-hidden className="h-8 w-8" />
          </div>
          <h1 className="t-headline !text-2xl">Invalid or expired link</h1>
          <p className="t-body mt-2 text-muted-foreground">
            This password reset link is invalid or has expired. Please request a new one.
          </p>
          <Button variant="hero" className="mt-6 w-full !px-4 !py-4 !text-sm" onClick={() => navigate('/')}>
            Back to Login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout showPitch={false}>
        <div className="surface-raised p-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-success/12 text-success-text">
            <CheckCircle aria-hidden className="h-8 w-8" />
          </div>
          <h1 className="t-headline !text-2xl">Password reset successful</h1>
          <p className="t-body mt-2 text-muted-foreground">
            Your password has been updated. You will be redirected to the login page.
          </p>
          <Button variant="hero" className="mt-6 w-full !px-4 !py-4 !text-sm" onClick={() => navigate('/')}>
            Go to Login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout showPitch={false}>
      <div className="surface-raised p-6 sm:p-8">
        <p className="t-eyebrow mb-2">MVP Clarity</p>
        <h1 className="t-headline !text-2xl">Set your new password</h1>
        <p className="t-small mt-1.5 text-muted-foreground">Enter your new password below.</p>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleResetPassword)} className="mt-6 space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password</FormLabel>
                  <FormControl>
                    <Input placeholder="At least 6 characters" type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm New Password</FormLabel>
                  <FormControl>
                    <Input placeholder="Repeat your password" type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" variant="hero" className="w-full !px-4 !py-4 !text-sm" disabled={isLoading}>
              {isLoading && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </form>
        </Form>
      </div>
    </AuthLayout>
  );
}
