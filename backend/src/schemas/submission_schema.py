from src.extensions import ma
from marshmallow import fields, Schema, validate

class SubmissionSchema(ma.Schema):
    name = fields.String(required=True)
    email = fields.Email(required=True)
    subject = fields.String(required=False)
    text_answer = fields.String(required=True)


class MCQSubmissionSchema(Schema):
    student_name = fields.String(required=True, validate=validate.Length(min=2))
    student_email = fields.Email(required=True)
    subject = fields.String(required=False)

    answers = fields.Dict(
        keys=fields.Integer(),
        values=fields.Integer(validate=validate.Range(min=1, max=4)),
        required=True
    )
