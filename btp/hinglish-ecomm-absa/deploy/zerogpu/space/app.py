"""Gradio API for the trained ABSA checkpoint on Hugging Face ZeroGPU."""

# Import before backend.inference, which imports torch.
import spaces
import gradio as gr

from backend.inference import AspectSentimentModel


MAX_REVIEWS = 20
MAX_REVIEW_LENGTH = 5_000

# ZeroGPU requires the model to be placed on CUDA at module scope.
MODEL = AspectSentimentModel(device="cuda")


def analyze(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise gr.Error("Send a JSON object with a 'reviews' list.")

    reviews = payload.get("reviews")
    if not isinstance(reviews, list) or not reviews:
        raise gr.Error("'reviews' must be a non-empty list of review strings.")
    if len(reviews) > MAX_REVIEWS:
        raise gr.Error(f"Send at most {MAX_REVIEWS} reviews per request.")
    if any(not isinstance(review, str) or not review.strip() for review in reviews):
        raise gr.Error("Every review must be a non-empty string.")
    if any(len(review) > MAX_REVIEW_LENGTH for review in reviews):
        raise gr.Error(
            f"Each review must be {MAX_REVIEW_LENGTH:,} characters or fewer."
        )

    results = MODEL.predict([review.strip() for review in reviews])
    return {
        "model": MODEL.manifest.get("model_name", "XLM-R"),
        "model_seed": MODEL.manifest.get("seed"),
        "source": "fine-tuned checkpoint",
        "results": results,
    }


@spaces.GPU(duration=60)
def analyze_on_gpu(payload: dict) -> dict:
    return analyze(payload)


demo = gr.Interface(
    fn=analyze_on_gpu,
    inputs=gr.JSON(label="Request JSON"),
    outputs=gr.JSON(label="Model output"),
    title="ReviewSaar ABSA API",
    description=(
        "Fine-tuned XLM-R aspect and sentiment analysis. Submit a JSON object "
        "with a 'reviews' array. Maximum 20 reviews per request."
    ),
    api_name="analyze",
)

if __name__ == "__main__":
    demo.queue(max_size=16).launch(server_name="0.0.0.0", server_port=7860)
