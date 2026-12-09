import { useState, useEffect, useCallback, useRef } from 'react';
import { api, resolveMediaUrl } from './forumApi';
import type { ForumMessage } from './forumApi';

export const useForum = (roomId: string) => {
    const [messages, setMessages] = useState<ForumMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const socketRef = useRef<WebSocket | null>(null);
    const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const organizeThreads = useCallback((allMessages: ForumMessage[]) => {
        const messageMap: Record<string, ForumMessage> = {};
        const roots: ForumMessage[] = [];

        allMessages.forEach(msg => {
            messageMap[String(msg.id)] = {
                ...msg,
                media_url: resolveMediaUrl(msg.media_url),
                replies: []
            };
        });

        allMessages.forEach(msg => {
            if (msg.parent_id && messageMap[String(msg.parent_id)]) {
                messageMap[String(msg.parent_id)].replies!.push(messageMap[String(msg.id)]);
            } else if (!msg.parent_id) {
                roots.push(messageMap[String(msg.id)]);
            }
        });

        return roots.sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }, []);

    const fetchMessages = useCallback(async () => {
        try {
            const data = await api.getMessages(roomId);
            setMessages(organizeThreads(data || []));
            setError(null);
        } catch (err) {
            console.error('Forum Fetch Error:', err);
            setError('Unable to reach the forum service. Is it running on port 8002?');
        } finally {
            setLoading(false);
        }
    }, [roomId, organizeThreads]);

    useEffect(() => {
        fetchMessages();

        let disposed = false;

        const connectWS = () => {
            if (disposed) return;
            try {
                const ws = new WebSocket(api.getWebSocketUrl(roomId));

                ws.onmessage = () => {
                    fetchMessages();
                };

                ws.onclose = () => {
                    if (disposed) return;
                    reconnectTimer.current = setTimeout(connectWS, 3000);
                };

                ws.onerror = () => {
                    ws.close();
                };

                socketRef.current = ws;
            } catch (e) {
                console.error('WebSocket Error:', e);
            }
        };

        connectWS();

        return () => {
            disposed = true;
            if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
            socketRef.current?.close();
        };
    }, [roomId, fetchMessages]);

    const postMessage = async (
        content: string,
        parentId: string | number | null = null,
        file: File | null = null,
        isAnonymous = false
    ) => {
        let mediaUrl: string | null = null;
        if (file) {
            const uploadRes = await api.uploadImage(file);
            mediaUrl = resolveMediaUrl(uploadRes.url);
        }

        const userName = localStorage.getItem('wiki_user_name') || 'Campus User';
        const userId = localStorage.getItem('wiki_user_id') || undefined;

        await api.createMessage({
            room_id: roomId,
            parent_id: parentId,
            content,
            sender_name: isAnonymous ? 'Anonymous' : userName,
            sender_id: isAnonymous ? null : userId,
            is_anonymous: isAnonymous,
            media_url: mediaUrl,
            media_type: mediaUrl ? 'image' : null
        });

        await fetchMessages();
        return true;
    };

    const editMessage = async (messageId: string | number, content: string, isAnonymous?: boolean) => {
        await api.updateMessage(messageId, {
            content,
            ...(typeof isAnonymous === 'boolean' ? { is_anonymous: isAnonymous } : {})
        });
        await fetchMessages();
    };

    const vote = async (messageId: string | number, type: string) => {
        try {
            const userName = localStorage.getItem('wiki_user_name') || 'Campus User';
            await api.voteMessage(messageId, userName, type);
        } catch (err) {
            console.error('Vote Error:', err);
        }
    };

    return {
        messages,
        loading,
        error,
        refresh: fetchMessages,
        postMessage,
        editMessage,
        vote
    };
};
