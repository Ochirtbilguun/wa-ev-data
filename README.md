# Kindred introductions

**Ochirtbilguun Caldwell · Python and AI final project**

Can a dating app explain why two people would both be open to an introduction? Try Maya with each of the three family plans. When she wants children, two fictional profiles qualify and Theo ranks first. Change her answer to “Does not want children” to meet Jules. Choose “Undecided about children” to see why no one qualifies.

[Open the interactive Python app](https://marimo.app/github.com/Ochirtbilguun/wa-ev-data/blob/kindred-final/kindred_playground.py?mode=read) · [Open in Google Colab](https://colab.research.google.com/github/Ochirtbilguun/wa-ev-data/blob/kindred-final/kindred_introductions.ipynb)

## Run the project

Run terminal commands from the folder containing this README.

| Version | How to open it |
| --- | --- |
| Colab notebook | Open [Google Colab](https://colab.research.google.com/). Choose **File → Upload notebook**, select `kindred_introductions.ipynb`, then **Runtime → Run all**. Scroll to **Try an introduction**, change either dropdown and run that cell again. A Google account may be needed to run a hosted Colab session. |
| Marimo app | The interactive Python link above runs the included `kindred_playground.py` in the browser. Choose a dater and family plan to recalculate a result. |
| Local notebook | Open `kindred_introductions.ipynb` in Jupyter with a Python 3 kernel. Run all cells. In **Try an introduction**, edit the two quoted choices and rerun the cell. The Python code needs only the standard library. |
| Browser demo | Run `python -m http.server 8000 --bind 127.0.0.1` and open [the local demo](http://127.0.0.1:8000/). Run the server from this folder so it can serve `cases.json`. Use Ctrl+C to stop. |
| Streamlit | Run `python -m pip install -r requirements.txt`, then `python -m streamlit run app.py`. Open the Local URL printed by Streamlit. This version runs the shared Python model locally. |

## Data and model

The notebook contains six fictional adult profiles, 32 original activity descriptions labeled in four categories, and a question bank. No account data or external model service is required. A multinomial naïve Bayes model learns word frequencies in each topic with add-one smoothing. At inference time it ignores unknown words and abstains if it finds fewer than two distinct recognized words or the strongest topic has less than 60% of normalized model weight.

Python first checks both people's stated relationship and family-plan requirements. Only eligible people enter the ranking. More shared predicted activity topics rank first. Ties use the sum of the weaker model weights across those shared topics, then alphabetical name. For the strongest shared topic, Python returns each person's original activity quote and an authored question. The model infers activity topics. It does not predict relationship success.

The browser demo reads all 18 precomputed combinations. The notebook computes the current selection directly, and Streamlit computes the same collection with the exported Python module.

## Source and checks

| File | Purpose |
| --- | --- |
| `kindred_introductions.ipynb` | Editable source of truth for the profiles, topic model, matching rules and walkthrough |
| `build_cases.py` | Extracts code cells tagged `kindred-core`, runs the model, and writes the two generated files |
| `kindred_model.py`, `cases.json` | Generated plain Python module and static results |
| `index.html`, `app.js`, `styles.css` | Standalone browser interface |
| `kindred_playground.py` | Standalone reactive Python interface for the hosted demo |
| `app.py`, `requirements.txt` | Optional Streamlit frontend and its dependency |
| `regression_test.py` | Verifies the three walkthrough outcomes, both sides' rules, original quotes and model behavior |

After editing the tagged cells in the notebook, save it, then run:

```sh
python build_cases.py
python build_cases.py --check
python regression_test.py
```

The two generated files must match the notebook exactly. The tests independently enumerate eligibility across all six people and three answers, verify the absence of a match when the eligible set is empty, and check both quotes in every introduction against the source profiles.
