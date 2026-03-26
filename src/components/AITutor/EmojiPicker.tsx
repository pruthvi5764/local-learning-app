import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smile, Heart, Coffee, Star, Ghost, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmojiPickerProps {
    onSelect: (emoji: string) => void;
    onClose: () => void;
}

const EMOJI_CATEGORIES = [
    {
        id: 'faces',
        icon: <Smile className="w-4 h-4" />,
        emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕"]
    },
    {
        id: 'hearts',
        icon: <Heart className="w-4 h-4" />,
        emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟"]
    },
    {
        id: 'food',
        icon: <Coffee className="w-4 h-4" />,
        emojis: ["☕", "🍵", "🥤", "🧃", "🍼", "🍺", "🍻", "🥂", "🍷", "🥃", "🍸", "🍹", "🧉", "🍕", "🍔", "🍟", "🌭", "🍿", "🧂", "🥓", "🥚", "🍳", "🧇", "🥞", "🧈", "🍞", "🥐", "🥨", "🥯", "🥖", "🧀", "🥗", "🥪", "🌮", "🌯", "🥙", "🥘", "🍝", "🥣", "🍲", "🍛", "🍣", "🍱", "🥟", "🦪", "🍤", "🍙", "🍚", "🍘", "🍥", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍩", "🍪", "🌰", "🥜", "🍯", "🍏", "🍎", "🍐", "🍊"]
    },
    {
        id: 'activity',
        icon: <Star className="w-4 h-4" />,
        emojis: ["📚", "💻", "🎓", "🖋️", "📝", "🎨", "🎭", "🎬", "🎤", "🎧", "🎸", "🎹", "🎺", "🎻", "🥁", "🎮", "🕹️", "🎰", "🎲", "🧩", "🧸", "♠️", "♥️", "♣️", "♦️", "🃏", "🀄", "🎴", "🎭", "🖼️", "🎨", "🧵", "🧶", "⛳", "⛸️", "🎣", "🤿", "🎽", "🎿", "🛷", "🥌", "🎯", "🪀", "🪁", "🎱", "🔮", "🧿"]
    }
];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelect, onClose }) => {
    const [activeTab, setActiveTab] = useState('faces');

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="absolute bottom-full mb-4 right-0 w-72 h-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-[110] backdrop-blur-xl"
        >
            {/* Categories Header */}
            <div className="flex border-b border-slate-800 bg-slate-950/50">
                {EMOJI_CATEGORIES.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setActiveTab(cat.id)}
                        className={cn(
                            "flex-1 py-3 flex justify-center transition-colors",
                            activeTab === cat.id ? "text-indigo-400 bg-indigo-500/10" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        {cat.icon}
                    </button>
                ))}
            </div>

            {/* Emoji Grid */}
            <div className="flex-1 overflow-y-auto p-3 no-scrollbar">
                <div className="grid grid-cols-6 gap-2">
                    {EMOJI_CATEGORIES.find(cat => cat.id === activeTab)?.emojis.map(emoji => (
                        <button
                            key={emoji}
                            onClick={() => onSelect(emoji)}
                            className="text-2xl hover:scale-125 transition-transform flex items-center justify-center h-10 w-10 hover:bg-white/5 rounded-lg"
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </div>

            {/* Footer / Close Area */}
            <div className="p-2 border-t border-slate-800 bg-slate-950/30 text-center">
                <button
                    onClick={onClose}
                    className="text-[10px] uppercase font-bold tracking-widest text-slate-500 hover:text-slate-300 transition-colors"
                >
                    Tap emoji to insert
                </button>
            </div>
        </motion.div>
    );
};
