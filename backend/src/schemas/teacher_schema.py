from src.extensions import ma
from marshmallow import fields

class TeacherRegisterSchema(ma.Schema):
    name = fields.String(required=True)
    email = fields.Email(required=True)
    password = fields.String(required=True)

class TeacherLoginSchema(ma.Schema):
    email = fields.Email(required=True)
    password = fields.String(required=True)
