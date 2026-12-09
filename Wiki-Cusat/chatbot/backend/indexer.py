"""Build the ChromaDB knowledge base for the CUSAT assistant.

Sources:
  * seed_cusat_knowledge.md - curated campus facts shipped with the repo
  * processed_data/*.json   - chunks produced by extractor.py from PDFs

Usage:
    python indexer.py               # (re)index everything
    python indexer.py --if-empty    # only index when the collection is empty
"""

import argparse
import json
import os
import re

import chromadb
from sentence_transformers import SentenceTransformer

base_dir = os.path.dirname(os.path.abspath(__file__))

# Repo-local cache directory; works on macOS, Linux and Windows.
cache_dir = os.path.join(base_dir, ".cache")
os.makedirs(cache_dir, exist_ok=True)
os.environ.setdefault("SENTENCE_TRANSFORMERS_HOME", os.path.join(cache_dir, "hf_cache"))
os.environ.setdefault("TRANSFORMERS_CACHE", os.path.join(cache_dir, "hf_cache"))
os.environ.setdefault("HF_HOME", os.path.join(cache_dir, "hf_cache"))

SEED_FILE = os.path.join(base_dir, "seed_cusat_knowledge.md")
PROCESSED_DIR = os.path.join(base_dir, "processed_data")
DB_PATH = os.path.join(base_dir, "chroma_db")
COLLECTION_NAME = "cusat_knowledge"
BATCH_SIZE = 32


def chunk_markdown(text: str):
    """Split the seed document on level-2 headings, keeping the heading with each chunk."""
    sections = []
    current_title = None
    current_lines = []

    for line in text.splitlines():
        if line.startswith("## "):
            if current_title and current_lines:
                sections.append((current_title, "\n".join(current_lines).strip()))
            current_title = line[3:].strip()
            current_lines = []
        elif current_title:
            current_lines.append(line)

    if current_title and current_lines:
        sections.append((current_title, "\n".join(current_lines).strip()))

    return [(title, body) for title, body in sections if body]


def collect_documents():
    """Yield (id, text, metadata) tuples from the seed corpus and extracted PDFs."""
    documents = []

    if os.path.exists(SEED_FILE):
        with open(SEED_FILE, "r", encoding="utf-8") as handle:
            seed_text = handle.read()
        for index, (title, body) in enumerate(chunk_markdown(seed_text)):
            documents.append(
                (
                    f"seed_{index:03d}",
                    f"{title}\n\n{body}",
                    {"source": "seed_cusat_knowledge.md", "section": title, "chunk_index": index},
                )
            )
        print(f"Loaded {len(documents)} seed sections from {os.path.basename(SEED_FILE)}.")
    else:
        print(f"Warning: seed corpus not found at {SEED_FILE}")

    if os.path.isdir(PROCESSED_DIR):
        json_files = sorted(f for f in os.listdir(PROCESSED_DIR) if f.endswith(".json"))
        print(f"Found {len(json_files)} extracted PDF chunk file(s).")
        for filename in json_files:
            with open(os.path.join(PROCESSED_DIR, filename), "r", encoding="utf-8") as handle:
                data = json.load(handle)
            source_name = re.sub(r"[^A-Za-z0-9_.-]", "_", data.get("source", filename))
            for index, chunk in enumerate(data.get("chunks", [])):
                documents.append(
                    (
                        f"{source_name}_chunk_{index}",
                        chunk,
                        {"source": source_name, "chunk_index": index},
                    )
                )
    else:
        print("No processed_data/ directory - indexing the seed corpus only.")

    return documents


def main():
    parser = argparse.ArgumentParser(description="Index CUSAT campus knowledge into ChromaDB")
    parser.add_argument(
        "--if-empty",
        action="store_true",
        help="Skip indexing when the collection already contains documents.",
    )
    args = parser.parse_args()

    client = chromadb.PersistentClient(path=DB_PATH)
    collection = client.get_or_create_collection(name=COLLECTION_NAME)

    if args.if_empty and collection.count() > 0:
        print(f"Knowledge base already has {collection.count()} documents - nothing to do.")
        return

    documents = collect_documents()
    if not documents:
        print("Nothing to index. Add content to seed_cusat_knowledge.md first.")
        return

    print("Loading local embedding model (all-MiniLM-L6-v2)...")
    model = SentenceTransformer(
        "all-MiniLM-L6-v2", cache_folder=os.path.join(cache_dir, "hf_cache")
    )

    total = len(documents)
    for start in range(0, total, BATCH_SIZE):
        batch = documents[start : start + BATCH_SIZE]
        texts = [text for _, text, _ in batch]
        embeddings = [model.encode(text).tolist() for text in texts]
        collection.upsert(
            ids=[doc_id for doc_id, _, _ in batch],
            documents=texts,
            embeddings=embeddings,
            metadatas=[meta for _, _, meta in batch],
        )
        print(f"  indexed {min(start + BATCH_SIZE, total)}/{total}")

    print(f"Done. {collection.name} now holds {collection.count()} documents.")


if __name__ == "__main__":
    main()
