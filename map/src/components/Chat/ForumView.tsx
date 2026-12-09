import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
    MessageSquare,
    Send,
    Image as ImageIcon,
    X,
    ThumbsUp,
    ThumbsDown,
    User,
    Clock,
    Flame
} from 'lucide-react';
import { useForum } from '../../lib/useForum';

// --- Inline Style Objects ---
const styles = {
    threadRoot: (depth: number): React.CSSProperties => ({
        position: 'relative',
        transition: 'all 0.3s',
        marginLeft: depth > 0 ? '2rem' : 0,
        marginTop: depth > 0 ? '1rem' : '1.5rem',
    }),
    connector: {
        position: 'absolute' as const,
        left: '-1.5rem',
        top: 0,
        bottom: 0,
        width: '1px',
        background: 'linear-gradient(to bottom, rgba(249, 115, 22, 0.3), transparent)',
    },
    card: (depth: number): React.CSSProperties => ({
        position: 'relative',
        padding: '1.25rem',
        borderRadius: '1rem',
        border: '1px solid',
        borderColor: depth === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)',
        background: depth === 0 ? 'rgba(20, 20, 26, 0.6)' : 'rgba(255,255,255,0.02)',
        transition: 'border-color 0.2s',
    }),
    headerRow: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
        marginBottom: '0.75rem',
    },
    userInfo: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        gap: '0.75rem',
    },
    avatar: (isAuthor: boolean): React.CSSProperties => ({
        padding: '6px',
        borderRadius: '8px',
        background: isAuthor ? 'rgba(249, 115, 22, 0.1)' : 'rgba(255,255,255,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    }),
    userName: (isAuthor: boolean): React.CSSProperties => ({
        fontSize: '0.7rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        color: isAuthor ? '#f97316' : '#d1d5db',
    }),
    timeRow: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        gap: '4px',
        fontSize: '10px',
        color: '#6b7280',
        marginTop: '2px',
    },
    content: {
        color: '#e5e7eb',
        fontSize: '0.875rem',
        lineHeight: '1.6',
        whiteSpace: 'pre-wrap' as const,
    },
    mediaWrap: {
        flexShrink: 0,
        width: '100%',
        maxWidth: '12rem',
        overflow: 'hidden',
        borderRadius: '0.75rem',
        border: '1px solid rgba(255,255,255,0.05)',
        marginBottom: '0.75rem',
    },
    mediaImg: {
        width: '100%',
        height: 'auto',
        objectFit: 'cover' as const,
    },
    actionsRow: {
        marginTop: '1rem',
        display: 'flex' as const,
        alignItems: 'center' as const,
        gap: '1.5rem',
    },
    voteGroup: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        background: 'rgba(0,0,0,0.4)',
        borderRadius: '9999px',
        padding: '2px 8px',
        border: '1px solid rgba(255,255,255,0.05)',
    },
    voteBtn: {
        background: 'none',
        border: 'none',
        color: '#9ca3af',
        cursor: 'pointer',
        padding: '4px 6px',
        display: 'flex',
        alignItems: 'center' as const,
        gap: '4px',
        fontSize: '11px',
        fontWeight: 700,
        transition: 'color 0.2s',
    },
    voteDivider: {
        width: '1px',
        height: '12px',
        background: 'rgba(255,255,255,0.1)',
        margin: '0 2px',
    },
    replyBtn: (active: boolean): React.CSSProperties => ({
        background: 'none',
        border: 'none',
        color: active ? '#f97316' : '#6b7280',
        cursor: 'pointer',
        fontSize: '10px',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        transition: 'color 0.2s',
    }),
    replyForm: {
        marginTop: '0.75rem',
    },
    replyTextarea: {
        width: '100%',
        background: 'rgba(0,0,0,0.6)',
        border: '1px solid rgba(249,115,22,0.3)',
        borderRadius: '0.75rem',
        padding: '0.75rem',
        fontSize: '0.75rem',
        color: 'white',
        outline: 'none',
        resize: 'none' as const,
        fontFamily: 'inherit',
    },
    replySubmit: {
        position: 'absolute' as const,
        right: '8px',
        bottom: '8px',
        padding: '6px',
        background: '#ea580c',
        borderRadius: '8px',
        border: 'none',
        color: 'white',
        cursor: 'pointer',
    },
    // Main view
    container: {
        maxWidth: '56rem',
        margin: '0 auto',
        padding: '2rem 1rem',
        color: 'white',
    },
    header: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
        marginBottom: '2rem',
    },
    title: {
        fontSize: '2rem',
        fontWeight: 900,
        fontStyle: 'italic',
        letterSpacing: '-0.05em',
        lineHeight: 1,
        marginBottom: '0.5rem',
        background: 'linear-gradient(135deg, #8b5cf6, #0ea5e9)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
    },
    subtitle: {
        color: '#6b7280',
        fontSize: '0.7rem',
        fontWeight: 700,
        textTransform: 'uppercase' as const,
        letterSpacing: '0.2em',
    },
    badge: {
        display: 'flex' as const,
        alignItems: 'center' as const,
        gap: '6px',
        padding: '6px 12px',
        background: 'rgba(249,115,22,0.1)',
        border: '1px solid rgba(249,115,22,0.2)',
        borderRadius: '9999px',
    },
    badgeDot: {
        width: '6px',
        height: '6px',
        background: '#f97316',
        borderRadius: '50%',
    },
    badgeText: {
        fontSize: '10px',
        fontWeight: 700,
        color: '#f97316',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.15em',
    },
    // Input
    inputWrap: {
        marginBottom: '3rem',
        background: 'linear-gradient(135deg, rgba(30,30,36,1), rgba(0,0,0,1))',
        padding: '2px',
        borderRadius: '1.5rem',
        boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
        border: '1px solid rgba(255,255,255,0.05)',
    },
    inputInner: {
        background: '#0a0a0a',
        borderRadius: 'calc(1.5rem - 2px)',
        padding: '1.5rem',
    },
    textarea: {
        width: '100%',
        background: 'transparent',
        border: 'none',
        fontSize: '1rem',
        color: '#e5e7eb',
        outline: 'none',
        resize: 'none' as const,
        minHeight: '100px',
        fontFamily: 'inherit',
    },
    inputFooter: {
        marginTop: '1.25rem',
        paddingTop: '1.25rem',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        display: 'flex' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
    },
    attachBtn: {
        padding: '10px',
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '1rem',
        border: 'none',
        color: '#9ca3af',
        cursor: 'pointer',
        display: 'flex' as const,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        transition: 'all 0.2s',
    },
    submitBtn: (disabled: boolean): React.CSSProperties => ({
        padding: '0.75rem 2rem',
        background: disabled ? 'rgba(234,88,12,0.3)' : '#ea580c',
        borderRadius: '1rem',
        border: 'none',
        color: 'white',
        fontSize: '0.8rem',
        fontWeight: 900,
        fontStyle: 'italic',
        letterSpacing: '0.08em',
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        boxShadow: disabled ? 'none' : '0 0 20px rgba(234,88,12,0.3)',
        transition: 'all 0.2s',
        opacity: disabled ? 0.3 : 1,
    }),
    previewWrap: {
        position: 'relative' as const,
        display: 'inline-block',
        marginTop: '1rem',
    },
    previewImg: {
        height: '8rem',
        width: '8rem',
        objectFit: 'cover' as const,
        borderRadius: '1rem',
        border: '1px solid rgba(255,255,255,0.1)',
    },
    previewClose: {
        position: 'absolute' as const,
        top: '-8px',
        right: '-8px',
        background: 'white',
        color: 'black',
        borderRadius: '50%',
        border: 'none',
        padding: '2px',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
    },
    emptyState: {
        textAlign: 'center' as const,
        padding: '4rem 0',
        border: '1px dashed rgba(255,255,255,0.05)',
        borderRadius: '2rem',
    },
    loadState: {
        display: 'flex' as const,
        flexDirection: 'column' as const,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        padding: '4rem 0',
    },
    errorState: {
        padding: '2.5rem',
        borderRadius: '1.5rem',
        border: '1px solid rgba(244,63,94,0.2)',
        background: 'rgba(244,63,94,0.05)',
        textAlign: 'center' as const,
    },
};

