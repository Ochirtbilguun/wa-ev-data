import marimo

__generated_with = "0.17.0"
app = marimo.App(width="medium")


@app.cell
def _():
    import marimo as mo
    return (mo,)


@app.cell
def _(mo):
    mo.md("""
    # Kindred introductions
    [Open the Kindred app](https://ochirtbilguun.github.io/wa-ev-data/) to meet your matchmaker on the Home screen and explore Discover.

    This notebook shows the Python model behind the introductions.
    Choose a fictional dater to see who meets both people's stated requirements.
    Try Maya first. Change her family plan to see how an introduction changes.
    """)
    return


@app.cell
def _():
    import math
    import re
    from collections import Counter

    FAMILY = {
        "wants": "Wants children",
        "no": "Does not want children",
        "undecided": "Undecided about children",
    }
    GOALS = {"long": "a long-term relationship", "casual": "casual dating"}


    def profile(name, age, goal, family, accepted_goals, accepted_family, activities):
        return dict(name=name, age=age, goal=goal, family=family,
                    accepted_goals=accepted_goals, accepted_family=accepted_family,
                    activities=activities)


    PEOPLE = {
        "maya": profile("Maya", 32, "long", "wants", ("long",), tuple(FAMILY), (
            "A hiking trail by the river is my ideal Saturday morning.",
            "I like live guitar music in a small venue.",
        )),
        "theo": profile("Theo", 34, "long", "wants", ("long",), ("wants",), (
            "My favorite trail follows a ridge to a mountain overlook.",
            "I catch acoustic bands at a neighborhood concert venue.",
        )),
        "casey": profile("Casey", 31, "long", "undecided", ("long",), ("wants",), (
            "A forest hike with an old trail map is my kind of adventure.",
            "I bake sourdough bread and trade recipes with friends.",
        )),
        "jules": profile("Jules", 33, "long", "no", ("long",), ("no",), (
            "My favorite nights involve a jazz concert and a live band.",
            "I take my sketchbook to the art museum to draw portraits.",
        )),
        "riley": profile("Riley", 30, "casual", "no", ("casual",), tuple(FAMILY), (
            "I could spend all afternoon painting with watercolors at the studio.",
            "I love cooking pasta and building a recipe around fresh basil.",
        )),
        "devon": profile("Devon", 35, "casual", "undecided", ("casual",), tuple(FAMILY), (
            "I bring my camera to a gallery to photograph sculptures.",
            "I try a new soup recipe every weekend in my kitchen.",
        )),
    }


    TRAINING = {
        "outdoors": [
            "hiking up a mountain trail", "following a ridge on a forest hike",
            "a river walk near a lake", "camping beside a forest stream",
            "use a trail map for a mountain hike", "walking to a scenic overlook",
            "paddling a kayak along a river", "hiking a ridge to an overlook",
        ],
        "live music": [
            "a live band at a small venue", "an acoustic concert with guitar",
            "watching jazz bands at a club", "guitar music at a festival",
            "the drum solo at a rock concert", "finding a new acoustic band",
            "live jazz in a neighborhood venue", "listening to folk music on stage",
        ],
        "cooking": [
            "bake sourdough bread in my kitchen", "making soup with fresh herbs",
            "trade recipes for pasta", "cooking a meal with fresh basil",
            "put a new recipe to work", "kneading bread before baking",
            "experimenting with spices for soup", "sharing a family pasta recipe",
        ],
        "visual art": [
            "draw portraits at the museum", "painting with watercolors on paper",
            "photograph sculptures at a gallery", "carry a sketchbook to art class",
            "mixing paints in a studio", "camera practice at the art museum",
            "a gallery exhibit of portraits", "learning to draw with charcoal",
        ],
    }
    COMMON = set("a an the to with at on in for of my from up by and near new along beside".split())
    QUESTIONS = {
        "outdoors": "Which trail would you take someone on for their first visit, and why?",
        "live music": "If you could pick one small live show for a first date, who would play?",
        "cooking": "What would you like to cook together on a slow Sunday?",
        "visual art": "Which exhibit or piece of art would you want to see together?",
    }


    def tokens(text):
        return [word for word in re.findall(r"[a-z]+", text.lower()) if word not in COMMON]


    def fit_classifier(examples):
        counts = {topic: Counter(word for line in lines for word in tokens(line))
                  for topic, lines in examples.items()}
        vocabulary = set().union(*counts.values())
        total_examples = sum(map(len, examples.values()))
        priors = {topic: math.log(len(lines) / total_examples) for topic, lines in examples.items()}
        return counts, vocabulary, priors


    MODEL = fit_classifier(TRAINING)


    def classify(text):
        """Return a topic and its relative weight, or abstain on weak evidence."""
        counts, vocabulary, priors = MODEL
        words = [word for word in tokens(text) if word in vocabulary]
        if len(set(words)) < 2:
            return None, 0.0
        scores = {}
        for topic, observed in counts.items():
            denominator = sum(observed.values()) + len(vocabulary)
            scores[topic] = priors[topic] + sum(
                math.log((observed[word] + 1) / denominator) for word in words
            )
        best = max(scores, key=scores.get)
        top = scores[best]
        weight = 1 / sum(math.exp(value - top) for value in scores.values())
        return (best, weight) if weight >= 0.60 else (None, weight)


    def topic_evidence(person):
        """Keep the best-supported original quote for each inferred topic."""
        evidence = {}
        for line in person["activities"]:
            topic, weight = classify(line)
            if topic and (topic not in evidence or weight > evidence[topic][0]):
                evidence[topic] = (weight, line)
        return evidence


    def requirements_failed(owner, other):
        failures = []
        if other["goal"] not in owner["accepted_goals"]:
            failures.append(f"{owner['name']}'s relationship-goal requirement")
        if other["family"] not in owner["accepted_family"]:
            failures.append(f"{owner['name']}'s family-plan requirement")
        return failures


    def shared_evidence(left, right):
        a, b = topic_evidence(left), topic_evidence(right)
        shared = [(min(a[t][0], b[t][0]), t, a[t][1], b[t][1])
                  for t in a.keys() & b.keys()]
        return sorted(shared, key=lambda row: (-row[0], row[1]))


    def introduction(first, second, shared):
        if first["goal"] == second["goal"]:
            summary = f"{first['name']} and {second['name']} both describe wanting {GOALS[first['goal']]}."
        else:
            summary = f"{first['name']} and {second['name']} each meet the other's relationship-goal requirement."
        summary += " Each person's family plan also meets the other's stated requirement."
        if shared:
            _, topic, first_quote, second_quote = shared[0]
            summary += f" Their activity answers suggest a conversation about {topic}."
            question = QUESTIONS[topic]
        else:
            first_quote, second_quote = first["activities"][0], second["activities"][0]
            summary += " The classifier found no shared topic in the activity answers."
            question = f'You mentioned, "{second_quote}" What got you interested in that?'
        return {
            "name": second["name"], "introduction": summary,
            "evidence": [f'{first["name"]}: "{first_quote}"', f'{second["name"]}: "{second_quote}"'],
            "question": question,
        }


    def evaluate(profile_id, own_family):
        if own_family not in FAMILY:
            raise ValueError("Choose a family-plan answer from FAMILY.")
        first = dict(PEOPLE[profile_id], family=own_family)
        ranked, excluded = [], []
        for other_id, second in PEOPLE.items():
            if other_id == profile_id:
                continue
            failures = requirements_failed(first, second) + requirements_failed(second, first)
            if failures:
                excluded.append(f"{second['name']}: " + " and ".join(failures))
                continue
            shared = shared_evidence(first, second)
            ranked.append((second, shared))
        ranked.sort(key=lambda row: (-len(row[1]), -sum(item[0] for item in row[1]), row[0]["name"]))
        best = introduction(first, *ranked[0]) if ranked else None
        reason = ("Every other profile fails at least one stated requirement. " +
                  "Examples: " + "; ".join(excluded[:2]) + ".") if not ranked else ""
        return {"eligible_count": len(ranked), "match": best, "reason": reason, "excluded": excluded}
    return FAMILY, PEOPLE, evaluate


