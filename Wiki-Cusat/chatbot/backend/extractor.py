import os
import json
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter

def extract_text_from_pdf(pdf_path):
    print(f"Extracting text from {pdf_path}...")
    reader = PdfReader(pdf_path)
    full_text = ""
    for page in reader.pages:
        full_text += page.extract_text() + "\n"
    return full_text

def chunk_text(text, chunk_size=1000, chunk_overlap=200):
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=len,
    )
    chunks = text_splitter.split_text(text)
    return chunks

def main():
    # Path to the prospectus in the parent project's data folder
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.abspath(os.path.join(base_dir, "..", "data"))
    output_dir = os.path.join(base_dir, "processed_data")
    os.makedirs(output_dir, exist_ok=True)
    
    if not os.path.exists(data_dir):
        print(f"Error: Data directory not found at {data_dir}")
        return

    pdf_files = [f for f in os.listdir(data_dir) if f.lower().endswith(".pdf")]
    print(f"Found {len(pdf_files)} PDF files: {pdf_files}")

    for pdf_filename in pdf_files:
        pdf_path = os.path.join(data_dir, pdf_filename)
        text = extract_text_from_pdf(pdf_path)
        chunks = chunk_text(text)
        
        data = {
            "source": pdf_filename,
            "chunks": chunks
        }
        
        output_filename = pdf_filename.replace(".pdf", "_data.json")
        output_path = os.path.join(output_dir, output_filename)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=4)
            
        print(f"Successfully extracted {len(chunks)} chunks from {pdf_filename} and saved to {output_path}")

if __name__ == "__main__":
    main()
