"""Run the fictional Kindred introduction demo with `streamlit run app.py`."""

import streamlit as st

from kindred_model import build_demo_cases


st.set_page_config(page_title="Kindred | Introductions", page_icon="🌿")


@st.cache_data(show_spinner=False)
def load_demo():
    return build_demo_cases()


demo = load_demo()
profiles = {profile["id"]: profile for profile in demo["profiles"]}
requirements = {item["id"]: item["label"] for item in demo["requirements"]}

st.title("Kindred introductions")
st.write("Choose a fictional dater, then change their family plan to see who still qualifies for an introduction.")

profile_id = st.selectbox(
    "Whose introduction would you like to see?",
    options=list(profiles),
    index=list(profiles).index(demo["default_profile"]),
    format_func=lambda key: profiles[key]["name"],
)
profile = profiles[profile_id]
st.write(profile["about"])
requirement_id = st.selectbox(
    demo.get("control_label", "Family plan requirement"),
    options=list(requirements),
    index=list(requirements).index(profile["default_requirement"]),
    format_func=requirements.get,
    key=f"requirement_{profile_id}",
    help=demo.get("control_help"),
)

result = demo["cases"][profile_id][requirement_id]
eligible = result["eligible_count"]
match = result["match"]
st.divider()
if match:
    st.subheader(f"Meet {match['name']}")
    st.caption(f"Eligible introductions for {profile['name']}: {eligible}")
    st.write(match["introduction"])
    with st.container(border=True):
        st.markdown("**Why this introduction?**")
        st.markdown("\n".join(f"- {item}" for item in match["evidence"]))
        st.markdown("**A question to start with**")
        st.write(match["question"])
else:
    st.subheader("No eligible introduction")
    st.info(result.get("reason") or "No fictional profile meets both people’s requirements for this selection.")