// Sub-component for an individual message bubble
const MessageBubble = ({ message, onReply, onVote, depth = 0, navigate }: any) => {
    const [isReplying, setIsReplying] = useState(false);
    const [replyContent, setReplyContent] = useState('');
    const currentUser = localStorage.getItem('wiki_user_name') || 'Campus User';
    const isAuthor = message.sender_name === currentUser;

    const handleReplySubmit = async (e: any) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        await onReply(replyContent, message.id);
        setReplyContent('');
        setIsReplying(false);
    };

    return (
        <div style={styles.threadRoot(depth)}>
            {depth > 0 && <div style={styles.connector}></div>}

            <div style={styles.card(depth)}>
                {/* Header */}
                <div style={styles.headerRow}>
                    <div style={styles.userInfo}>
                        <div 
                            style={{...styles.avatar(isAuthor), cursor: message.sender_id ? 'pointer' : 'default'}}
                            onClick={() => message.sender_id && navigate(`/profile/${message.sender_id}`)}
                            title={message.sender_id ? "View Profile" : ""}
                        >
                            <User size={14} color={isAuthor ? '#f97316' : '#9ca3af'} />
                        </div>
                        <div>
                            <span 
                                style={{...styles.userName(isAuthor), cursor: message.sender_id ? 'pointer' : 'default'}}
                                onClick={() => message.sender_id && navigate(`/profile/${message.sender_id}`)}
                                title={message.sender_id ? "View Profile" : ""}
                            >
                                {message.sender_name} {isAuthor && <span style={{ fontSize: '9px', opacity: 0.6, marginLeft: '4px' }}>(You)</span>}
                            </span>
                            <div style={styles.timeRow}>
                                <Clock size={10} />
                                {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Media */}
                {message.media_url && (
                    <div style={styles.mediaWrap}>
                        <img src={message.media_url} alt="Shared media" style={styles.mediaImg} />
                    </div>
                )}

                {/* Content */}
                <p style={styles.content}>{message.content}</p>

                {/* Actions */}
                <div style={styles.actionsRow}>
                    <div style={styles.voteGroup}>
                        <button onClick={() => onVote(message.id, 'like')} style={styles.voteBtn}>
                            <ThumbsUp size={14} color={message.likes > 0 ? '#f97316' : undefined} />
                            <span>{message.likes || 0}</span>
                        </button>
                        <div style={styles.voteDivider}></div>
                        <button onClick={() => onVote(message.id, 'dislike')} style={styles.voteBtn}>
                            <ThumbsDown size={14} color={message.dislikes > 0 ? '#ef4444' : undefined} />
                            <span>{message.dislikes || 0}</span>
                        </button>
                    </div>
                    <button onClick={() => setIsReplying(!isReplying)} style={styles.replyBtn(isReplying)}>
                        <MessageSquare size={14} />
                        {isReplying ? 'Cancel' : 'Reply'}
                    </button>
                </div>

                {/* Reply Form */}
                {isReplying && (
                    <form onSubmit={handleReplySubmit} style={styles.replyForm}>
                        <div style={{ position: 'relative' }}>
                            <textarea
                                autoFocus
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                placeholder="Write your response..."
                                style={styles.replyTextarea}
                                rows={2}
                            />
                            <button type="submit" style={styles.replySubmit}>
                                <Send size={14} />
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Recursive Replies */}
            {message.replies && message.replies.length > 0 && (
                <div>
                    {message.replies.map((reply: any) => (
                        <MessageBubble
                            key={reply.id}
                            message={reply}
                            onReply={onReply}
                            onVote={onVote}
                            depth={depth + 1}
                            navigate={navigate}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export const ForumView = ({ roomId = 'general' }: { roomId?: string }) => {
    const { messages, loading, error, postMessage, vote } = useForum(roomId);
    const [newPost, setNewPost] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [isPosting, setIsPosting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();

    const handleFileChange = (e: any) => {
        const selected = e.target.files[0];
        if (selected) {
            setFile(selected);
            setPreview(URL.createObjectURL(selected));
        }
    };

    const clearFile = () => {
        setFile(null);
        setPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleMainSubmit = async (e: any) => {
        e.preventDefault();
        if (!newPost.trim() && !file) return;
        setIsPosting(true);
        try {
            await postMessage(newPost, null, file);
            setNewPost('');
            clearFile();
        } catch (err) {
            alert('Failed to post. Check connection.');
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <div style={styles.container}>
            {/* Header */}
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>CAMPUS_FORUM</h1>
                    <p style={styles.subtitle}>Live Discussion Feed</p>
                </div>
                <div style={styles.badge}>
                    <div style={styles.badgeDot}></div>
                    <span style={styles.badgeText}>{roomId}</span>
                </div>
            </div>

            {/* Input */}
            <div style={styles.inputWrap}>
                <form onSubmit={handleMainSubmit} style={styles.inputInner}>
                    <textarea
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        placeholder="What's on your mind today?"
                        style={styles.textarea}
                    />

                    {preview && (
                        <div style={styles.previewWrap}>
                            <img src={preview} alt="upload" style={styles.previewImg} />
                            <button type="button" onClick={clearFile} style={styles.previewClose}>
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    <div style={styles.inputFooter}>
                        <div>
                            <input
                                type="file"
                                style={{ display: 'none' }}
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/*"
                            />
                            <button type="button" onClick={() => fileInputRef.current?.click()} style={styles.attachBtn}>
                                <ImageIcon size={20} />
                            </button>
                        </div>
                        <button
                            type="submit"
                            disabled={isPosting || (!newPost.trim() && !file)}
                            style={styles.submitBtn(isPosting || (!newPost.trim() && !file))}
                        >
                            {isPosting ? 'SIGNALING...' : 'SEND SIGNAL'}
                            <Send size={18} />
                        </button>
                    </div>
                </form>
            </div>

            {/* Feed */}
            <div>
                {loading && messages.length === 0 ? (
                    <div style={styles.loadState}>
                        <Flame size={48} color="#1f2937" style={{ marginBottom: '1rem' }} />
                        <p style={{ color: '#4b5563', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                            Searching for frequencies...
                        </p>
                    </div>
                ) : error ? (
                    <div style={styles.errorState}>
                        <p style={{ color: '#f87171', fontWeight: 700, marginBottom: '1rem' }}>{error}</p>
                        <button onClick={() => window.location.reload()} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', textDecoration: 'underline', cursor: 'pointer' }}>
                            Reboot Stream
                        </button>
                    </div>
                ) : messages.length === 0 ? (
                    <div style={styles.emptyState}>
                        <MessageSquare size={48} color="#1f2937" style={{ margin: '0 auto 1.5rem' }} />
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, fontStyle: 'italic', marginBottom: '0.5rem', color: 'white' }}>Silent Frequencies</h3>
                        <p style={{ color: '#4b5563', fontSize: '0.875rem' }}>Be the first to break the silence on this room.</p>
                    </div>
                ) : (
                    messages.map((msg: any) => (
                        <MessageBubble
                            key={msg.id}
                            message={msg}
                            onReply={postMessage}
                            onVote={vote}
                            navigate={navigate}
                        />
                    ))
                )}
            </div>

            <div style={{ height: '3rem' }}></div>
        </div>
    );
};
