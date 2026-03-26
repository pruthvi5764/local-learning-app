import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface ApiKeyInputProps {
    value: string;
    onChange: (value: string) => void;
    onSave: () => void;
    placeholder: string;
    isVerifying: boolean;
}

export const ApiKeyInput = ({ value, onChange, onSave, placeholder, isVerifying }: ApiKeyInputProps) => {
    return (
        <div className="flex flex-col gap-4">
            <Input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="bg-[#0F1115] border-white/10 text-white"
                type="password"
            />
            <Button onClick={onSave} className="w-full bg-indigo-500 text-white" disabled={!value || isVerifying}>
                {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Key"}
            </Button>
        </div>
    );
};
