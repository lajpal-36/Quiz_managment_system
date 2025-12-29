from src import create_app

app = create_app()

@app.route("/", methods=["GET"])
def home():
    return "Welcome to the Quiz System API"

if __name__ == "__main__":
    app.run(debug=True)
