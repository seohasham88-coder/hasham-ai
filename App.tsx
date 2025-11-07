import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Chat, Modality, FunctionDeclaration, Type } from '@google/genai';
import { Role, type ChatMessage, type Conversation } from './types';
import { ChatMessageComponent } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { HistorySidebar } from './components/HistorySidebar';
import { HistoryIcon, PlusIcon } from './components/Icons';

const generateImageFunctionDeclaration: FunctionDeclaration = {
  name: 'generateImage',
  parameters: {
    type: Type.OBJECT,
    description: 'Generates an image based on a user\'s descriptive prompt. Use this tool when the user asks to see, create, draw, or generate a picture, photo, or drawing of something.',
    properties: {
      prompt: {
        type: Type.STRING,
        description: 'A detailed, English description of the image to be generated.',
      },
    },
    required: ['prompt'],
  },
};

const editImageFunctionDeclaration: FunctionDeclaration = {
    name: 'editImage',
    parameters: {
      type: Type.OBJECT,
      description: 'Edits an existing image based on a user\'s instructions. Use this tool when the user provides an image and asks to modify it, such as "add a hat", "change the background", or "apply a retro filter".',
      properties: {
        prompt: {
          type: Type.STRING,
          description: 'A detailed, English description of the edits to be applied to the image.',
        },
      },
      required: ['prompt'],
    },
  };
  

