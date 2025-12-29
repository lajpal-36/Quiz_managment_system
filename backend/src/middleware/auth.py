from functools import wraps
from flask import request, jsonify, g, current_app
import jwt
from src.models.teacher import Teacher

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        if "Authorization" in request.headers:
            auth_header = request.headers["Authorization"]
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({"message": "Token is missing"}), 401
        
        try:
            data = jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])
            current_teacher = Teacher.query.get(data["teacher_id"])
            if not current_teacher:
                return jsonify({"message": "Invalid token owner"}), 401
            g.current_teacher = current_teacher
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Invalid token"}), 401
            
        return f(*args, **kwargs)
    
    return decorated
