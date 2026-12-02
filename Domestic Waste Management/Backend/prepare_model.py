"""Download and verify the configured pretrained waste object detector."""

from app.services.waste_classifier import MODEL_ID, classifier


if __name__ == "__main__":
    classifier.load_model()
    print(f"Loaded {MODEL_ID} on {classifier.device}.")
