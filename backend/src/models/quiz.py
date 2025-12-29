from src.extensions import db

class Quiz(db.Model):
    __tablename__ = "quizzes"

    id = db.Column(db.Integer, primary_key=True)

    title = db.Column(db.String(200), nullable=False)

    quiz_type = db.Column(
        db.Enum("FILE", "MCQ", name="quiz_type_enum"),
        nullable=False
    )

    file_path = db.Column(db.String(255), nullable=True)

    quiz_token = db.Column(db.String(100), unique=True, nullable=False)

    teacher_id = db.Column(
        db.Integer,
        db.ForeignKey("teachers.id"),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )

    # relationship (optional but recommended)
    questions = db.relationship(
        "Question",
        backref="quiz",
        cascade="all, delete"
    )
