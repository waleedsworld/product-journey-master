import { ColorScheme } from "@/types/colors";
import { useEffect } from "react";
import {
  ensureColorContrast,
  getContrastingTextColor,
  isColorTooLight,
} from "@/utils/colorUtils";

interface ColorSchemeProviderProps {
  colorScheme?: ColorScheme;
  children: React.ReactNode;
}

// Safe default colors that ensure visibility
const defaultColors = {
  primary: '#2563eb',    // Blue
  secondary: '#f8fafc',  // Light gray
  accent: '#dbeafe',     // Light blue
  primaryText: '#FFFFFF', // White text for primary
  secondaryText: '#1A1F2C', // Dark text for secondary
  accentText: '#1A1F2C',  // Dark text for accent
};

export const ColorSchemeProvider = ({ colorScheme, children }: ColorSchemeProviderProps) => {
  useEffect(() => {
    const colors = colorScheme || defaultColors;
    
    // Ensure primary color has proper contrast
    const primaryColor = ensureColorContrast(colors.primary, defaultColors.primary);
    const primaryTextColor = colors.primaryText || getContrastingTextColor(primaryColor);
    document.documentElement.style.setProperty('--primary-color', primaryColor);
    document.documentElement.style.setProperty('--primary-foreground', primaryTextColor);

    // Set secondary color with guaranteed contrast
    const secondaryColor = ensureColorContrast(colors.secondary, defaultColors.secondary);
    const secondaryTextColor = colors.secondaryText || getContrastingTextColor(secondaryColor);
    document.documentElement.style.setProperty('--secondary-color', secondaryColor);
    document.documentElement.style.setProperty('--secondary-foreground', secondaryTextColor);

    // Set accent color with guaranteed contrast
    const accentColor = ensureColorContrast(colors.accent, defaultColors.accent);
    const accentTextColor = colors.accentText || getContrastingTextColor(accentColor);
    document.documentElement.style.setProperty('--accent-color', accentColor);
    document.documentElement.style.setProperty('--accent-foreground', accentTextColor);

    // Set background and text colors
    document.documentElement.style.setProperty('--background', secondaryColor);
    document.documentElement.style.setProperty('--foreground', secondaryTextColor);

    // Update card colors
    document.documentElement.style.setProperty('--card', secondaryColor);
    document.documentElement.style.setProperty('--card-foreground', secondaryTextColor);

    // Update popover colors
    document.documentElement.style.setProperty('--popover', secondaryColor);
    document.documentElement.style.setProperty('--popover-foreground', secondaryTextColor);

    // Set muted colors
    const mutedBackground = isColorTooLight(secondaryColor) ? '#f1f5f9' : '#334155';
    document.documentElement.style.setProperty('--muted', mutedBackground);
    document.documentElement.style.setProperty('--muted-foreground', getContrastingTextColor(mutedBackground));

    // Set border color
    document.documentElement.style.setProperty('--border', isColorTooLight(secondaryColor) ? '#e2e8f0' : '#1f2937');

  }, [colorScheme]);

  return <>{children}</>;
};