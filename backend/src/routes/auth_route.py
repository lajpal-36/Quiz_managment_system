from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from marshmallow import ValidationError

from src.extensions import db
from src.models.teacher import Teacher
from src.schemas.teacher_schema import TeacherRegisterSchema, TeacherLoginSchema

import jwt
import datetime
from flask import current_app

register_schema = TeacherRegisterSchema()
login_schema = TeacherLoginSchema()

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    json_data = request.get_json()
    try:
        # Validate input using Marshmallow schema
        data = register_schema.load(json_data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    # Check if email already exists
    if Teacher.query.filter_by(email=data["email"]).first():
        return jsonify({"message": "Email already registered"}), 409

    # Hash password and create teacher
    hashed_password = generate_password_hash(data["password"])
    teacher = Teacher(
        name=data["name"],
        email=data["email"],
        password=hashed_password
    )

    db.session.add(teacher)
    db.session.commit()

    return jsonify({"message": "Teacher registered successfully"}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    json_data = request.get_json()
    
    # Validate input using schema
    try:
        data = login_schema.load(json_data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    teacher = Teacher.query.filter_by(email=data["email"]).first()

    if not teacher:
        return jsonify({"message": "Email not found"}), 404

    if not check_password_hash(teacher.password, data["password"]):
        return jsonify({"message": "Incorrect password"}), 401

    token = jwt.encode({
        "teacher_id": teacher.id,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24)
    }, current_app.config["SECRET_KEY"], algorithm="HS256")

    return jsonify({
        "message": "Login successful",
        "token": token,
        "teacher_id": teacher.id,
        "name": teacher.name
    }), 200
