from src.extensions import db

class Submission(db.Model):
    __tablename__ = "submissions"

    id = db.Column(db.Integer, primary_key=True)

    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey("quizzes.id", ondelete="CASCADE"),
        nullable=False
    )

    student_id = db.Column(
        db.Integer,
        db.ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False
    )

    # For MCQ quizzes:
    # {
    #   "question_id": selected_option_number
    # }
    answers = db.Column(db.JSON, nullable=False)

    # Auto-grading fields
    score = db.Column(db.Integer, nullable=True)
    total = db.Column(db.Integer, nullable=True)

    submitted_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )

    __table_args__ = (
        db.UniqueConstraint(
            "quiz_id",
            "student_id",
            name="unique_quiz_student"
        ),
    )

    # relationships (optional but recommended)
    quiz = db.relationship("Quiz", backref="submissions")
    student = db.relationship("Student", backref="submissions")

