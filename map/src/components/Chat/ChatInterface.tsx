import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Loader2 } from 'lucide-react';
import './ChatInterface.css';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

// Defaults to the Vite dev proxy (/api/chat -> http://127.0.0.1:8000/chat).
// Set VITE_CHAT_API_URL to an absolute origin to bypass the proxy.
const CHAT_ENDPOINT = import.meta.env.VITE_CHAT_API_URL
    ? `${String(import.meta.env.VITE_CHAT_API_URL).replace(/\/$/, '')}/chat`
    : '/api/chat';

export const ChatInterface: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            sender: 'bot',
            text: "Hello! 👋 I'm your CUSAT campus assistant. I can help you find departments, projects, and university information. What's on your mind?"
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSend = async (text: string) => {
        if (!text.trim()) return;
        
        const userMsg: Message = { id: Date.now().toString(), sender: 'user', text };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await fetch(CHAT_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text }),
            });
            
            if (!response.ok) throw new Error('Network response was not ok');
            
            const data = await response.json();
            const botMsg: Message = { id: (Date.now() + 1).toString(), sender: 'bot', text: data.reply };
            setMessages(prev => [...prev, botMsg]);
        } catch (error) {
            console.error("Error communicating with AI:", error);
            setMessages(prev => [...prev, { 
                id: (Date.now() + 1).toString(), 
                sender: 'bot', 
                text: "Sorry, I am having trouble connecting to my brain right now. Make sure the backend server is running." 
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const formatText = (text: string) => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i}>{part.slice(2, -2)}</strong>;
            }
            return <span key={i}>{part}</span>;
        });
    };

    return (
        <div className="chat-interface-wrapper">
            <div className="chat-body">
                {messages.map((msg) => (
                    <div key={msg.id} className={`message-row ${msg.sender === 'user' ? 'user-row' : 'bot-row'}`}>
                        <div className={`avatar ${msg.sender}`}>
                            {msg.sender === 'bot' ? <Bot size={18} /> : <User size={18} />}
                        </div>
                        <div className={`message-bubble ${msg.sender}`}>
                            {formatText(msg.text)}
                        </div>
                    </div>
                ))}
                
                {isLoading && (
                    <div className="message-row bot-row">
                        <div className="avatar bot">
                            <Bot size={18} />
                        </div>
                        <div className="message-bubble bot loading">
                            <Loader2 size={16} className="spinner" /> Thinking...
                        </div>
                    </div>
                )}

                {messages.length === 1 && (
                    <div className="suggestions-container">
                        <button className="suggestion-btn" onClick={() => handleSend("Where is the School of Engineering (SOE)?")}>
                            Find School of Engineering
                        </button>
                        <button className="suggestion-btn" onClick={() => handleSend("Tell me about the 5 projects I can find here")}>
                            Latest Student Projects
                        </button>
                        <button className="suggestion-btn" onClick={() => handleSend("What events are happening in SOE?")}>
                            Clubs and Events in SOE
                        </button>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-wrapper">
                <div className="input-container">
                    <input 
                        type="text" 
                        placeholder="Ask about departments or projects..." 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
                        disabled={isLoading}
                    />
                    <button 
                        onClick={() => handleSend(input)}
                        disabled={!input.trim() || isLoading}
                        className="send-btn"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
};
