import type { ComponentProps } from "react";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  dark: "bg-ink text-white hover:bg-black",
  outline: "border border-line bg-white text-ink hover:border-ink",
};
const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-7 text-base" };

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes };

// also used to style <Link> as a button (a <button> inside <a> is invalid HTML)
export const buttonClass = ({ variant = "primary", size = "md" }: Style = {}) =>
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[color,background-color,border-color,transform] active:scale-[0.97] disabled:opacity-50 ${variants[variant]} ${sizes[size]}`;

export function Button({ variant, size, className = "", ...props }: ComponentProps<"button"> & Style) {
  return <button className={`${buttonClass({ variant, size })} ${className}`} {...props} />;
}
