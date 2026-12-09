// Forum HTTP/WebSocket client.
// Defaults to the Vite dev proxy, which forwards /api/forum to the forum API on
// port 8002. Set VITE_FORUM_API_URL to an absolute URL to bypass the proxy.
const API_URL: string = import.meta.env.VITE_FORUM_API_URL || '/api/forum';

const isAbsolute = /^https?:\/\//i.test(API_URL);

export interface ForumMessage {
    id: string | number;
    room_id: string;
    parent_id?: string | number | null;
    content: string;
    sender_name: string;
    sender_id?: string | null;
    is_anonymous?: boolean;
    media_url?: string | null;
    media_type?: string | null;
    created_at: string;
    likes?: number;
    dislikes?: number;
    replies?: ForumMessage[];
}

export interface CreateMessagePayload {
    room_id: string;
    parent_id: string | number | null;
    content: string;
    sender_name: string;
    sender_id?: string | null;
    is_anonymous: boolean;
    media_url: string | null;
    media_type: string | null;
}

export interface UpdateMessagePayload {
    content: string;
    is_anonymous?: boolean;
}

export interface UploadResponse {
    url: string;
}

export const resolveMediaUrl = (url?: string | null): string | null => {
    if (!url) return null;
    if (/^https?:\/\//i.test(url)) return url;
    return isAbsolute ? `${API_URL}${url}` : url;
};

export const api = {
    getMessages: async (roomId: string): Promise<ForumMessage[]> => {
        const response = await fetch(`${API_URL}/messages/${encodeURIComponent(roomId)}`);
        if (!response.ok) throw new Error('Failed to fetch messages');
        return response.json();
    },

    createMessage: async (payload: CreateMessagePayload): Promise<ForumMessage> => {
        const response = await fetch(`${API_URL}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Failed to create message');
        return response.json();
    },

    updateMessage: async (id: string | number, payload: UpdateMessagePayload): Promise<ForumMessage> => {
        const response = await fetch(`${API_URL}/messages/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Failed to update message');
        return response.json();
    },

    uploadImage: async (file: File): Promise<UploadResponse> => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
        });
        if (!response.ok) throw new Error('Failed to upload image');
        return response.json();
    },

    voteMessage: async (id: string | number, userName: string, voteType: string): Promise<unknown> => {
        const response = await fetch(`${API_URL}/messages/${id}/vote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_name: userName, vote_type: voteType })
        });
        if (!response.ok) throw new Error('Failed to vote');
        return response.json();
    },

    getWebSocketUrl: (roomId: string): string => {
        if (isAbsolute) {
            return `${API_URL.replace(/^http/i, 'ws')}/ws/${encodeURIComponent(roomId)}`;
        }
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${protocol}//${window.location.host}${API_URL}/ws/${encodeURIComponent(roomId)}`;
    }
};