@app.cell
def _(PEOPLE, mo):
    dater = mo.ui.dropdown({p["name"]: key for key, p in PEOPLE.items()},
                           value="Maya", label="Choose a fictional dater")
    dater
    return (dater,)


@app.cell
def _(FAMILY, PEOPLE, dater, mo):
    _person = PEOPLE[dater.value]
    family = mo.ui.dropdown({label: key for key, label in FAMILY.items()},
                            value=FAMILY[_person["family"]], label="My family plan")
    mo.vstack([family, mo.md("Change this person's own answer to see which other profiles still qualify.")])
    return (family,)


@app.cell
def _(PEOPLE, dater, evaluate, family, mo):
    _person = PEOPLE[dater.value]
    _result = evaluate(dater.value, family.value)
    _match = _result["match"]
    if _match:
        _out = [
            mo.md(f"## Meet {_match['name']}"),
            mo.md(f"**Eligible introductions for {_person['name']}** · {_result['eligible_count']}"),
            mo.md(_match["introduction"]),
            mo.md("**What each person said**"),
            *[mo.md(f"> {quote}") for quote in _match["evidence"]],
            mo.md("**A conversation starter**"),
            mo.md(_match["question"]),
        ]
    else:
        _out = [mo.md("## No eligible introduction"), mo.md(_result["reason"])]
    mo.vstack(_out)
    return


@app.cell
def _(mo):
    mo.md("""
    **How the demo works.** Six fictional adults and 32 hand-labeled activity phrases
    are stored in this notebook. A multinomial naïve Bayes classifier identifies interests
    in each person's words. The program checks both people's requirements before ranking
    eligible profiles by shared topics. Quotes are copied from the profiles. Conversation
    starters come from a short list. This model has not been tested on real dating outcomes.
    """)
    return


if __name__ == "__main__":
    app.run()
