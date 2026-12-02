# Live model inference

The browser dashboard is a static HTML page. This small API loads the fine-tuned sequence classifier exported by notebook 06 and runs the same review/category text-pair prediction used during training. Without the checkpoint, the service still serves the dashboard, but `/api/analyze` returns `503` and the page clearly falls back to its offline keyword estimate.

## 1. Export the checkpoint

Open `notebooks/06_final_experiments.ipynb` in Google Colab. After the training and **“Aggregate results”** cells finish, run **“Load best model for explanation”**. That cell saves the validation-selected model, tokenizer, and `manifest.json` under `SAVE_DIR/best_model` and prints the exact path. The notebook's default `SAVE_DIR` is:

```text
/content/drive/MyDrive/hinglish_absa_runs/best_model
```

If you changed `SAVE_DIR` in Colab, use the path printed by the export cell instead. Download that entire `best_model` folder and place it in this repository as:

```text
artifacts/best_model/
```

The folder must contain the Hugging Face model config, tokenizer files, model weights, and `manifest.json`. Keep large model weights out of Git; this repository's `.gitignore` excludes `artifacts/`.

**Do not confuse the two notebook cells:** “Load best model for explanation” exports the checkpoint. The later “Export final results” cell downloads `results_v3.json` and CSV result tables only; it does not save model weights.

## 2. Install and run locally

From the repository root:

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux:       source .venv/bin/activate
python -m pip install -r requirements-api.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Open <http://127.0.0.1:8000/>. The browser and API share an origin, so no CORS setup or API key is needed. API health and interactive docs are at `/api/health` and `/docs`.

To store the model elsewhere, set `ABSA_MODEL_DIR` to the folder containing the checkpoint manifest. CPU inference works but is slower; a CUDA-enabled PyTorch installation is recommended for batches.

## Free Hugging Face ZeroGPU deployment

For the requested public deployment, follow [`deploy/zerogpu/README.md`](../deploy/zerogpu/README.md).
That setup keeps Vercel as the website, runs the trained model in a Gradio
ZeroGPU Space, stores weights in a private Hugging Face Model repository, and
uses a Vercel server-side proxy so the Hugging Face token stays off the page.
The new deployment does not use this local FastAPI app as its hosted backend.

## API

`POST /api/analyze` accepts `{"reviews": ["review one", "review two"]}` (up to 100 reviews per call). It returns one set of aspect labels and each detected label's raw softmax confidence per review. Those scores are not calibrated probabilities of correctness. The class order and aspect text construction are taken from the checkpoint manifest and the model's four classes are `None`, `Positive`, `Negative`, and `Neutral`.

## Current limitation

The Git repository excludes trained weights. Local checkouts need `artifacts/best_model/`; the Hugging Face Space fetches the same files from a private Model repository using its secret token. Vercel serves the dashboard and its lightweight server-side proxy; GPU inference runs in the ZeroGPU Space.
