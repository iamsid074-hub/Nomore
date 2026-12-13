import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-blue disabled:pointer-events-none disabled:opacity-50 active:scale-[0.95] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-accent-blue text-white hover:bg-accent-blue-hover shadow-xs",
        secondary:
          "bg-[#F2F2F7] text-text-primary hover:bg-[#E5E5EA]",
        ghost:
          "bg-transparent text-text-secondary hover:bg-[#F2F2F7] hover:text-text-primary",
        danger:
          "bg-[#FF3B30]/12 text-[#FF3B30] hover:bg-[#FF3B30]/18",
        subtle:
          "bg-accent-blue/10 text-accent-blue hover:bg-accent-blue/15",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-10 px-4.5 text-sm",
        lg: "h-11 px-6 text-sm font-semibold",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
