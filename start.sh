#!/usr/bin/env bash
# Start the three wiki-CUSAT services together:
#   * chatbot / auth API  -> http://127.0.0.1:8000
#   * forum API           -> http://127.0.0.1:8002
#   * map frontend (Vite) -> http://127.0.0.1:5173
#
# Usage: ./start.sh
# Set PYTHON to use a specific interpreter; it defaults to the backend venv.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CHATBOT_DIR="$ROOT/Wiki-Cusat/chatbot/backend"
FORUM_DIR="$ROOT/private_room/forum/backend"
FRONTEND_DIR="$ROOT/map"

PYTHON="${PYTHON:-$CHATBOT_DIR/venv/bin/python}"
if [ ! -x "$PYTHON" ]; then
    PYTHON="$(command -v python3)"
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "Installing frontend dependencies..."
    (cd "$FRONTEND_DIR" && npm install)
fi

# Seed the vector store on first run so /chat is grounded out of the box.
"$PYTHON" "$CHATBOT_DIR/indexer.py" --if-empty

pids=()
cleanup() {
    echo
    echo "Shutting down..."
    for pid in "${pids[@]}"; do
        kill "$pid" 2>/dev/null || true
    done
    wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

(cd "$CHATBOT_DIR" && exec "$PYTHON" -m uvicorn main:app --host 127.0.0.1 --port 8000) &
pids+=($!)

(cd "$FORUM_DIR" && exec "$PYTHON" -m uvicorn main:app --host 127.0.0.1 --port 8002) &
pids+=($!)

(cd "$FRONTEND_DIR" && exec npm run dev) &
pids+=($!)

echo
echo "Chatbot API : http://127.0.0.1:8000"
echo "Forum API   : http://127.0.0.1:8002"
echo "Frontend    : http://127.0.0.1:5173"
echo "Press Ctrl+C to stop all three."

wait
