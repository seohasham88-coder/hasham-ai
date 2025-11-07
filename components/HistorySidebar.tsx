import React, { useState } from 'react';
import { type Conversation } from '../types';
import { PlusIcon, TrashIcon, CloseIcon, HistoryIcon } from './Icons';

interface HistorySidebarProps {
  conversations: Conversation[];
  currentChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  conversations,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  isOpen,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.messages.some((msg) =>
        msg.text.toLowerCase().includes(searchTerm.toLowerCase())
      )
  ).sort((a, b) => b.id.localeCompare(a.id)); // Show newest first

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-30 transition-opacity md:hidden ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      ></div>
      <aside
        className={`fixed top-0 left-0 h-full bg-slate-800 text-white w-72 md:w-80 flex flex-col z-40 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 md:shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Chat history"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <HistoryIcon className="w-6 h-6 text-slate-400" />
            <h2 className="text-lg font-semibold">Chat History</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:bg-slate-700 hover:text-white md:hidden"
            aria-label="Close history sidebar"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 shrink-0">
          <button
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-lg hover:from-emerald-600 hover:to-green-700 transition-all duration-200 transform hover:scale-105"
          >
            <PlusIcon className="w-5 h-5" />
            New Chat
          </button>
        </div>

        <div className="p-4 shrink-0 border-b border-slate-700">
            <input
                type="search"
                placeholder="Search history..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-2 bg-slate-700 text-white rounded-md border border-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                aria-label="Search chat history"
            />
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredConversations.length > 0 ? (
            filteredConversations.map((conv) => (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                  conv.id === currentChatId
                    ? 'bg-emerald-500/20'
                    : 'hover:bg-slate-700'
                }`}
                onClick={() => onSelectChat(conv.id)}
                onKeyDown={(e) => e.key === 'Enter' && onSelectChat(conv.id)}
              >
                <p className="truncate text-sm font-medium">{conv.title}</p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(conv.id);
                  }}
                  className="p-1 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400 transition-opacity focus:opacity-100"
                  aria-label={`Delete chat: ${conv.title}`}
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-center text-slate-400 text-sm">No chats found.</p>
          )}
        </nav>
      </aside>
    </>
  );
};