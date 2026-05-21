import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetCurrentUser } from "@workspace/api-client-react";

import Home from "@/pages/home";
import Pending from "@/pages/pending";
import Gallery from "@/pages/gallery";
import Admin from "@/pages/admin";
import Layout from "@/components/layout";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(25 50% 50%)",
    colorForeground: "hsl(20 20% 20%)",
    colorMutedForeground: "hsl(20 10% 40%)",
    colorDanger: "hsl(0 50% 50%)",
    colorBackground: "hsl(40 33% 98%)",
    colorInput: "hsl(40 20% 85%)",
    colorInputForeground: "hsl(20 20% 20%)",
    colorNeutral: "hsl(40 20% 85%)",
    fontFamily: "DM Sans, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#FDFBF7] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg border border-[#EBE6DD]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "font-serif text-3xl text-[#333333]",
    headerSubtitle: "font-sans text-[#5E5955]",
    socialButtonsBlockButtonText: "font-sans font-medium text-[#333333]",
    formFieldLabel: "font-sans font-medium text-[#333333]",
    footerActionLink: "font-sans font-medium text-[#BF6F4B] hover:text-[#995535]",
    footerActionText: "font-sans text-[#5E5955]",
    dividerText: "font-sans text-[#5E5955]",
    identityPreviewEditButton: "text-[#BF6F4B]",
    formFieldSuccessText: "text-[#4A804D]",
    alertText: "font-sans text-[#333333]",
    logoBox: "mb-6 flex justify-center",
    logoImage: "h-12 w-auto",
    socialButtonsBlockButton: "rounded-xl border-[#EBE6DD] bg-white hover:bg-[#F6F3ED] transition-colors",
    formButtonPrimary: "font-sans font-medium text-lg rounded-xl bg-[#BF6F4B] hover:bg-[#995535] text-white shadow-sm transition-all",
    formFieldInput: "rounded-xl border-[#EBE6DD] bg-white focus:ring-[#BF6F4B] focus:border-[#BF6F4B]",
    footerAction: "bg-[#F6F3ED] py-4",
    dividerLine: "bg-[#EBE6DD]",
    alert: "bg-[#FDFBF7] border border-[#EBE6DD] rounded-xl",
    otpCodeFieldInput: "rounded-xl border-[#EBE6DD] bg-white",
    formFieldRow: "mb-4",
    main: "p-8",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ProtectedRoute({ component: Component, adminOnly = false }: { component: React.ComponentType, adminOnly?: boolean }) {
  const { isSignedIn, isLoaded } = useUser();
  const { data: userProfile, isLoading } = useGetCurrentUser({
    query: {
      enabled: !!isSignedIn,
      retry: false,
    }
  });

  if (!isLoaded || isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-full border-4 border-primary/30 border-t-primary animate-spin"></div></div>;
  if (!isSignedIn) return <Redirect to="/" />;
  if (userProfile?.status === "pending") return <Redirect to="/pending" />;
  if (userProfile?.status === "rejected") return <div className="p-8 text-center"><h1 className="text-2xl text-destructive font-serif">Account Rejected</h1><p>Your request was not approved.</p></div>;
  
  if (adminOnly && userProfile?.role !== "admin") return <Redirect to="/gallery" />;
  
  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to view the gallery",
          },
        },
        signUp: {
          start: {
            title: "Request an Invitation",
            subtitle: "Sign up to join our private gallery",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          <Route path="/pending">
            {() => (
              <Show when="signed-in">
                <Pending />
              </Show>
            )}
          </Route>
          
          <Route path="/gallery">
            {() => <ProtectedRoute component={Gallery} />}
          </Route>
          
          <Route path="/admin">
            {() => <ProtectedRoute component={Admin} adminOnly={true} />}
          </Route>

          <Route path="*">
            <div className="min-h-screen flex items-center justify-center font-serif text-2xl">404 - Not Found</div>
          </Route>
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <TooltipProvider>
        <ClerkProviderWithRoutes />
        <Toaster />
      </TooltipProvider>
    </WouterRouter>
  );
}

export default App;