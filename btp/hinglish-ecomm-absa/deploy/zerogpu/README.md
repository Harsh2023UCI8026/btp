# Deploy the trained model through free Hugging Face ZeroGPU

The Vercel site remains the dashboard. Hugging Face hosts the Gradio ZeroGPU
inference Space and the checkpoint in a separate private model repository. A
small Vercel server function forwards requests using a Hugging Face read token;
the token is never sent to browser JavaScript.

## Daily free limit

Hugging Face currently documents **5 GPU-minutes per day for an authenticated
free account** and **2 GPU-minutes per day for unauthenticated calls**. The
account quota resets 24 hours after that account's first GPU use, and requests
from every visitor routed through this Vercel proxy share your authenticated
account's 5 minutes. Free personal accounts need a verified email and must be
over 30 days old; eligible accounts can host up to two ZeroGPU Spaces. ZeroGPU
Spaces must use Gradio. See the [official ZeroGPU documentation](https://huggingface.co/docs/hub/spaces-zerogpu).

This is a GPU-time limit, not a fixed review count. One request contains at most
20 reviews. After the first live inference, record the GPU time used for a
known batch; estimate daily capacity as `300 GPU-seconds / seconds used per
review`. The actual per-review time is not known until the deployed Space has
run, and queue/wake-up time can also affect how long a visitor waits.

## 1. Check Hugging Face account eligibility

1. Sign in at [huggingface.co](https://huggingface.co/).
2. Verify the email address in account settings.
3. The account must be more than 30 days old to host a free ZeroGPU Space.
4. Do not paste your Hugging Face token into chat or source files.

## 2. Sign in to the Hugging Face CLI

Open PowerShell at the project folder `hinglish-ecomm-absa` and run:

```powershell
hf auth login
hf auth whoami
```

`hf auth login` normally opens a browser sign-in and prints a one-time code.
That login must have **write** permission because the next steps upload files.
If you choose token login, create a write token in Hugging Face Settings →
Access Tokens and paste it only into the CLI prompt. Keep the token private.
`hf auth whoami` should display your Hugging Face user.

## 3. Upload the model checkpoint to a private model repository

Create a new **private Model** repository on Hugging Face. For example, call
it `reviewsaar-xlmr`. Do not upload the checkpoint to GitHub.

Replace `YOUR_HF_USERNAME` with the username shown by `hf auth whoami`:

```powershell
hf upload YOUR_HF_USERNAME/reviewsaar-xlmr .\artifacts\best_model . --repo-type model
```

On the Hugging Face model page, check that it contains `config.json`,
`manifest.json`, `model.safetensors`, `tokenizer.json`, and
`tokenizer_config.json`. The weights are large, so upload may take a while.

## 4. Create the public Gradio ZeroGPU Space

1. Hugging Face → **New Space**.
2. Name it `reviewsaar-api` (or another simple name).
3. Select **Gradio** as the SDK and **Public** visibility so the dashboard can
   call the API.
4. Create the Space, then open **Settings → Variables and secrets**.
5. Add variable `ABSA_MODEL_REPO_ID` with value
   `YOUR_HF_USERNAME/reviewsaar-xlmr`.
6. Create a separate **read** token, with read access to the private model
   repository. Add it as the Space secret `HF_TOKEN`. Use this read token in
   Vercel as well; do not put your upload/write token into Vercel.
7. In Space hardware settings, select **ZeroGPU** and save.
8. Prepare and upload the minimal Space files from PowerShell:

   ```powershell
   .\deploy\zerogpu\prepare_space.ps1
   hf upload YOUR_HF_USERNAME/reviewsaar-api .\.codex-build\zerogpu-space . --repo-type space
   ```

9. Open the Space page and wait for its build to finish. Check **Logs** if it
   does not show Running. Its `README.md` may show a runtime warning while the
   Space is still starting; wait until the build is complete.

## 5. Give the existing Vercel dashboard private server-side settings

In Vercel → project for `review-saar.vercel.app` → **Settings → Environment
Variables**, add the following to **Production** (and Preview if you use it):

- `HF_SPACE_ID` = `YOUR_HF_USERNAME/reviewsaar-api`
- `HF_TOKEN` = the Hugging Face read token for the private model (mark it sensitive/secret)

Save, then trigger **Redeploy** of the latest Production deployment. Never add
`HF_TOKEN` to `dashboard/index.html`, client-side environment variables, or
GitHub.

## 6. Check the deployment

1. Open `https://review-saar.vercel.app/api/health`. It should return JSON with
   `"ready": true` and backend `Hugging Face ZeroGPU via Gradio API`.
2. In the dashboard, analyze one new review that is not already in its saved
   dataset. Its source should say `Live XLM-R API` (the model name may differ if
   the checkpoint manifest has another name).
3. Test a few known training/test examples separately. The live result can
   differ from saved predictions if the checkpoint is not the same exported
   model version.
4. If the free GPU quota runs out or the Space is asleep, the dashboard will
   use saved predictions for exact known reviews and label other outputs as
   offline keyword estimates. These estimates are not model predictions.

The Gradio Space also exposes its own **Use via API** endpoint. Hugging Face's
queue API uses a submit request followed by a result request; see the [official
API documentation](https://huggingface.co/docs/hub/spaces-api-endpoints).

## Roll back

If you need to return to static-only dashboard operation, remove `HF_TOKEN` and
`HF_SPACE_ID` from the Vercel Production environment and redeploy. The dashboard
will clearly mark new-review keyword estimates as offline estimates.
