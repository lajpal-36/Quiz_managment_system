from flask import Blueprint, request, jsonify
from marshmallow import ValidationError

from src.extensions import db
from src.models.quiz import Quiz
from src.models.student import Student
from src.models.question_model import Question
from src.models.submission import Submission
from src.schemas.submission_schema import MCQSubmissionSchema
from sqlalchemy.orm import joinedload

from werkzeug.utils import secure_filename
import os

submission_bp = Blueprint(
    "submission",
    __name__,
    url_prefix="/api/submissions"
)

submission_schema = MCQSubmissionSchema()

@submission_bp.route("/mcq/<token>", methods=["POST"])
def submit_mcq_quiz(token):
    quiz = Quiz.query.filter_by(quiz_token=token).first()

    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    if quiz.quiz_type != "MCQ":
        return jsonify({"message": "This quiz is not MCQ based"}), 400

    try:
        data = submission_schema.load(request.get_json())
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    # 1️⃣ Get or create student
    student = Student.query.filter_by(email=data["student_email"]).first()

    if not student:
        student = Student(
            name=data["student_name"],
            email=data["student_email"],
            subject=data.get("subject")
        )
        db.session.add(student)
        db.session.flush()

    # 2️⃣ Prevent duplicate submission
    existing_submission = Submission.query.filter_by(
        quiz_id=quiz.id,
        student_id=student.id
    ).first()

    if existing_submission:
        return jsonify({
            "message": "You have already submitted this quiz"
        }), 409

    # 3️⃣ Auto-grading
    answers = data["answers"]
    questions = Question.query.filter_by(quiz_id=quiz.id).all()

    score = 0
    total = len(questions)

    for question in questions:
        selected_option = (
            answers.get(str(question.id)) or
            answers.get(question.id)
        )

        if selected_option == question.correct_option:
            score += 1

    # 4️⃣ Save submission
    submission = Submission(
        quiz_id=quiz.id,
        student_id=student.id,
        answers=answers,
        score=score,
        total=total
    )

    db.session.add(submission)
    db.session.commit()

    return jsonify({
        "message": "Quiz submitted successfully",
        "score": score,
        "total": total
    }), 201


# @submission_bp.route("/descriptive/<token>", methods=["POST"])
# def submit_text_or_file_quiz(token):
#     quiz = Quiz.query.filter_by(quiz_token=token).first()

#     if not quiz:
#         return jsonify({"message": "Quiz not found"}), 404

#     if quiz.quiz_type not in ["TEXT", "FILE"]:
#         return jsonify({
#             "message": "This endpoint is only for TEXT or FILE quizzes"
#         }), 400

#     # ---------- STUDENT INFO ----------
#     student_name = request.form.get("student_name")
#     student_email = request.form.get("student_email")
#     subject = request.form.get("subject")

#     if not student_name or not student_email:
#         return jsonify({
#             "message": "Student name and email are required"
#         }), 400

#     # ---------- GET OR CREATE STUDENT ----------
#     student = Student.query.filter_by(email=student_email).first()

#     if not student:
#         student = Student(
#             name=student_name,
#             email=student_email,
#             subject=subject
#         )
#         db.session.add(student)
#         db.session.flush()

#     # ---------- PREVENT DUPLICATE ----------
#     existing_submission = Submission.query.filter_by(
#         quiz_id=quiz.id,
#         student_id=student.id
#     ).first()

#     if existing_submission:
#         return jsonify({
#             "message": "You have already submitted this quiz"
#         }), 409

#     # ---------- HANDLE TEXT QUIZ ----------
#     answer_text = None
#     file_path = None

#     if quiz.quiz_type == "TEXT":
#         answer_text = request.form.get("answer")

#         if not answer_text:
#             return jsonify({
#                 "message": "Text answer is required"
#             }), 400

#     # ---------- HANDLE FILE QUIZ ----------
#     if quiz.quiz_type == "FILE":
#         file = request.files.get("file")

#         if not file:
#             return jsonify({
#                 "message": "File is required"
#             }), 400

#         filename = secure_filename(file.filename)
#         upload_dir = "static/submissions"

#         os.makedirs(upload_dir, exist_ok=True)

#         file_path = os.path.join(upload_dir, filename)
#         file.save(file_path)

#     # ---------- SAVE SUBMISSION ----------
#     submission = Submission(
#         quiz_id=quiz.id,
#         student_id=student.id,
#         answer_text=answer_text,
#         file_path=file_path,
#         score=None,        # manual grading later
#         total=None
#     )

#     db.session.add(submission)
#     db.session.commit()

#     return jsonify({
#         "message": "Quiz submitted successfully",
#         "quiz_type": quiz.quiz_type
#     }), 201



@submission_bp.route('/<int:quiz_id>/submissions', methods=['GET'])
def get_quiz_submissions_details(quiz_id):
    # 1️⃣ Fetch Quiz
    quiz = Quiz.query.get(quiz_id)
    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    # 2️⃣ Fetch Submissions with student relationship, ordered by submitted_at
    submissions = Submission.query.options(db.joinedload(Submission.student))\
                     .filter_by(quiz_id=quiz_id)\
                     .order_by(Submission.submitted_at.desc())\
                     .all()
    
    submissions_list = []
    for sub in submissions:
        student = sub.student

        # Use the submitted_at field from your model
        date_str = sub.submitted_at.isoformat() if sub.submitted_at else None

        submissions_list.append({
            "id": sub.id,
            "student_name": student.name if student else "Unknown",
            "student_email": student.email if student else "Unknown",
            "score": sub.score,
            "total_marks": sub.total,
            "submitted_at": date_str
        })

    return jsonify({
        "quiz": {
            "id": quiz.id,
            "title": getattr(quiz, 'title', 'Quiz Details'),
            "quiz_type": quiz.quiz_type
        },
        "submissions": submissions_list
    }), 200
