<div align="center">

<img src="docs/assets/banner.svg" alt="SignBridge — Communication Beyond Words" width="100%"/>

<br/>

### A communication platform **and** a research study, built to move Indian Sign Language technology from the lab toward real conversations, and to measure it honestly.

<br/>

![Node](https://img.shields.io/badge/Node.js-20%2B-172D29?style=for-the-badge&logo=node.js&logoColor=A8B8A0)
![React](https://img.shields.io/badge/React-18-172D29?style=for-the-badge&logo=react&logoColor=A8B8A0)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-172D29?style=for-the-badge&logo=mongodb&logoColor=A8B8A0)
![WebRTC](https://img.shields.io/badge/WebRTC-mesh%20calls-172D29?style=for-the-badge&logo=webrtc&logoColor=A8B8A0)
![MediaPipe](https://img.shields.io/badge/MediaPipe-hand%20landmarks-C47B55?style=for-the-badge&logoColor=172D29)
![scikit-learn](https://img.shields.io/badge/scikit--learn-signer--independent%20study-C47B55?style=for-the-badge&logo=scikitlearn&logoColor=172D29)

[The idea](#-the-idea) · [Module A: Platform](#-module-a--the-platform) · [Module B: Research](#-module-b--the-research) · [ML pipeline](#-ml-pipeline) · [How they connect](#-how-the-two-modules-connect) · [Quick start](#-quick-start) · [Ethics](#-responsible-use-and-ethics) · [Roadmap](#-roadmap)

</div>

---

## 💡 The idea

India has an estimated **63 million** Deaf and Hard of Hearing people and only around **300 certified sign language interpreters** (WHO and ISLRTC figures, as cited in our report). Automated Indian Sign Language (ISL) recognition is one way to narrow that gap, but two things stand in the way:

1. **There is no good place to use it.** Most video tools crop your hands, bury the controls on top of the picture, and treat sign language as an afterthought.
2. **Reported accuracy often does not survive contact with a new person.** Many results come from random train/test splits where the *same person* appears on both sides, so the model can learn a person's hands, lighting and background instead of the sign.

SignBridge answers both, with two modules built together:

<table>
<tr>
<td width="50%" valign="top">

### 🧱 Module A: Platform
**The place where signing happens.**

A full-stack, real-time web app with accounts, friends, chat, one-to-one and group video calls, and a camera experience designed around hands.

*Built by* **Aman Kumar Jha**

</td>
<td width="50%" valign="top">

### 🔬 Module B: Research
**The honest measurement of recognition.**

A signer-independent evaluation of static-image ISL recognition: how much accuracy drops when a model meets a person it has never seen.

*Built by* **Sachin Gupta**

</td>
</tr>
</table>

> **Our principle:** the accuracy that matters for an assistive tool is the accuracy on people the model has never seen. So we built the product around the signer, and we measured the model that way too.

---

## 🧱 Module A · The platform

Most video apps shrink you into a corner, crop the edges and float buttons over the picture. For someone who communicates with their hands, that removes part of the message.

| Typical video app | SignBridge |
|---|---|
| Fills the tile and crops the edges | Keeps the **whole frame** (`object-contain`), so hands at the edge stay visible |
| Floating controls over the video | Controls in a **bar below** the picture, never over your hands |
| One quality for everyone | **“Sign clarity” preset** that favours frame rate and smooth motion |
| You guess your framing | **Framing guide** and positioning tips for head, shoulders and both hands |
| Status shown only by colour | Status in **words and shapes** too |

<table>
<tr>
<td width="50%" valign="top">

#### 🔐 Accounts and security
- Email **OTP verification** before any account exists
- Hashed OTPs, 5-minute expiry, attempt limits, resend cooldown
- Login by email or username
- HTTP-only cookies with **rotating refresh tokens**
- Password reset that never reveals whether an email exists
- One-time welcome email (a mail failure never blocks signup)

#### 👥 People
- Username search, friend requests (send, accept, reject, cancel)
- Friends list with online status and last seen
- Blocking, privacy toggles for status and last seen

#### 🔔 Real-time
- Presence across tabs and devices
- Saved notifications with an unread badge
- Live updates for requests and acceptances

</td>
<td width="50%" valign="top">

#### 💬 Messaging
- Real-time one-to-one chat between friends
- History, unread counts, delivered and read receipts, typing indicator
- Duplicate-safe sending and a clear “Not sent · Retry” state

#### 📹 Video calling
- One-to-one: ring, accept, reject, busy, missed
- **Group calls** (WebRTC mesh, configurable size)
- Invite friends into a running call
- Camera and microphone choice, front/rear flip on phones
- Automatic ICE restart, STUN + **TURN** with short-lived credentials

#### 🤟 Built for signing
- Large, uncropped video, hands-safe layout
- Framing overlay and positioning guide
- Motion-friendly quality presets, camera check in Settings

</td>
</tr>
</table>

**Colour system:** forest `#172D29` · ivory `#E8E5DC` · terracotta `#C47B55` · sage `#A8B8A0` · warm white `#F8F5ED`. Type: Manrope, Inter, Noto Sans Devanagari.

> 📸 *Add screenshots to `docs/assets/` and link them here: landing page, dashboard, chat, one-to-one call, group call.*

---

## 🔬 Module B · The research

> **Paper:** *Signer-Independent Evaluation of Static Image Indian Sign Language Recognition: A Preliminary Study*
> **Authors:** Sachin Gupta, Aman Kumar Jha, Anupam Singh, Komal Kumari, Kajal, Dr. Neeraj Mathur
> Accepted at **ASCI 2026**, Manipal University Jaipur, 17–18 December 2026 (online). Camera-ready submitted, not yet published.
> 📄 Full report: [`docs/research/ISL_Signer_Independent_Evaluation_Report.pdf`](docs/research/ISL_Signer_Independent_Evaluation_Report.pdf)

### The question

> *How much does the accuracy of a static-image ISL classifier drop when it is tested on a contributor it has never seen, and is that drop stable across models and ways of splitting the data?*

Same data, same features, same three models. **Only the way the data is split changes.**

### The dataset

| | |
|---|---|
| Photographs collected | **707** (647 with a detected hand, 91.5%) |
| Classes | **18** gestures, one of which (`No_Gesture`) is a background class |
| Contributors | **13**, referred to only by anonymous codes S01 to S13 |
| Features | **126** wrist-normalised MediaPipe Hands landmarks per image (2 hand slots × 21 landmarks × 3) |
| Models | Gradient-boosted trees · Multilayer perceptron · Linear SVM, all small and **untuned** |
| Compute | Ordinary CPU, no GPU |

Chance is 5.6%. Always predicting the largest class scores 11.7%.

<p align="center">
<img src="docs/assets/research/pipeline.png" alt="Pipeline from photographs to protocol comparison" width="92%"/>
<br/><sub>Photographs → contributor tagging → MediaPipe Hands → wrist-normalised features → three classifiers → several evaluation protocols.</sub>
</p>

### How the split was tested

| Protocol | What it does |
|---|---|
| **A · Random 5-fold** | The common approach. The same person can sit in train and test |
| **B · Grouped 5-fold** | No contributor appears on both sides of any fold |
| **C · Leave-one-contributor-out** | Each of the 13 contributors is held out once |
| **Repeated CV ×50** | 50 random stratified splits vs 50 random assignments of contributors to folds, so one lucky split cannot mislead |
| **Matched-size baseline** | Random test sets the same size as each contributor, with the same training size, to rule out “more training data” as the explanation |

### 🎯 The headline result

Accuracy was **lower on unseen people for every model, under every protocol.**

| Model | Random split | Leave-one-contributor-out | **Drop** | 50× repeated: random → grouped (gap, 95% interval) |
|---|---|---|---|---|
| Gradient-boosted trees | 78.5% | 72.6% | **5.8 pts** | 77.9 → 71.1 · **6.9** (6.4 to 7.3) |
| Multilayer perceptron | 75.9% | 73.3% | **2.6 pts** | 74.7 → 68.4 · **6.2** (5.3 to 7.2) |
| Linear SVM | 85.3% | 81.0% | **4.3 pts** | 85.0 → 80.6 · **4.4** (4.1 to 4.7) |

- The drop is **2.6 to 5.8 points** under leave-one-contributor-out and **4.4 to 6.9 points** averaged over 50 grouped assignments, larger than the variation of the random protocol itself.
- In **all 150** grouped repetitions (3 models × 50), accuracy was below that model's mean random-split accuracy.
- The matched-size baseline gave gaps of the same size (3.4 to 6.3 points), so **a bigger training set does not explain the gap**.
- A **single** grouped split can mislead: the first one tried gave the linear SVM a 2.9-point gap, at the favourable end of the 50 assignments, whose typical gap was 4.4.

<p align="center">
<img src="docs/assets/research/results-random-vs-loco.png" alt="Random split versus unseen contributor accuracy, and accuracy by contributor" width="92%"/>
<br/><sub>(a) Random 5-fold vs leave-one-contributor-out, one dot per held-out person. (b) Accuracy of each held-out contributor against how many images they supplied.</sub>
</p>

### 👤 Who is signing matters more than the protocol

Held-out accuracy ranged from **about 59% to 100%** across individual contributors, a wider spread than the gap between protocols. Gradient-boosted trees ranged from 59.3% (S04) to 95.7% (S12); the linear SVM from 70.8% (S05) to 100% (S12).

<p align="center">
<img src="docs/assets/research/results-repeated-cv.png" alt="Pooled accuracy for 50 random splits and 50 grouped assignments" width="86%"/>
<br/><sub>50 random stratified splits vs 50 random assignments of contributors to folds. Bars show the mean; diamonds show the single GroupKFold split.</sub>
</p>

<details>
<summary><b>Per-contributor accuracy, per-class results and confusion matrix</b></summary>

<p align="center"><img src="docs/assets/research/results-per-contributor.png" alt="Held-out accuracy of every contributor" width="86%"/></p>

- **Best classes** (gradient-boosted trees, grouped CV): `I_Love_You`, `Perfect`, `Call_me`, with F1 from 0.85 to 0.88.
- **Weakest classes:** `Help` (F1 0.36), `Stop` (0.52), `Sit` (0.56). `Help` also has the fewest usable images (24) and a 25% detection failure rate.
- **Confused pairs:** `Sit` ↔ `Stand_Up` (11 times). They are opposite directions of one movement, so a single frame carries little information to separate them. `Help` ↔ `Yes` (12 times).
- **Handedness check:** mirroring the test inputs changed pooled accuracy by under two points.
- **Data checks:** an exact duplicate (one `Help` image also saved under `Hurts`) was found by hash, removed, and every result was regenerated. No near-duplicate pair crosses a contributor boundary.

<p align="center"><img src="docs/assets/research/confusion-matrix.png" alt="Confusion matrix of gradient-boosted trees under grouped evaluation" width="60%"/></p>

<p align="center"><img src="docs/assets/research/dataset-images-per-contributor.png" alt="Usable images per contributor" width="70%"/></p>
</details>

### What this study does *not* claim

We want people to trust the numbers, so here are the limits, stated plainly:

- 🔹 **Preliminary and small:** 647 usable images, 13 contributors. Contributor-level tests have 13 units, no multiple-test correction, and little power.
- 🔹 **Single frames, not video.** ISL involves motion; a still photo cannot capture a trajectory.
- 🔹 **Contributor identity was tagged afterwards by one person.** If one person was given two IDs, the measured gap is *understated*.
- 🔹 **Contributors are not certified ISL signers**, and labels have not been checked against the ISLRTC dictionary by a fluent reviewer. The metrics are internally valid, but they cannot show the signs are the standard ones.
- 🔹 **8.5% of images had no detectable hand**, concentrated in `Please`, `Help` and `I_Hate_You`. Accuracy in real use would be lower for those signs.
- 🔹 **This is an evaluation study, not a recognition system.** Its models are *not* accurate enough to be used by or for Deaf people.

The follow-up study is designed around these gaps: a purpose-built dataset captured as a few still photographs at written checkpoints along each sign, recruited through a school for the Deaf, with identity and fluency recorded at collection time, prospective ethics approval, written consent (with materials in ISL), and fluent review of every class.

---

## 🔗 How the two modules connect

SignBridge is deliberately **independent of the model**: the platform works fully without it, and **nothing in the product fakes recognition output**. The two modules meet at one small, documented boundary, `RecognitionProvider`.

```mermaid
flowchart LR
  CAM["📹 Local camera stream"] --> MP["MediaPipe Hands<br/>21 landmarks per hand"]
  MP --> NORM["Wrist-normalised<br/>126 features"]
  NORM --> CLF["Classifier<br/><b>Module B</b>"]
  CLF --> RES["RecognitionResult<br/>text · confidence · status · timestamp"]
  RES -. "planned: captions" .-> UI["SignBridge call UI<br/><b>Module A</b>"]
  CAM --> UI
```

| Stage | Status |
|---|---|
| Platform: accounts, friends, chat, presence, notifications, 1:1 and group calls, camera tools | ✅ Implemented |
| Integration boundary (`RecognitionProvider`, result schema, documented contract) | ✅ Implemented |
| Research: dataset, features, three models, five protocols, statistics, paper | ✅ Done, paper accepted |
| Running the trained landmark model inside the call UI | 🔜 **Planned**, not integrated yet |
| Live captions in calls | 🔜 Planned, intentionally not in the first release |
| ML pipeline in `ml/` (landmark extraction, training, JSON export) | 🟡 Written, not yet run on the real dataset |
| Browser provider in `client/src/ai/` (MediaPipe plus the exported model) | 🟡 Written and tested on synthetic data, not yet checked in a real call |

**Why landmarks are a good fit for a browser.** The study classifies 126 numbers per image rather than pixels, so the model is tiny and runs on an ordinary CPU. That means recognition can run **on the user’s own device**, and video never has to leave it.

**What must match when we integrate.** The study’s accuracy only applies if the app reproduces its pipeline exactly: the same MediaPipe settings, the same two-hand-slot convention (MediaPipe’s Left/Right labels assume a mirrored image), the same wrist-origin scaling, and explicit handling of “no hand detected”. The full checklist is in [`docs/ai-integration.md`](docs/ai-integration.md).

Skeleton of what plugging the model in looks like:

```js
import { RecognitionProvider, setRecognitionProvider } from './ai/RecognitionProvider.js';

class IslLandmarkProvider extends RecognitionProvider {
  async start({ stream, sessionId, participantId, onResult }) {
    // 1. run MediaPipe Hands on the local stream (same settings as the study)
    // 2. build the 126-value, wrist-normalised feature vector
    // 3. classify, then:
    // onResult({ text, confidence, status: 'result', timestamp: Date.now(), sessionId, participantId });
  }
  async stop() { /* release model resources */ }
}
setRecognitionProvider(new IslLandmarkProvider());
```

> ⚠️ **Any recognition shown in the app must be labelled as an experimental prototype.** At 72.6 to 81.0% pooled accuracy on unseen contributors, with some individuals near 59%, it is a research result, not an assistive tool.

---

## 🧠 ML pipeline

The `ml/` folder is the Python side of Module B. It turns a folder of gesture photographs into one JSON model file that the browser can run. The browser side lives in `client/src/ai/`.

| Step | File | What it does |
|---|---|---|
| 1 | `ml/extract.py` | Reads `dataset/<Gesture_Name>/S01_0001.jpg`, runs the MediaPipe HandLandmarker on each image (up to two hands) and saves the landmarks. The signer id is read from the `S01_` file name prefix |
| 2 | `ml/train.py` | Builds the features, trains a small multilayer perceptron (128 and 64 units), prints accuracy, macro F1, a per-class report and the most confused class pairs, then exports `client/public/models/isl-model.json` |
| 3 | `client/src/ai/MediaPipeIslProvider.js` | Implements `RecognitionProvider`. Runs the HandLandmarker on the local camera stream, classifies each frame with the exported model and emits `RecognitionResult` objects |

**Features.** Each frame becomes 126 numbers: two hand slots, 21 landmarks each, 3 coordinates each. Coordinates are relative to the wrist and divided by the hand's size in the image plane. A missing second hand is filled with zeros. The same logic is written twice, in `ml/features.py` and `client/src/ai/features.js`, and `client/src/ai/ai.test.js` checks that both give the same features and the same probabilities.

**Training.** `--holdout-signers S03,S07` tests on signers the model never saw, which is the number to report. A random split (`--test-frac`) is available but is the optimistic one. Training samples are augmented with flips, small rotations, scale changes and jitter to cover different phones. Test samples are never augmented.

**In the browser.** The model is plain JSON and the forward pass is a few lines of JavaScript in `classifier.js`, so there is no TensorFlow.js dependency. A gesture is reported when it wins enough votes inside a short window and stays stable for about 400 ms. Frames below the confidence threshold are ignored. Video is processed on the user's device and never uploaded.

> ⚠️ **Not yet identical to the study's pipeline.** The accuracy figures in Module B only apply if the app reproduces the study's features exactly. The `ml/` code has not been compared line by line with the study's analysis scripts (Appendix D of the report). Three things need checking: how the two hand slots are assigned (`ml/` orders hands left to right by wrist position, while the study used MediaPipe's Left/Right labels), how the wrist-relative scaling is defined, and which MediaPipe version and settings were used. Until that comparison is done, treat the model in `ml/` as a new model and report its own signer-independent accuracy.

**What has been tested.** The parity test and the training script have only been run on synthetic landmarks. That proves the Python and JavaScript code agree with each other. It says nothing about accuracy on real signers, and the pipeline has not yet been run on the real dataset or inside a real call.

---
## 🏗 Platform architecture

```mermaid
flowchart LR
  subgraph Browser["Browser · React + Vite"]
    UI[Pages and components]
    CTX["CallContext<br/>call state machine"]
    MESH["MeshTransport<br/>WebRTC mesh"]
    UI --> CTX --> MESH
  end
  subgraph Server["Node.js server"]
    REST[Express REST API]
    SIO["Socket.IO<br/>presence · chat · signaling"]
    SVC["Services<br/>auth · friends · messages · calls"]
    REST --> SVC
    SIO --> SVC
  end
  DB[(MongoDB)]
  TURN[(STUN / TURN)]
  PEER[Other browsers]
  UI -- "REST + cookies" --> REST
  CTX -- WebSocket --> SIO
  SVC --> DB
  MESH <-. "audio and video, peer to peer" .-> PEER
  MESH -. "NAT traversal" .-> TURN
```

Media never passes through the server. Socket.IO only relays the small SDP and ICE messages that let two browsers find each other.

```mermaid
sequenceDiagram
  participant A as Alice
  participant S as Server
  participant B as Bob
  A->>S: call:invite {bob}
  S-->>B: call:incoming
  B->>S: call:accept
  S-->>A: group:participant:joined
  B->>S: webrtc:offer
  S-->>A: webrtc:offer
  A->>S: webrtc:answer
  S-->>B: webrtc:answer
  A-->>B: ICE candidates, both directions
  Note over A,B: Audio and video flow directly, peer to peer
```

**Mesh limits, stated honestly.** Every participant connects to every other, which is simple and private but grows quickly (4 people = 6 connections, 3 uploads each). The default limit is **4** (`MAX_GROUP_PARTICIPANTS`), and per-stream bitrate drops as people join. The transport is a swappable module, so an SFU such as LiveKit can replace it later.

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Redux Toolkit, React Hook Form, Zod, Axios, Socket.IO client |
| Backend | Node.js, Express 4, Mongoose, Socket.IO, JWT, bcryptjs, Nodemailer, Zod, Helmet, rate limiting, Multer |
| Data and media | MongoDB, WebRTC (perfect-negotiation mesh), STUN, TURN (coturn) |
| Research | Python, MediaPipe Hands 0.10.21, scikit-learn, pandas, NumPy, SciPy, joblib |
| ML pipeline | Python, MediaPipe HandLandmarker, scikit-learn MLP exported as JSON. In the browser: `@mediapipe/tasks-vision` and a plain JavaScript forward pass |
| Testing | Node test runner, Vitest, Testing Library |

---

## 🚀 Quick start

**Requirements:** Node.js 20+, a MongoDB database (free MongoDB Atlas works), a modern browser.

```bash
git clone <your-repo-url> SignBridge
cd SignBridge
npm run install:all
cp server/.env.example server/.env        # Windows: copy server\.env.example server\.env
```

Generate the two required secrets (run it twice, one value for each):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

| Variable | Value | Required |
|---|---|---|
| `MONGO_URI` | MongoDB connection string with a database name, e.g. `…/signbridge?retryWrites=true&w=majority` | ✅ |
| `JWT_ACCESS_SECRET` | Random string, 32+ characters | ✅ |
| `OTP_HMAC_SECRET` | A different random string, 32+ characters | ✅ |
| `CLIENT_URL` | `http://localhost:5173` in development | ✅ |
| `DEV_MAIL_TO_FILE` | `true` writes emails to `server/.dev-mails/` (development only) | one of these |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `EMAIL_FROM` | Real SMTP (Gmail needs an app password) | two options |
| `TURN_URLS` `TURN_SHARED_SECRET` | Needed for calls across restrictive networks | optional |
| `MAX_GROUP_PARTICIPANTS` | Group call size, default `4` | optional |

Run it in two terminals:

```bash
npm run dev:server      # API and sockets  → http://localhost:5000
npm run dev:client      # app              → http://localhost:5173
```

Open **http://localhost:5173**, register, and read the OTP from your inbox (or from `server/.dev-mails/` in development).

**Try a call on one computer:** register two users in two different browsers or profiles, make them friends, and press **Video call**. Camera access works on `localhost` and on HTTPS only.

> **Windows and `vite is not recognized`?** Dev dependencies were skipped. Inside `client/` run `npm config delete omit`, then `npm install --include=dev`.

<details>
<summary><b>Reproducing the research</b></summary>

The analysis scripts (`common.py`, `final.py`, `heavy.py`, `heavy2.py`, `light.py`, `stats.py`) and the full results tables are in **Appendix D** of [the report](docs/research/ISL_Signer_Independent_Evaluation_Report.pdf). They read a single feature file (647 rows × 126 features), use fixed seeds, and run on a CPU. The photographs themselves are **not** included in this repository (see [Responsible use](#-responsible-use-and-ethics)).
</details>

<details>
<summary><b>Training and running the recognition model (ml/)</b></summary>

Run these in PowerShell from the repository root. Python 3.11 and conda are assumed.

```powershell
conda create -n signbridge python=3.11 -y
conda activate signbridge
cd ml
pip install -r requirements.txt
Invoke-WebRequest https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task -OutFile hand_landmarker.task
python extract.py --data C:\path\to\dataset
python train.py --holdout-signers S03,S07
```

Then copy `hand_landmarker.task` into `client/public/models/`, next to the `isl-model.json` that `train.py` wrote. The dataset layout is `dataset/<Gesture_Name>/S01_0001.jpg`, where `S01` is the signer id. To turn recognition on in the app, add this to `client/src/main.jsx`:

```js
import { setRecognitionProvider } from './ai/RecognitionProvider.js';
import { MediaPipeIslProvider } from './ai/MediaPipeIslProvider.js';
setRecognitionProvider(new MediaPipeIslProvider());
```

The client also needs the MediaPipe package: run `npm install @mediapipe/tasks-vision@0.10.21` inside `client/`. Results are not shown on screen yet, because the call UI does not display captions.
</details>

---

## 🔒 Security

| Area | What SignBridge does |
|---|---|
| Passwords | bcrypt (12 rounds), length-capped to bcrypt’s limit, strength rules |
| OTPs | Cryptographically random, stored only as an HMAC bound to the email, 5-minute expiry, 5 attempts, single use, resend cooldown |
| Sessions | Short-lived access JWT + rotating refresh token in HTTP-only cookies. Reusing a rotated token revokes the whole family. A password change signs out every other session |
| Sockets | Identity comes from the signed cookie in the handshake; client-supplied user ids are never trusted |
| Authorisation | Membership, friendship and call-participant checks on every action |
| Input | Zod validation on REST and socket payloads, Mongo operator sanitising, escaped search regex |
| Uploads | Type allow-list, 2 MB limit, file-signature check, random filenames |
| HTTP | Helmet, restricted CORS, rate limits |
| Privacy | Email never appears in search or profiles; status and last seen can be hidden |
| TURN | Credentials minted per user and short-lived |

---

## 🌱 Responsible use and ethics

- **Not a medical or assistive product.** The research models are not accurate enough to be used by or for Deaf people. Presenting a random-split number as the accuracy a new user will see would mislead the people the system is meant to help.
- **Built with the Deaf community, not only for it.** The first dataset was not built with the Deaf community and its contributors are not certified signers. This is a stated weakness, and the follow-up study is planned around a school for the Deaf with fluent reviewers.
- **Consent and data.** The first dataset was contributed voluntarily by known people who were told the purpose. **No written consent was recorded and no institutional ethics review was obtained before collection.** Faces are visible in some photographs. The experiments use only landmark coordinates, contributors appear only as anonymous codes, and **the source photographs are not shared**. Written consent and prospective ethics approval are prerequisites for the larger study.
- **Accessibility first.** Keyboard navigation, visible focus, large controls, labelled inputs, status not conveyed by colour alone.

---

## 🗂 Repository layout

```
SignBridge/
├── client/                 React + Vite app (components, pages, context, webrtc/, ai/)
├── server/                 Express + Socket.IO API (models, services, sockets, webrtc/)
├── ml/                     Landmark extraction, training and model export (Python)
├── docs/
│   ├── architecture.md · api-documentation.md · socket-events.md
│   ├── database-schema.md · ai-integration.md · testing.md
│   ├── research/           Signer-independent evaluation report (PDF)
│   └── assets/             Banner and research figures
├── docker-compose.yml      Local MongoDB replica set
└── README.md
```

| Document | Contents |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | Layers, decisions, mesh limits, scaling out |
| [`docs/api-documentation.md`](docs/api-documentation.md) | REST endpoints |
| [`docs/socket-events.md`](docs/socket-events.md) | Real-time events and the call flow |
| [`docs/database-schema.md`](docs/database-schema.md) | Collections and indexes |
| [`docs/ai-integration.md`](docs/ai-integration.md) | Contract and conventions for plugging in recognition |
| [`docs/testing.md`](docs/testing.md) | Automated tests and the manual test plan |
| [`docs/research/`](docs/research/ISL_Signer_Independent_Evaluation_Report.pdf) | The full research report |
| [`ml/README.md`](ml/README.md) | Running the extraction and training scripts |

---

## 🧪 Testing and status

```bash
npm test          # server (node:test) + client (Vitest)
```

Automated tests cover OTP handling, validation, privacy serialisation and the WebRTC connection logic. Flows that need a live database, mail and real browsers (signup, friends, chat, real calls) are covered by the checklist in [`docs/testing.md`](docs/testing.md).

The recognition code has its own test, `client/src/ai/ai.test.js`, which runs with the client tests. It checks that the JavaScript feature code and classifier match the Python output on saved examples. The saved examples use synthetic landmarks, so a pass means the two implementations agree, not that the model is accurate.

---

## 🛣 Roadmap

**Platform**
- [ ] SFU transport (LiveKit) for larger group calls
- [ ] REST integration tests (Supertest) and two-browser call tests (Playwright)
- [ ] PWA install and push notifications for incoming calls
- [ ] Hindi interface translation
- [ ] Redis-backed presence and call state for multi-instance deployments

**Research and integration**
- [ ] Run the landmark model in the call UI, behind an “experimental” label
- [ ] Verify feature parity between the Python training pipeline and the web runtime
- [ ] Larger, purpose-built dataset: multi-frame signs, identity and fluency recorded at collection, Deaf-community partnership
- [ ] Second annotator for contributor identity, pixel-level duplicate check
- [ ] Transformer encoder over landmarks, closer look at confused pairs (`Sit`/`Stand_Up`, `Help`/`Yes`)
- [ ] Live captions, once recognition is validated with fluent signers
- [ ] Compare `ml/features.py` with the study's Appendix D scripts (hand slot assignment, scaling, MediaPipe version) and fix any difference
- [ ] Retrain on the new multi-signer key-frame dataset and report the signer-independent result from `--holdout-signers`
- [ ] Show recognition results in the call UI, labelled as experimental

---

## 👥 Team

| Module | Owner |
|---|---|
| **A · Full-stack communication platform** | Aman Kumar Jha |
| **B · Signer-independent ISL recognition study** | Sachin Gupta |
| Faculty guide | Dr. Neeraj Mathur |

## 📄 Citation and license

If you use the research, please cite: *Signer-Independent Evaluation of Static Image Indian Sign Language Recognition: A Preliminary Study*, ASCI 2026, Manipal University Jaipur (accepted; publication details to follow).

Add a license before sharing publicly. [MIT](https://choosealicense.com/licenses/mit/) is a common choice for code; the research report and any dataset may need separate terms.

<div align="center">

<br/>

**SignBridge — Communication Beyond Words.**
*Every Gesture Has a Voice.*

Build with purpose. Design with empathy. Measure honestly.

</div>