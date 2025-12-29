from flask import Blueprint, request, jsonify, g
from marshmallow import ValidationError

from src.extensions import db
from src.models.quiz import Quiz
from src.models.question_model import Question
from src.models.options_model import Option
from src.schemas.quiz_schema import QuizCreateSchema
from src.schemas.quiz_schema import MCQQuestionSchema
from src.utils.token_generator import generate_quiz_token
from src.utils.file_handler import save_quiz_file
from src.middleware.auth import token_required

quiz_bp = Blueprint("quiz", __name__, url_prefix="/api/quizzes")

quiz_create_schema = QuizCreateSchema()
mcq_schema = MCQQuestionSchema()

@quiz_bp.route("/create", methods=["POST"])
@token_required
def create_quiz():
    try:
        data = quiz_create_schema.load(request.get_json())
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    quiz = Quiz(
        title=data["title"],
        quiz_type=data["quiz_type"],
        quiz_token=generate_quiz_token(),
        teacher_id=g.current_teacher.id
    )

    db.session.add(quiz)
    db.session.commit()

    return jsonify({
        "message": "Quiz created successfully",
        "quiz_id": quiz.id,
        "quiz_token": quiz.quiz_token,
        "quiz_type": quiz.quiz_type
    }), 201


@quiz_bp.route("/<int:quiz_id>/upload", methods=["POST"])
@token_required
def upload_quiz_file(quiz_id):
    print("\n" + "="*50)
    print("UPLOAD_QUIZ_FILE CALLED")
    print(f"Quiz ID: {quiz_id}")
    print(f"Current Teacher ID: {g.current_teacher.id}")
    print(f"Request method: {request.method}")
    print(f"Content-Type header: {request.content_type}")
    print(f"Content-Length header: {request.content_length}")
    
    # Check content type
    if not request.content_type or 'multipart/form-data' not in request.content_type:
        print(f"ERROR: Wrong content type: {request.content_type}")
        return jsonify({"message": "Content-Type must be multipart/form-data"}), 400
    
    quiz = Quiz.query.get_or_404(quiz_id)
    print(f"Quiz found: {quiz.title}, Type: {quiz.quiz_type}")
    
    if quiz.quiz_type != "FILE":
        print("ERROR: Quiz is not FILE type")
        return jsonify({"message": "This quiz is not file-based"}), 400
    
    # Check if teacher owns the quiz
    if quiz.teacher_id != g.current_teacher.id:
        print(f"ERROR: Teacher {g.current_teacher.id} doesn't own quiz {quiz.id}")
        return jsonify({"message": "Unauthorized"}), 403
    
    # Check if file exists in request
    print(f"Files in request: {request.files}")
    print(f"File keys: {list(request.files.keys())}")
    
    if 'file' not in request.files:
        print("ERROR: No 'file' field in request.files")
        return jsonify({"message": "Quiz file is required"}), 400
    
    file = request.files['file']
    print(f"File object: {file}")
    print(f"File filename: {file.filename}")
    print(f"File content_type: {file.content_type}")
    print(f"File content_length: {file.content_length}")
    
    if file.filename == '':
        print("ERROR: No file selected")
        return jsonify({"message": "No file selected"}), 400
    
    # Check file size
    file.seek(0, 2)  # Seek to end
    file_size = file.tell()
    file.seek(0)  # Reset to beginning
    print(f"Actual file size: {file_size} bytes")
    
    if file_size == 0:
        print("ERROR: File is empty")
        return jsonify({"message": "File is empty"}), 400
    
    # Save the file
    print("\nCalling save_quiz_file...")
    file_path = save_quiz_file(file)
    
    if not file_path:
        print("ERROR: save_quiz_file returned None")
        return jsonify({"message": "Invalid file type or unable to save file"}), 400
    
    print(f"File saved at: {file_path}")
    
    # Update database
    quiz.file_path = file_path
    db.session.commit()
    
    print(f"Database updated with file_path: {file_path}")
    print(f"Quiz file_path after update: {quiz.file_path}")
    
    return jsonify({
        "message": "File uploaded successfully", 
        "file_path": file_path,
        "quiz_id": quiz.id
    }), 200
@quiz_bp.route("/<int:quiz_id>/questions", methods=["POST"])
@token_required
def add_mcq_question(quiz_id):
    quiz = Quiz.query.get_or_404(quiz_id)

    if quiz.quiz_type != "MCQ":
        return jsonify({"message": "This quiz is not MCQ-based"}), 400

    try:
        data = mcq_schema.load(request.get_json())
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    question = Question(
        quiz_id=quiz.id,
        question_text=data["question"],
        correct_option=data["correct_option"]
    )

    db.session.add(question)
    db.session.flush()

    for opt in data["options"]:
        db.session.add(
            Option(
                question_id=question.id,
                option_text=opt
            )
        )

    db.session.commit()

    return jsonify({
        "message": "MCQ question added successfully"
    }), 201

@quiz_bp.route("/quiz/<token>", methods=["GET"])
def get_quiz(token):
    quiz = Quiz.query.filter_by(quiz_token=token).first()

    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    # FILE QUIZ
    if quiz.quiz_type == "FILE":
        return jsonify({
            "title": quiz.title,
            "quiz_type": "FILE",
            "file_path": quiz.file_path
        }), 200

    # MCQ QUIZ
    questions_data = []
    for q in quiz.questions:
        questions_data.append({
            "id": q.id,
            "question": q.question_text,
            "options": [o.option_text for o in q.options]
        })

    return jsonify({
        "title": quiz.title,
        "quiz_type": "MCQ",
        "questions": questions_data
    }), 200

@quiz_bp.route("/<int:quiz_id>", methods=["DELETE"])
@token_required
def cancel_quiz(quiz_id):
    quiz = Quiz.query.get_or_404(quiz_id)

    if quiz.teacher_id != g.current_teacher.id:
        return jsonify({"message": "Unauthorized"}), 403

    db.session.delete(quiz)
    db.session.commit()

    return jsonify({"message": "Quiz cancelled successfully"}), 200

@quiz_bp.route("/", methods=["GET"])
@token_required
def get_my_quizzes():
    quizzes = Quiz.query.filter_by(teacher_id=g.current_teacher.id).all()
    output = []
    
    for quiz in quizzes:
        output.append({
            "id": quiz.id,
            "title": quiz.title,
            "quiz_type": quiz.quiz_type,
            "quiz_token": quiz.quiz_token,
            "created_at": quiz.created_at if hasattr(quiz, 'created_at') else None 
        })
    
    return jsonify(output), 200

@quiz_bp.route('/delete-all', methods=['DELETE'])
@token_required
def delete_all_quizzes():
    quizzes = Quiz.query.all()

    if not quizzes:
        return jsonify({"message": "No quizzes found"}), 404

    for quiz in quizzes:
        db.session.delete(quiz)

    db.session.commit()

    return jsonify({
        "message": "All quizzes deleted successfully",
        "deleted_count": len(quizzes)
    }), 200

@quiz_bp.route("/delete/<int:quiz_id>", methods=["DELETE"])
@token_required
def delete_quiz(quiz_id):
    quiz = Quiz.query.get(quiz_id)

    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    db.session.delete(quiz)
    db.session.commit()

    return jsonify({
        "message": "Quiz deleted successfully",
        "quiz_id": quiz_id
    }), 200

