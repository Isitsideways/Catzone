import { useGetCurrentUser } from "@workspace/api-client-react";
import { Redirect } from "wouter";
import { useClerk } from "@clerk/react";
import { Button } from "@/components/ui/button";

export default function Pending() {
  const { data: userProfile, isLoading } = useGetCurrentUser({
    query: {
      retry: false,
    }
  });
  const { signOut } = useClerk();

  if (isLoading) return null;

  if (userProfile?.status === "approved") {
    return <Redirect to="/gallery" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-card p-10 rounded-2xl shadow-lg border border-card-border">
        <div className="mb-6 mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round">
            <path d="M12 2v20" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </div>
        <h1 className="font-serif text-3xl text-foreground mb-4">You're on the list!</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          We're just brewing a fresh pot of tea and reviewing your request. Please check back soon once an admin approves your account.
        </p>
        <Button 
          variant="outline" 
          onClick={() => signOut({ redirectUrl: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" })}
          className="w-full font-serif"
          data-testid="button-sign-out"
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}