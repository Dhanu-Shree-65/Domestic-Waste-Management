
from app.database import Base, engine
from app.models.user import User
from app.models.classification import Classification


def initialize_database():
    Base.metadata.create_all(bind=engine)
    print("Database initialized successfully!")
    print("Tables created: users, classifications")


if __name__ == "__main__":
    initialize_database()
