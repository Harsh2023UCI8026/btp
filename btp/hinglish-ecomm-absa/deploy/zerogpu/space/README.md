---
title: ReviewSaar ABSA API
emoji: 🛍️
colorFrom: blue
colorTo: indigo
sdk: gradio
app_file: app.py
python_version: "3.10"
---

# ReviewSaar ABSA API

Gradio API for the fine-tuned XLM-R checkpoint from this student research
project. The model is loaded from a private Hugging Face model repository using
Space secrets; the checkpoint itself is not part of this Space upload.

## Configuration

In **Settings → Variables and secrets**, add:

- Variable `ABSA_MODEL_REPO_ID`, such as `your-hf-name/reviewsaar-xlmr`.
- Secret `HF_TOKEN`, a read token that can access that private model repository.

Then choose **ZeroGPU** as the Space hardware. Free ZeroGPU hosting requires an
eligible Hugging Face account and the Space must use Gradio.

## API

The public Gradio endpoint is named `/analyze`. Submit a JSON object with a
`reviews` array. Each call accepts at most 20 reviews, and each review can be up
to 5,000 characters. Hugging Face exposes this Space through its Gradio API and
the **Use via API** link in the Space footer.

The Vercel dashboard calls this Space through a server-side proxy. Configure
Vercel variables `HF_SPACE_ID` (for example `your-hf-name/reviewsaar-api`) and
secret `HF_TOKEN`. Do not put the token in dashboard JavaScript.

Review text is sent to this Space for inference and is processed in memory. Do
not submit personal or sensitive text. This is a research prototype; model
predictions can be wrong and should be reviewed.
