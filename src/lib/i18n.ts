import { SupportedLanguage } from "@/types/docs";

export function resolveLanguage(value?: string | null): SupportedLanguage {
    return value === "en" ? "en" : "vi";
}
