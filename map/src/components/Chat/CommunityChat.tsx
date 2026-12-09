import React, { useState } from 'react';
import { Send, Hash, EyeOff, Loader2, MessageSquare } from 'lucide-react';
import { useForum } from '../../lib/useForum';
import './CommunityChat.css';

interface CommunityChatProps {
    roomId: string;
    roomName?: string;
}

/**
 * Room-scoped discussion board. Every institution gets its own forum room
 * (room_id === institution.id), served by the FastAPI forum backend.
 */
export const CommunityChat: React.FC<CommunityChatProps> = ({ roomId, roomName }) => {
    const { messages, loading, error, postMessage } = useForum(roomId);
    const [text, setText] = useState('');
    const [anonymous, setAnonymous] = useState(false);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);

    const flatMessages = messages.flatMap((message: any) => [message, ...(message.replies || [])]);
    const participants = new Set(
        flatMessages
            .filter((message: any) => !message.is_anonymous && message.sender_name)
            .map((message: any) => message.sender_name)
    ).size;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!text.trim() || sending) return;
        setSending(true);
        setSendError(null);
        try {
            await postMessage(text.trim(), null, null, anonymous);
            setText('');
        } catch (err) {
            console.error('Community chat post failed:', err);
            setSendError('Could not post your message. Check that the forum API is running on port 8002.');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="chat-container glass-panel community-chat">
            <div className="chat-header community-chat-header">
                <div className="chat-title">
                    <Hash size={18} className="text-primary" />
                    <span>{roomName || roomId}</span>
                </div>
                <div className="chat-participants">
                    {flatMessages.length} message{flatMessages.length === 1 ? '' : 's'} · {participants} participant{participants === 1 ? '' : 's'}
                </div>
            </div>

            <div className="chat-messages">
                {loading && flatMessages.length === 0 && (
                    <div className="community-chat-state">
                        <Loader2 size={22} className="spinner" />
                        <span>Loading discussion…</span>
                    </div>
                )}

                {error && (
                    <div className="community-chat-state community-chat-error">
                        <span>{error}</span>
                    </div>
                )}

                {!loading && !error && flatMessages.length === 0 && (
                    <div className="community-chat-state">
                        <MessageSquare size={28} />
                        <span>No messages yet in this room. Start the discussion.</span>
                    </div>
                )}

                {flatMessages.map((message: any) => {
                    const author = message.is_anonymous ? 'Anonymous' : (message.sender_name || 'Campus User');
                    const initial = author.trim().charAt(0).toUpperCase() || '?';
                    return (
                        <div className="message received" key={message.id}>
                            <div className="msg-avatar">{initial}</div>
                            <div className="msg-content">
                                <div className="msg-author">
                                    {author}
                                    {message.is_anonymous && <EyeOff size={12} style={{ marginLeft: '0.35rem', verticalAlign: 'middle' }} />}
                                </div>
                                <div className="msg-bubble">{message.content}</div>
                                {message.media_url && (
                                    <img src={message.media_url} alt="Shared attachment" className="community-chat-media" />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {sendError && <div className="community-chat-inline-error">{sendError}</div>}

            <form className="chat-input-area community-chat-input" onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Ask a question about this place…"
                    className="chat-input"
                    aria-label="Message"
                />
                <label className="chat-anon-toggle" title="Hide your name on this post">
                    <input
                        type="checkbox"
                        checked={anonymous}
                        onChange={(event) => setAnonymous(event.target.checked)}
                    />
                    <EyeOff size={14} />
                    Anonymous
                </label>
                <button
                    type="submit"
                    className="btn btn-primary send-btn"
                    disabled={sending || !text.trim()}
                    aria-label="Send message"
                >
                    {sending ? <Loader2 size={18} className="spinner" /> : <Send size={18} />}
                </button>
            </form>
        </div>
    );
};
