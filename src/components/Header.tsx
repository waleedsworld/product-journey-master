import { useAuth } from "./auth/AuthProvider";
import { Navigation } from "./header/Navigation";
import { CartButton } from "./header/CartButton";
import { AuthButtons } from "./header/AuthButtons";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageContent, validatePageContent } from "@/types/content";
import { useToast } from "@/hooks/use-toast";

interface HeaderProps {
  brandName?: string;
}

const Header = ({ brandName = "Supreme Crash Cams" }: HeaderProps) => {
  const { session } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const path = location.pathname.slice(1);
  const [categorySlug, slug] = path.split('/');
  const finalSlug = slug ? `${categorySlug}/${slug}` : categorySlug || '';

  // List of routes where we don't want to show the brand name
  const hideLogoRoutes = ['about', 'features', 'why-us', 'reviews', 'order-tracking'];

  // Fetch page content for the current route
  const { data: page, error } = useQuery({
    queryKey: ['page', finalSlug],
    queryFn: async () => {
      try {
        console.log('Fetching page content for slug:', finalSlug);
        
        if (!finalSlug) {
          const { data, error } = await supabase
            .from('pages')
            .select('content')
            .eq('slug', '')
            .single();
          
          if (error) {
            if (error.code === 'PGRST116') {
              console.log('No root page found, using default brand name');
              return null;
            }
            throw error;
          }
          return data;
        }
        
        const { data, error } = await supabase
          .from('pages')
          .select('content')
          .eq('slug', finalSlug)
          .maybeSingle();
        
        if (error) {
          console.error('Error fetching page:', error);
          throw error;
        }
        
        console.log('Fetched page content:', data?.content);
        return data;
      } catch (error: any) {
        // Fail quietly to the built-in default content instead of alarming
        // visitors with a destructive toast on the public storefront.
        console.error('Error fetching page content, falling back to defaults:', error);
        return null;
      }
    },
    enabled: true // Always fetch, even for root page
  });

  // Safely cast and validate the content
  const content = page?.content as unknown;
  const validation = validatePageContent(content);
  
  // Extract brandName from content if valid, otherwise use default
  const pageContent = content as PageContent;
  const displayBrandName = validation.isValid && pageContent?.brandName ? pageContent.brandName : brandName;

  console.log('Content validation:', validation);
  console.log('Display brand name:', displayBrandName);

  useEffect(() => {
    // Gently invite non-authenticated visitors to claim their discount — but only
    // once per browser, and after they've had a moment to see the page first.
    // (The old behaviour slammed the dialog open on every load, which was hostile
    // on mobile.) The "seen" flag keeps returning visitors nag-free.
    if (session || location.pathname !== '/') return;
    if (typeof window === 'undefined') return;
    if (localStorage.getItem('sf_promo_seen') === '1') return;

    const timer = setTimeout(() => {
      document.querySelector<HTMLButtonElement>('[data-trigger="login-dialog"]')?.click();
      localStorage.setItem('sf_promo_seen', '1');
    }, 9000);

    return () => clearTimeout(timer);
  }, [session, location.pathname]);

  // Show validation errors in toast if any
  useEffect(() => {
    if (content && !validation.isValid) {
      validation.errors.forEach(error => {
        toast({
          title: "Content Validation Error",
          description: `${error.field}: ${error.message}`,
          variant: "destructive",
        });
      });
    }
  }, [content, toast]);

  return (
    <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50 border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="text-lg sm:text-xl font-bold text-primary truncate max-w-[55vw] sm:max-w-none">
            {!hideLogoRoutes.includes(path) && (
              <span className="inline-flex items-start gap-0.5">
                {displayBrandName}
                <span className="text-[0.6em] text-primary/60 mt-0.5">™</span>
              </span>
            )}
          </div>
          
          <Navigation isAuthenticated={!!session} />
          
          <div className="flex items-center space-x-4">
            <AuthButtons session={session} />
            <CartButton />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;