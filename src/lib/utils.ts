import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function stripMarkdown(text: string): string {
    if (!text) return "";
    return text
        .replace(/#{1,6}\s?/g, '') // Remove headers
        .replace(/\*\*/g, '')      // Remove bold
        .replace(/\*/g, '')        // Remove italic
        .replace(/`/g, '')         // Remove code checks
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1') // Remove images
        .replace(/>\s?/g, '');     // Remove blockquotes
}
