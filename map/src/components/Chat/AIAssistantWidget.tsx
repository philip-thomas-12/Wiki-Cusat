import React, { useState } from 'react';
import { Bot, X } from 'lucide-react';
import { ChatInterface } from './ChatInterface';
import './AIAssistantWidget.css';

export const AIAssistantWidget: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="ai-widget-container">
            {!isOpen && (
                <button
                    className="ai-widget-toggle"
                    onClick={() => setIsOpen(true)}
                >
                    <Bot size={28} />
                    <span className="tooltip">Ask CUSAT AI</span>
                </button>
            )}

            {isOpen && (
                <div className="ai-widget-panel glass-panel">
                    <div className="ai-widget-header">
                        <div className="ai-title">
                            <div className="ai-icon-bg"><Bot size={18} /></div>
                            <span>Wiki CUSAT AI</span>
                        </div>
                        <button className="btn btn-ghost icon-btn chat-close-btn" onClick={() => setIsOpen(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <ChatInterface />
                </div>
            )}
        </div>
    );
};
