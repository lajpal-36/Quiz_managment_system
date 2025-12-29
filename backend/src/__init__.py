from flask import Flask
from dotenv import load_dotenv
# from src.config import Config
from src.extensions import db, migrate, ma
# from flask_cors import CORS
from src.models import Teacher, Quiz, Submission, Student
from src.routes import auth_bp
from src.routes import quiz_bp
from src.routes import student_bp
from src.routes import submission_bp
from flask_cors import CORS

load_dotenv()

def create_app():
    app = Flask(__name__)
    print("DEBUG: Registering auth_bp") 
    app.register_blueprint(auth_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(submission_bp)

    app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:@localhost/quiz_system'
    app.config['SECRET_KEY'] = 'dev-secret-key' # TODO: Move to .env

    # CORS(app, resources={r"/*": {"origins": "*"}})
    CORS(app, 
     resources={r"/*": {"origins": "http://localhost:3000"}},
     supports_credentials=True,
     allow_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])

    db.init_app(app)
    with app.app_context():
        db.create_all()
    ma.init_app(app)

    return app
