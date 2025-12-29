from flask import Blueprint, request, jsonify
from marshmallow import ValidationError

from src.extensions import db
from src.models.quiz import Quiz
from src.models.student import Student
from src.models.submission import Submission
from src.schemas.submission_schema import SubmissionSchema
from src.utils.file_handler import save_quiz_file

student_bp = Blueprint(
    "student",
    __name__,
    url_prefix="/api/students"
)

submission_schema = SubmissionSchema()

@student_bp.route("/submit/<quiz_token>", methods=["POST"])
def submit_quiz(quiz_token):
    # Initialize variables
    data = {}
    file = None
    
    # Detect file upload (multipart/form-data) or JSON
    if request.content_type.startswith("multipart/form-data"):
        # Extract form data from FormData
        data = {
            "name": request.form.get("name"),
            "email": request.form.get("email"),
            "subject": request.form.get("subject"),
            "text_answer": request.form.get("text_answer")
        }
        file = request.files.get("file")
    else:
        # Handle JSON request
        data = request.get_json()
        file = request.files.get("file") if request.files else None

    print("file received:", file)
    print("data received:", data)

    # Validate input using schema - pass only the relevant fields
    try:
        # Clean up data - remove None values
        cleaned_data = {k: v for k, v in data.items() if v is not None}
        validated_data = submission_schema.load(cleaned_data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    # Find the quiz
    quiz = Quiz.query.filter_by(quiz_token=quiz_token).first()
    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    # Check if student exists; create if not
    student = Student.query.filter_by(email=validated_data["email"]).first()
    if not student:
        student = Student(
            name=validated_data["name"],
            email=validated_data["email"],
            subject=validated_data.get("subject")
        )
        db.session.add(student)
        db.session.commit()

    # Prevent multiple submissions
    existing_submission = Submission.query.filter_by(
        quiz_id=quiz.id,
        student_id=student.id
    ).first()
    if existing_submission:
        return jsonify({"message": "You have already submitted this quiz"}), 409

    # Prepare submission data based on quiz type
    submission_data = None

    if quiz.quiz_type == "MCQ":
        # Expect answers as JSON (for JSON requests)
        if isinstance(data, dict) and "answers" in data:
            submission_data = data.get("answers")
        elif "answers" in validated_data:
            submission_data = validated_data.get("answers")
        
        if not submission_data:
            return jsonify({"message": "MCQ answers are required"}), 400

    elif quiz.quiz_type == "FILE":
        # Handle file quiz submission
        if validated_data.get("text_answer"):
            submission_data = {"text_answer": validated_data["text_answer"]}
        elif file:
            # Save file and store path
            file_path = save_quiz_file(file)
            submission_data = {"file_path": file_path}
        else:
            return jsonify({"message": "Either text answer or file upload is required"}), 400

    # Create new submission
    submission = Submission(
        quiz_id=quiz.id,
        student_id=student.id,
        answers=submission_data,
    )
    db.session.add(submission)
    db.session.commit()

    return jsonify({
        "message": "Quiz submitted successfully",
        "submission_id": submission.id
    }), 201

@student_bp.route('/file/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"message": "No file part in the request"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"message": "No selected file"}), 400

    file_path = save_quiz_file(file)
    if not file_path:
        return jsonify({"message": "File type not allowed"}), 400

    return jsonify({"message": "File uploaded successfully", "file_path": file_path}), 201