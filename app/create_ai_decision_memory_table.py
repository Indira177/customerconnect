from app.database.connection import engine
from app.models.user import User
from app.models.ai_decision_memory import AIDecisionMemory

try:
    AIDecisionMemory.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("SUCCESS: AI Decision Memory table created or already exists.")
    print("Existing database tables were not modified.")

except Exception as error:
    print("Table creation failed.")
    print("Error:", error)