const App: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const currentConversation = conversations.find(c => c.id === currentChatId);

  // --- Effects ---

  // Initialize and load from localStorage
  useEffect(() => {
    try {
      const storedConversations = localStorage.getItem('chatHistory');
      
      if (storedConversations) {
        const parsedConvos = JSON.parse(storedConversations);
        setConversations(parsedConvos);
        
        const storedChatId = localStorage.getItem('currentChatId');
        const chatId = storedChatId ? JSON.parse(storedChatId) : null;
        
        if (chatId && parsedConvos.some((c: Conversation) => c.id === chatId)) {
          setCurrentChatId(chatId);
        } else if (parsedConvos.length > 0) {
          setCurrentChatId(parsedConvos[0].id);
        } else {
          handleNewChat();
        }
      } else {
        handleNewChat();
      }
    } catch (e) {
      console.error("Failed to load from localStorage", e);
      handleNewChat();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem('chatHistory', JSON.stringify(conversations));
    }
    if (currentChatId) {
        localStorage.setItem('currentChatId', JSON.stringify(currentChatId));
    }
  }, [conversations, currentChatId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [currentConversation?.messages]);

  // Initialize GenAI Chat instance when conversation changes
  useEffect(() => {
    if (!currentConversation) return;

    try {
      if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const history = currentConversation.messages
          .filter(m => m.text !== '...' && m.text !== 'Generating image...' && m.text !== 'Editing image...')
          .map(m => {
            const parts = [];
            if (m.text) {
                parts.push({ text: m.text });
            }
            // Only user-uploaded images are part of the history context
            if (m.image && m.role === Role.USER) {
                parts.unshift({ // Add image first
                    inlineData: {
                        mimeType: m.image.match(/:(.*?);/)?.[1] || 'image/jpeg',
                        data: m.image.split(',')[1]
                    }
                });
            }
            return { role: m.role, parts };
          });
          
      if(history.length > 0 && history[0].role === Role.MODEL) {
          history.shift();
      }

      const newChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        history: history,
        config: {
          systemInstruction: 'You are a friendly and helpful assistant named Hasham AI. Format your responses using markdown where appropriate. You have tools to generate or edit images, and you can search the web for up-to-date information.',
          tools: [
            { functionDeclarations: [generateImageFunctionDeclaration, editImageFunctionDeclaration] },
            { googleSearch: {} }
          ],
        },
      });
      setChat(newChat);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setError(`Initialization failed: ${errorMessage}`);
        console.error(e);
    }
  }, [currentChatId, conversations, currentConversation]);


  // --- Handlers ---

  const handleNewChat = () => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [{
        role: Role.MODEL,
        text: "Hello! I'm Hasham AI. You can ask me questions, or even ask me to generate an image for you!",
      }],
    };
    setConversations(prev => [newConversation, ...prev]);
    setCurrentChatId(newConversation.id);
    setIsHistoryOpen(false);
    setError(null);
  };

  const handleSelectChat = (id: string) => {
    if (currentChatId === id) return;
    setCurrentChatId(id);
    setIsHistoryOpen(false);
    setError(null);
  };
  
  const handleDeleteChat = (idToDelete: string) => {
    const remainingConversations = conversations.filter(c => c.id !== idToDelete);
    setConversations(remainingConversations);
    
    if (currentChatId === idToDelete) {
        if (remainingConversations.length > 0) {
            setCurrentChatId(remainingConversations.sort((a,b) => b.id.localeCompare(a.id))[0].id);
        } else {
            handleNewChat();
        }
    }
  };

  const updateConversation = (id: string, updateFn: (conv: Conversation) => Conversation) => {
      setConversations(prev =>
          prev.map(c => c.id === id ? updateFn(c) : c)
      );
  };
  
  const handleSendMessage = async (userInput: string, userImage?: string) => {
    if ((!userInput && !userImage) || !currentChatId) return;
    
    const activeChatId = currentChatId;
    
    const userMessage: ChatMessage = { role: Role.USER, text: userInput, image: userImage };
    updateConversation(activeChatId, (conv) => {
      const newTitle = conv.title === 'New Chat' && userInput ? userInput.substring(0, 40) + (userInput.length > 40 ? '...' : '') : conv.title;
      return {
        ...conv,
        title: newTitle,
        messages: [...conv.messages, userMessage],
      };
    });

    setIsLoading(true);
    setError(null);

    if (!chat) {
      setError("Chat is not initialized. Please check your API key.");
      setIsLoading(false);
      return;
    }
    updateConversation(activeChatId, conv => ({
        ...conv,
        messages: [...conv.messages, { role: Role.MODEL, text: '...' }]
    }));
      
    try {
      const parts: ({ text: string } | { inlineData: { mimeType: string; data: string; } })[] = [];
      if(userImage){
          parts.push({
              inlineData: {
                  mimeType: userImage.match(/:(.*?);/)?.[1] || 'image/jpeg',
                  data: userImage.split(',')[1],
              }
          });
      }
      if(userInput){
          parts.push({ text: userInput });
      }
      
      const stream = await chat.sendMessageStream({ message: parts });
      let fullResponse = '';
      let groundingMetadata = null;


      for await (const chunk of stream) {
        // Check for grounding metadata
        if (chunk.candidates?.[0]?.groundingMetadata) {
            groundingMetadata = chunk.candidates[0].groundingMetadata;
        }
        
        // Check for function call first
        if (chunk.functionCalls && chunk.functionCalls.length > 0) {
            const toolCall = chunk.functionCalls[0];
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            if (toolCall.name === 'generateImage' && toolCall.args.prompt) {
                updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: 'Generating image...' }) }));
                const prompt = toolCall.args.prompt as string;
                try {
                    const imageResponse = await ai.models.generateContent({ model: 'gemini-2.5-flash-image', contents: { parts: [{ text: prompt }] }, config: { responseModalities: [Modality.IMAGE] } });
                    const imagePart = imageResponse.candidates?.[0]?.content?.parts.find(p => p.inlineData);
                    if (!imagePart?.inlineData) throw new Error("The model did not return an image.");
                    
                    const modelMessage: ChatMessage = { role: Role.MODEL, text: imageResponse.text || `Here is the image for "${prompt}".`, image: `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}` };
                    updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat(modelMessage) }));
                } catch(e) {
                    const errorMessage = e instanceof Error ? e.message : 'Unknown error.';
                    setError(`Image generation error: ${errorMessage}`);
                    updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: `Sorry, I couldn't generate the image: ${errorMessage}` }) }));
                }
                setIsLoading(false);
                return; // End the handler
            }

            if (toolCall.name === 'editImage' && toolCall.args.prompt) {
                if (!userImage) {
                    updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: "Sorry, you need to provide an image for me to edit." }) }));
                    setIsLoading(false);
                    return;
                }
                updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: 'Editing image...' }) }));
                const prompt = toolCall.args.prompt as string;
                try {
                    const imageEditResponse = await ai.models.generateContent({
                        model: 'gemini-2.5-flash-image',
                        contents: { parts: [ { inlineData: { mimeType: userImage.match(/:(.*?);/)?.[1] || 'image/jpeg', data: userImage.split(',')[1] } }, { text: prompt } ] },
                        config: { responseModalities: [Modality.IMAGE] },
                    });

                    const imagePart = imageEditResponse.candidates?.[0]?.content?.parts.find(p => p.inlineData);
                    if (!imagePart?.inlineData) throw new Error("The model did not return an edited image.");

                    const modelMessage: ChatMessage = { role: Role.MODEL, text: imageEditResponse.text || `Here is the edited image.`, image: `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}` };
                    updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat(modelMessage) }));
                } catch(e) {
                    const errorMessage = e instanceof Error ? e.message : 'Unknown error.';
                    setError(`Image editing error: ${errorMessage}`);
                    updateConversation(activeChatId, conv => ({ ...conv, messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: `Sorry, I couldn't edit the image: ${errorMessage}` }) }));
                }
                setIsLoading(false);
                return; // End the handler
            }
        }
          
        // If no function call, handle text
        if(chunk.text) {
          fullResponse += chunk.text;
          updateConversation(activeChatId, (conv) => ({
              ...conv,
              messages: conv.messages.map((m, index) =>
                  index === conv.messages.length - 1
                      ? { ...m, role: Role.MODEL, text: fullResponse, groundingMetadata }
                      : m
              ),
          }));
        }
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Error: ${errorMessage}`);
      updateConversation(activeChatId, (conv) => ({
          ...conv,
          messages: conv.messages.slice(0, -1).concat({ role: Role.MODEL, text: `Sorry, I encountered an error: ${errorMessage}` }),
      }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-900 text-slate-200 font-sans">
        <HistorySidebar
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            conversations={conversations}
            currentChatId={currentChatId}
            onSelectChat={handleSelectChat}
            onNewChat={handleNewChat}
            onDeleteChat={handleDeleteChat}
        />
        <div className="flex flex-col flex-1 min-w-0">
            <header className="p-4 bg-slate-800/60 backdrop-blur-sm border-b border-slate-700 shadow-md shrink-0">
                <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button 
                            onClick={() => setIsHistoryOpen(true)}
                            className="p-2 rounded-md hover:bg-slate-700 transition-colors md:hidden"
                            aria-label="Open history sidebar"
                        >
                            <HistoryIcon className="w-6 h-6" />
                        </button>
                        <div className="flex items-center min-w-0">
                            <img src="https://i.ibb.co/bFp8q5f/hacker-logo-new.png" alt="Hasham AI Logo" className="w-8 h-8 rounded-md mr-3 shrink-0"/>
                            <h1 className="text-xl md:text-2xl font-bold text-slate-200 truncate">
                                {currentConversation?.title || 'Hasham AI'}
                            </h1>
                        </div>
                    </div>
                    <button
                        onClick={handleNewChat}
                        className="flex items-center gap-2 p-2 px-3 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors shrink-0"
                        aria-label="Start new chat"
                    >
                        <PlusIcon className="w-5 h-5" />
                        <span className="hidden md:inline">New Chat</span>
                    </button>
                </div>
            </header>
            
            <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6">
                <div className="max-w-4xl mx-auto">
                {currentConversation?.messages.map((msg, index) => (
                    <ChatMessageComponent key={`${currentChatId}-${index}`} message={msg} />
                ))}
                {error && (
                    <div className="my-4 p-3 bg-red-500/20 text-red-300 border border-red-500/30 rounded-lg">
                    <p><strong>Error:</strong> {error}</p>
                    </div>
                )}
                </div>
            </main>
            
            <footer className="bg-slate-900 shrink-0">
                <div className="max-w-4xl mx-auto">
                <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
                </div>
            </footer>
        </div>
    </div>
  );
};

export default App;