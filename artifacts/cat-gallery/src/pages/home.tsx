import { useUser } from "@clerk/react";
import { Link, Redirect } from "wouter";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { isLoaded, isSignedIn } = useUser();
  const { data: userProfile, isLoading: isProfileLoading } = useGetCurrentUser({
    query: {
      enabled: !!isSignedIn,
      retry: false,
    }
  });

  if (isSignedIn && !isProfileLoading && userProfile) {
    if (userProfile.status === "approved") {
      return <Redirect to="/gallery" />;
    }
    if (userProfile.status === "pending") {
      return <Redirect to="/pending" />;
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-6 py-8 flex justify-between items-center max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/logo.svg`} alt="Cat Gallery Logo" className="w-8 h-8" />
          <span className="font-serif font-medium text-xl text-foreground tracking-tight">The Cat Gallery</span>
        </div>
        <nav>
          {isSignedIn ? null : (
            <Link href="/sign-in">
              <Button variant="ghost" className="font-serif text-lg text-primary hover:bg-primary/10 transition-colors" data-testid="link-sign-in">
                Sign In
              </Button>
            </Link>
          )}
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-3xl mx-auto pb-20">
        <h1 className="font-serif text-5xl md:text-7xl text-foreground mb-6 leading-tight tracking-tight">
          A cozy corner <br/>
          <span className="italic text-primary">for our feline friends.</span>
        </h1>
        <p className="text-xl text-muted-foreground mb-10 max-w-xl mx-auto font-sans leading-relaxed">
          Welcome to our private, invite-only album. A warm place to share the soft purrs, sleepy afternoons, and precious moments of the cats we love.
        </p>
        
        {isLoaded && !isSignedIn && (
          <Link href="/sign-up">
            <Button size="lg" className="h-14 px-8 font-serif text-xl rounded-full shadow-md hover:shadow-lg transition-all" data-testid="button-join">
              Request an Invitation
            </Button>
          </Link>
        )}
      </main>

      <div className="absolute bottom-0 left-0 w-full overflow-hidden pointer-events-none opacity-50 select-none">
        <svg viewBox="0 0 1440 320" className="w-full h-auto text-primary">
          <path fill="currentColor" fillOpacity="0.1" d="M0,256L48,261.3C96,267,192,277,288,261.3C384,245,480,203,576,192C672,181,768,203,864,213.3C960,224,1056,224,1152,208C1248,192,1344,160,1392,144L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>
    </div>
  );
}