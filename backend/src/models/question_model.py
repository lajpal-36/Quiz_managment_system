from src.extensions import db

class Question(db.Model):
    __tablename__ = "questions"

    id = db.Column(db.Integer, primary_key=True)

    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey("quizzes.id"),
        nullable=False
    )

    question_text = db.Column(db.Text, nullable=False)

    correct_option = db.Column(db.Integer, nullable=False)

    options = db.relationship(
        "Option",
        backref="question",
        cascade="all, delete"
    )
