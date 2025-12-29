from src.extensions import ma
from marshmallow import fields, Schema, validate

class QuizUploadSchema(ma.Schema):
    title = fields.String(required=True)
    teacher_id = fields.Integer(required=True)


class QuizCreateSchema(Schema):
    title = fields.String(required=True, validate=validate.Length(min=3))
    quiz_type = fields.String(
        required=True,
        validate=validate.OneOf(["FILE", "MCQ"])
    )

class MCQQuestionSchema(Schema):
    question = fields.String(required=True, validate=validate.Length(min=3))
    options = fields.List(
        fields.String(validate=validate.Length(min=1)),
        required=True,
        validate=validate.Length(equal=4)
    )
    correct_option = fields.Integer(
        required=True,
        validate=validate.Range(min=1, max=4)
    )
