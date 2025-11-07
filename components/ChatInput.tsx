import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, ImageIcon, CloseIcon } from './Icons';

interface ChatInputProps {
  onSendMessage: (message: string, image?: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);
  
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit for inline data
        alert("Image size should be less than 4MB.");
        return;
      }
      const base64 = await fileToBase64(file);
      setImageBase64(base64);
    }
    if (fileInputRef.current) fileInputRef.current.value = ""; // Allow re-selecting the same file
  };
  
  const removeImage = () => {
    setImageBase64(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || imageBase64) && !isLoading) {
      onSendMessage(input.trim(), imageBase64 ?? undefined);
      setInput('');
      setImageBase64(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <div className='p-4 bg-slate-800/50 border-t border-slate-700'>
      {imageBase64 && (
        <div className="mb-3 relative w-24 h-24 p-1 border border-slate-600 rounded-lg bg-slate-900">
          <img src={imageBase64} alt="Preview" className="w-full h-full object-contain rounded-md" />
          <button
            onClick={removeImage}
            className="absolute -top-2 -right-2 bg-slate-600 rounded-full p-1 text-white hover:bg-red-500 transition-colors"
            aria-label="Remove image"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-start">
        <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/png, image/jpeg, image/webp"
            className="hidden"
        />
        <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="mr-3 p-3 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700 focus:outline-none disabled:opacity-50 transition-colors shrink-0"
            aria-label="Attach image"
        >
            <ImageIcon className="w-6 h-6" />
        </button>
        <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message, or ask to generate an image..."
            rows={1}
            disabled={isLoading}
            className="flex-1 p-3 bg-slate-700 text-white rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 transition-all duration-200"
            style={{ maxHeight: '150px' }}
        />
        <button
            type="submit"
            disabled={isLoading || (!input.trim() && !imageBase64)}
            className="ml-4 p-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-lg hover:from-emerald-600 hover:to-green-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 shrink-0"
        >
            <SendIcon className="w-6 h-6" />
        </button>
      </form>
    </div>
  );
};