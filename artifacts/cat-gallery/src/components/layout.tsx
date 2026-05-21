import { Link } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();
  const { data: userProfile } = useGetCurrentUser({
    query: {
      enabled: !!isSignedIn,
      retry: false,
    }
  });

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between w-full">
          <Link href={userProfile?.status === "approved" ? "/gallery" : "/"}>
            <a className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <img src={`${basePath}/logo.svg`} alt="Logo" className="w-6 h-6" />
              <span className="font-serif font-medium text-lg text-foreground tracking-tight">The Cat Gallery</span>
            </a>
          </Link>

          <nav className="flex items-center gap-4">
            {isSignedIn && userProfile?.status === "approved" && (
              <>
                <Link href="/gallery">
                  <a className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Gallery</a>
                </Link>
                {userProfile.role === "admin" && (
                  <Link href="/admin">
                    <a className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Admin</a>
                  </Link>
                )}
                <div className="w-px h-4 bg-border mx-2"></div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => signOut({ redirectUrl: basePath || "/" })}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Sign out
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col w-full">
        {children}
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground/60 font-serif">
        <p>© {new Date().getFullYear()} The Cat Gallery. Purrfectly private.</p>
      </footer>
    </div>
  );
}