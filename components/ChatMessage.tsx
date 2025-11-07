import React from 'react';
import { Role, type ChatMessage } from '../types';
import { UserIcon } from './Icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';

interface ChatMessageProps {
  message: ChatMessage;
}

const TypingIndicator: React.FC = () => (
  <div className="flex items-center space-x-1">
    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
  </div>
);

const ImageGenerationIndicator: React.FC<{text?: string}> = ({ text = "Generating image..." }) => (
    <div className="flex items-center space-x-2 text-slate-300">
       <svg className="animate-spin h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
       </svg>
      <span>{text}</span>
    </div>
);
  
export const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === Role.USER;

  const containerClasses = `flex items-start gap-3 md:gap-4 my-4 fade-in ${
    isUser ? 'justify-end' : ''
  }`;

  const avatar = isUser ? (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shrink-0">
      <UserIcon className="w-5 h-5" />
    </div>
  ) : (
    <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-lg">
      <img src="https://i.ibb.co/bFp8q5f/hacker-logo-new.png" alt="Hasham AI Avatar" className="w-full h-full object-cover" />
    </div>
  );

  const bubbleClasses = `p-4 rounded-2xl max-w-xs md:max-w-md lg:max-w-2xl break-words prose prose-invert prose-p:my-0 prose-pre:p-0 prose-pre:bg-transparent shadow-lg ${
    isUser
      ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-br-lg'
      : 'bg-slate-700 text-slate-200 rounded-bl-lg'
  }`;
  
  const renderGroundingSources = () => {
    const sources = message.groundingMetadata?.groundingChunks;
    if (!sources || sources.length === 0) return null;

    const webSources = sources.filter((s: any) => s.web && s.web.uri);
    if(webSources.length === 0) return null;

    return (
        <div className="mt-4 pt-3 border-t border-slate-600/50">
            <h4 className="text-xs font-semibold text-slate-400 mb-2">Sources:</h4>
            <ul className="list-none p-0 m-0 space-y-1">
                {webSources.map((source: any, index: number) => (
                    <li key={index} className="flex items-center">
                        <a 
                            href={source.web.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 text-sm truncate"
                        >
                            {source.web.title || source.web.uri}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
  }

  const renderContent = () => {
    if (message.text === '...') return <TypingIndicator />;
    if (message.text === 'Generating image...') return <ImageGenerationIndicator />;
    if (message.text === 'Editing image...') return <ImageGenerationIndicator text="Editing image..." />;


    const hasText = message.text && message.text.trim().length > 0;

    return (
        <>
            {message.image && (
                <div className="mb-2 rounded-lg overflow-hidden bg-slate-800/50">
                    <img src={message.image} alt="Chat content" className="w-full h-auto max-h-80 object-contain"/>
                </div>
            )}
            {hasText && (
                isUser ? (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                ) : (
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                        code({ node, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            return match ? (
                            <CodeBlock language={match[1]}>
                                {String(children).replace(/\n$/, '')}
                            </CodeBlock>
                            ) : (
                            <code className="bg-slate-800 text-emerald-400 font-mono text-sm rounded-md px-1.5 py-0.5" {...props}>
                                {children}
                            </code>
                            );
                        },
                        }}
                    >
                        {message.text}
                    </ReactMarkdown>
                )
            )}
            {!isUser && renderGroundingSources()}
      </>
    )
  }

  return (
    <div className={containerClasses}>
      {!isUser && avatar}
      <div className={bubbleClasses}>
        {renderContent()}
      </div>
      {isUser && avatar}
    </div>
  );
};