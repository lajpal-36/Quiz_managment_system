import os
from werkzeug.utils import secure_filename
from pathlib import Path

ALLOWED_EXTENSIONS = {"txt", "pdf", "doc", "docx", "ppt", "pptx"}

# Use absolute path for upload folder
BASE_DIR = Path(__file__).parent.parent
UPLOAD_FOLDER = BASE_DIR / "static" / "quizzes"


def allowed_file(filename):
    if '.' not in filename:
        return False
    ext = filename.rsplit('.', 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def save_quiz_file(file):
    """
    Save uploaded file with original name.
    If duplicate exists, append (2), (3), etc. before extension.
    Returns relative path for database storage.
    """
    if not file or file.filename == '':
        return None
    
    if not allowed_file(file.filename):
        return None
    
    # Secure the original filename
    original_filename = secure_filename(file.filename)
    
    # Ensure upload folder exists
    UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
    
    # Get filename parts (name and extension)
    if '.' in original_filename:
        name_part, ext_part = original_filename.rsplit('.', 1)
        ext_part = '.' + ext_part
    else:
        name_part = original_filename
        ext_part = ''
    
    # Start with original filename
    counter = 1
    base_name = name_part
    filename = f"{base_name}{ext_part}"
    file_path = UPLOAD_FOLDER / filename
    
    # Check for duplicates and increment counter
    while file_path.exists():
        filename = f"{base_name} ({counter}){ext_part}"
        file_path = UPLOAD_FOLDER / filename
        counter += 1
    
    # Save the file
    try:
        file.save(str(file_path))
        
        # Return relative path for database
        relative_path = str(file_path.relative_to(BASE_DIR))
        return relative_path
        
    except Exception:
        return None