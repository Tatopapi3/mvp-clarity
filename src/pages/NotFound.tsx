import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { EmptyStackArt } from "@/components/visual/Illustrations";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <AuthLayout showPitch={false}>
      <div className="surface-raised flex flex-col items-center p-8 text-center">
        <EmptyStackArt className="max-w-[11rem]" />
        <p className="t-eyebrow mt-4">Error 404</p>
        <h1 className="t-headline mt-3">We couldn&apos;t find that page</h1>
        <p className="t-body mt-2 text-muted-foreground">The link may be old, or the address may have a typo.</p>
        <Button asChild variant="hero" className="mt-6 !px-6 !py-4">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </AuthLayout>
  );
};

export default NotFound;
